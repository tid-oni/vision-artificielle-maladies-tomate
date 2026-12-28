# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Courbes de degradation : predictions sous perturbations
(addendum 1.5, section 5 ; expertise S6, faiblesse "un niveau chacune").

Les six familles et leurs niveaux sont lus dans S7/annexes/protocole_mesures_S7.json.
Les operations sont celles de robustesse_S6.py : aux sept niveaux communs, les
valeurs publiees en S6 doivent etre retrouvees (controle dans analyse_S7.py).

Pour chaque modele : resultats/S7/perturbations/<jeu>/<id>.npz
  conditions  noms ("reference", "luminosite_0.4", ...)
  pred        classe predite, uint8 [conditions, images]
  pmax        probabilite maximale, float16 [conditions, images]

Identifiant d'un modele : <exp>_<regime>_<bras>_g<graine>, par exemple
E1_RB_aucune_g42. Voir chemin_modele().

Usage (conteneur pfa07:s5) :
  python scripts/perturbations_S7.py --modeles E1_G_aucune_g42,E1_RB_aucune_g42
"""
import argparse
import io
import json
import os
import re
import sys

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402

R = os.path.dirname(ICI)
PARAM = json.load(open(os.path.join(R, "S7", "annexes", "protocole_mesures_S7.json"),
                       encoding="utf-8"))
FAMILLES = {f: v["niveaux"] for f, v in PARAM["robustesse"]["familles"].items()}
CONDITIONS = [("reference", None)] + [(f, n) for f, ns in FAMILLES.items() for n in ns]
BLOC = 256                                                            # multiple de la taille de lot (64)


def nom_condition(famille, niveau):
    return famille if niveau is None else "%s_%g" % (famille, niveau)


def perturber(famille, niveau, x, rang):
    """x : image 224 x 224 x 3 en float32 [0, 255]. Memes operations qu'en S6."""
    if famille == "reference":
        return x
    if famille == "luminosite":
        return np.clip(x * niveau, 0, 255)
    img = Image.fromarray(x.astype(np.uint8))
    if famille == "contraste":
        return np.asarray(ImageEnhance.Contrast(img).enhance(niveau), dtype=np.float32)
    if famille == "flou":
        return np.asarray(img.filter(ImageFilter.GaussianBlur(radius=niveau)), dtype=np.float32)
    if famille == "bruit":
        rng = np.random.default_rng(2026 + rang)
        return np.clip(x + rng.normal(0.0, float(niveau), x.shape), 0, 255).astype(np.float32)
    if famille == "jpeg":
        t = io.BytesIO()
        img.save(t, format="JPEG", quality=int(niveau))
        with Image.open(io.BytesIO(t.getvalue())) as j:
            return np.asarray(j.convert("RGB"), dtype=np.float32)
    if famille == "recadrage":
        c = int(round(224 * niveau))
        d = (224 - c) // 2
        return np.asarray(img.crop((d, d, d + c, d + c)).resize((224, 224), Image.BILINEAR),
                          dtype=np.float32)
    raise ValueError(famille)


def chemin_modele(ident):
    exp, regime, bras, g = re.match(r"^(E\d)_([A-Z0-9]+)_(\w+)_g(\d+)$", ident).groups()
    if regime == "S5":
        rel = "resultats/E1E4"
    elif regime == "G" and exp == "E1":
        rel = "resultats/ablation_S6/%s" % bras
    elif regime == "G":
        rel = "resultats/S7/phase1_%s_%s/g%s" % (exp, bras, g)
    else:
        rel = "resultats/S7/%s_%s_%s" % (exp, regime, bras)
    return "%s/modele_%s_graine%s.keras" % (rel, exp, g), exp


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--modeles", required=True)
    ap.add_argument("--jeu", default="val", choices=["val"],
                    help="le test interne n'est accessible que par le script d'evaluation finale")
    a = ap.parse_args()
    S = os.path.join(R, "resultats", "S7", "perturbations", a.jeu)
    os.makedirs(S, exist_ok=True)
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    import train_e1e4_S5 as campagne
    from cache_images import charger_index
    tf.get_logger().setLevel("ERROR")

    ids = [m for m in a.modeles.split(",") if m and not os.path.exists(os.path.join(S, m + ".npz"))]
    if not ids:
        print("rien a faire")
        return 0
    modeles = {}
    for m in ids:
        rel, exp = chemin_modele(m)
        modeles[m] = (tf.keras.models.load_model(os.path.join(R, rel)),
                      campagne.EXPERIENCES[exp][1])
    val = donnees.lire_partition(R, "val_S3.csv")
    tab, index = charger_index(R)
    n = len(val)
    pred = {m: np.zeros((len(CONDITIONS), n), np.uint8) for m in ids}
    pmax = {m: np.zeros((len(CONDITIONS), n), np.float16) for m in ids}
    for c, (f, niv) in enumerate(CONDITIONS):
        for d in range(0, n, BLOC):                                   # par blocs : memes lots de 64, moins de memoire
            X = np.stack([perturber(f, niv, tab[index[val[i][0]]].astype(np.float32), i) for i in range(d, min(n, d + BLOC))])
            for m, (mod, cle) in modeles.items():
                p = mod.predict(donnees.normaliser(X, cle), batch_size=64, verbose=0)
                pred[m][c, d:d + BLOC], pmax[m][c, d:d + BLOC] = p.argmax(1), p.max(1)
        print("condition %2d/%d %s" % (c + 1, len(CONDITIONS), nom_condition(f, niv)), flush=True)
    noms = np.array([nom_condition(f, v) for f, v in CONDITIONS])
    for m in ids:
        np.savez_compressed(os.path.join(S, m + ".npz"), conditions=noms, pred=pred[m], pmax=pmax[m])
        print("ecrit : %s.npz" % m, flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
