# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S6 - Robustesse des trois configurations d'augmentation
(cahier des charges 6.1 ; addendum 1.4, section 4.1).

Sept perturbations, UN niveau chacune, fixe avant calcul dans
S6/annexes/protocole_mesures_S6.json, appliquees aux memes 1083 images de
VALIDATION (image 224 x 224 deja decodee, avant la normalisation du modele) :
  luminosite x0,6 et x1,4 ; contraste x0,5 ; flou gaussien rayon 2 ; bruit
  gaussien sigma 15 ; JPEG qualite 20 ; recadrage central 75 %.
Indicateur : delta macro-F1 = perturbe - reference, par graine.

Modeles : les 15 points de controle de l'ablation (E1, configurations aucune /
geometrique / geo_photo, graines 42, 2025, 2026, 7, 1337).

Usage (conteneur pfa07:s5, S6 en ecriture) : python scripts/robustesse_S6.py
Sorties : S6/annexes/robustesse_S6.csv, robustesse_S6.txt
"""
import csv
import io
import os
import sys

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402
from cache_images import charger_index  # noqa: E402

R = os.path.dirname(ICI)
CONFIGS = ["aucune", "geometrique", "geo_photo"]
GRAINES = [42, 2025, 2026, 7, 1337]
K = 5


def perturber(nom, x, rang):
    img = Image.fromarray(x.astype(np.uint8))
    if nom == "reference":
        return x
    if nom == "luminosite_basse":
        return np.clip(x * 0.6, 0, 255)
    if nom == "luminosite_haute":
        return np.clip(x * 1.4, 0, 255)
    if nom == "contraste_reduit":
        return np.asarray(ImageEnhance.Contrast(img).enhance(0.5), dtype=np.float32)
    if nom == "flou":
        return np.asarray(img.filter(ImageFilter.GaussianBlur(radius=2)), dtype=np.float32)
    if nom == "bruit":
        rng = np.random.default_rng(2026 + rang)
        return np.clip(x + rng.normal(0.0, 15.0, x.shape), 0, 255).astype(np.float32)
    if nom == "jpeg":
        t = io.BytesIO()
        img.save(t, format="JPEG", quality=20)
        with Image.open(io.BytesIO(t.getvalue())) as j:
            return np.asarray(j.convert("RGB"), dtype=np.float32)
    if nom == "recadrage":
        c = int(round(224 * 0.75))
        d = (224 - c) // 2
        return np.asarray(img.crop((d, d, d + c, d + c)).resize((224, 224), Image.BILINEAR),
                          dtype=np.float32)
    raise ValueError(nom)


PERTURBATIONS = ["reference", "luminosite_basse", "luminosite_haute", "contraste_reduit",
                 "flou", "bruit", "jpeg", "recadrage"]


def macro_f1(y, p):
    m = np.bincount(y * K + p, minlength=K * K).reshape(K, K)
    tp = np.diag(m).astype(float)
    den = 2 * tp + (m.sum(0) - tp) + (m.sum(1) - tp)
    return float(np.mean(np.where(den > 0, 2 * tp / np.where(den > 0, den, 1), 0)))


def main():
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    tf.get_logger().setLevel("ERROR")
    val = donnees.lire_partition(R, "val_S3.csv")
    y = np.array([donnees.INDEX_CLASSE[c] for _, c, _ in val])
    brut = donnees.charger_lot(R, val, "mobilenet_v3_small", cache=charger_index(R))[0]
    jeux = {}
    for nom in PERTURBATIONS:
        jeux[nom] = np.stack([perturber(nom, brut[i], i) for i in range(len(brut))]).astype(np.float32)
        print("perturbation %s preparee" % nom, flush=True)
    lignes = []
    res = {}
    for cfg in CONFIGS:
        for g in GRAINES:
            ch = os.path.join(R, "resultats", "ablation_S6", cfg, "modele_E1_graine%d.keras" % g)
            if not os.path.exists(ch):
                print("absent : %s" % ch)
                continue
            m = tf.keras.models.load_model(ch)
            for nom in PERTURBATIONS:
                p = m.predict(jeux[nom], batch_size=64, verbose=0).argmax(1)
                res[(cfg, g, nom)] = macro_f1(y, p)
            for nom in PERTURBATIONS:
                lignes.append([cfg, g, nom, "%.6f" % res[(cfg, g, nom)],
                               "%.6f" % (res[(cfg, g, nom)] - res[(cfg, g, "reference")])])
            print("%s graine %d : reference %.4f" % (cfg, g, res[(cfg, g, "reference")]), flush=True)
            del m
            tf.keras.backend.clear_session()
    with open(os.path.join(R, "S6", "annexes", "robustesse_S6.csv"), "w", newline="",
              encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["configuration", "graine", "perturbation", "macro_f1", "delta_macro_f1"])
        w.writerows(lignes)
    L = ["PFA 07 - Jalon S6 - Robustesse sous perturbations (validation, E1, ablation)",
         "=" * 78, "",
         "Delta macro-F1 = perturbe - reference ; moyenne sur les graines (min ; max).",
         "Niveaux fixes avant calcul : protocole_mesures_S6.json.", "",
         "   %-18s %s" % ("perturbation", "".join("%26s" % c for c in CONFIGS))]
    for nom in PERTURBATIONS:
        cases = []
        for cfg in CONFIGS:
            v = [res[(cfg, g, nom)] - (0 if nom == "reference" else res[(cfg, g, "reference")])
                 for g in GRAINES if (cfg, g, nom) in res]
            if not v:
                cases.append("%26s" % "-")
            elif nom == "reference":
                cases.append("%26s" % ("%.4f (%.4f;%.4f)" % (np.mean(v), min(v), max(v))))
            else:
                cases.append("%26s" % ("%+.4f (%+.3f;%+.3f)" % (np.mean(v), min(v), max(v))))
        L.append("   %-18s %s" % (nom, "".join(cases)))
    L += ["", "La ligne 'reference' donne le macro-F1 sans perturbation ; les autres lignes,",
          "l'ecart a cette reference. Une baisse ne s'interprete qu'avec le type et",
          "l'intensite de la perturbation (cahier des charges 6.1)."]
    with open(os.path.join(R, "S6", "annexes", "robustesse_S6.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")
    print("\n".join(L))
    return 0


if __name__ == "__main__":
    sys.exit(main())
