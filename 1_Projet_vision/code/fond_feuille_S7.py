# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Que lit le modele : la feuille ou le fond ?
(expertise S6 : masque HSV non garanti, lecture causale interdite des cartes Grad-CAM.)

Grad-CAM montre ou se concentre la carte, pas ce qui decide. On agit donc sur
l'image et on mesure l'effet sur la prediction, sur les 1083 images de validation :
  feuille seule   pixels hors masque remplaces par du gris moyen
  fond seul       pixels du masque remplaces par du gris moyen
  bord            huit pixels du bord (quatre coins, quatre milieux) : regression
                  logistique multinomiale, sans reseau, apprise sur train_S3
Masque feuille : saturation HSV >= seuil, seuils 0,10 a 0,30 (sensibilite : le
masque n'est ni exact ni une borne). Controle : zone de meme aire tiree au hasard.

Analyse EXPLORATOIRE, posterieure a l'addendum 1.5 : elle n'entre dans aucune
regle de decision. Validation seulement.

Usage (conteneur pfa07:s5) : python scripts/fond_feuille_S7.py --modeles E1_G_aucune_g42,... [--completer]
  --completer   garde les lignes deja ecrites et n'ajoute que les modeles absents du fichier
Sorties : S7/annexes/fond_feuille_S7.csv
"""
import argparse
import csv
import os
import sys

import numpy as np
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402

R = os.path.dirname(ICI)
SEUILS = (0.10, 0.15, 0.20, 0.25, 0.30)
GRIS = 127.0


def macro_f1(y, p):
    m = np.bincount(y * 5 + p, minlength=25).reshape(5, 5).astype(float)
    tp, den = np.diag(m), m.sum(0) + m.sum(1)
    return float(np.mean(np.where(den > 0, 2 * tp / np.where(den > 0, den, 1), 0)))


def bords(x):
    n = x.shape[1] - 1
    pts = [(0, 0), (0, n // 2), (0, n), (n // 2, 0), (n // 2, n), (n, 0), (n, n // 2), (n, n)]
    return np.concatenate([x[:, a, b, :] for a, b in pts], 1).astype(np.float64) / 255.0


def regression_bords(tab, index):
    """Softmax sur 8 pixels RVB (24 valeurs), Newton amorti, regularisation L2 fixe."""
    def lot(nom):
        l = donnees.lire_partition(R, nom)
        return (bords(np.stack([tab[index[i]] for i, _c, _g in l])),
                np.array([donnees.INDEX_CLASSE[c] for _i, c, _g in l]))
    (X, y), (V, z) = lot("train_S3.csv"), lot("val_S3.csv")
    mu, sd = X.mean(0), X.std(0) + 1e-9
    f = lambda a: np.hstack([(a - mu) / sd, np.ones((len(a), 1))])
    X, V = f(X), f(V)
    W, Y = np.zeros((X.shape[1], 5)), np.eye(5)[y]
    for _ in range(3000):
        Z = X @ W
        P = np.exp(Z - Z.max(1, keepdims=True))
        P /= P.sum(1, keepdims=True)
        W -= 0.5 * (X.T @ (P - Y) / len(X) + 1e-3 * W)
    p = (V @ W).argmax(1)
    maj = np.full_like(z, np.bincount(y).argmax())
    return macro_f1(z, p), float((p == z).mean()), macro_f1(z, maj), float((maj == z).mean())


def classes(mod, X, garde, cle):
    """classe predite, par lots de 64 : une seule petite copie en virgule flottante a la fois"""
    p = []
    for k in range(0, len(X), 64):
        Z = X[k:k + 64].astype(np.float32)
        if garde is not None:
            Z = np.where(garde[k:k + 64, ..., None], Z, GRIS)
        p.append(np.asarray(mod.predict_on_batch(donnees.normaliser(Z, cle))).argmax(1))
    return np.concatenate(p)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--modeles", required=True)
    ap.add_argument("--completer", action="store_true")
    a = ap.parse_args()
    sortie = os.path.join(R, "S7", "annexes", "fond_feuille_S7.csv")
    deja = [list(r.values()) for r in csv.DictReader(open(sortie, encoding="utf-8"))] if a.completer else []
    demandes = [m for m in a.modeles.split(",") if m not in {l[0] for l in deja}]
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    import train_e1e4_S5 as campagne
    from cache_images import charger_index
    from perturbations_S7 import chemin_modele
    tf.get_logger().setLevel("ERROR")
    tab, index = charger_index(R)
    val = donnees.lire_partition(R, "val_S3.csv")
    y = np.array([donnees.INDEX_CLASSE[c] for _i, c, _g in val])
    X = np.stack([tab[index[i]] for i, _c, _g in val])
    sat = np.stack([np.asarray(Image.fromarray(x).convert("HSV"))[..., 1] for x in X]).astype(np.float32) / 255
    rng = np.random.default_rng(2026)
    lignes = deja
    if not deja:
        f, e, fm, em = regression_bords(tab, index)
        lignes.append(["regression_8_pixels_du_bord", "fond", "", "", "%.4f" % f, "%.4f" % e])
        lignes.append(["classe_majoritaire", "", "", "", "%.4f" % fm, "%.4f" % em])
    variantes = [("image_entiere", "", None)]
    for s in SEUILS:
        m = sat >= s
        variantes += [("feuille_seule", s, m), ("fond_seul", s, ~m)]
    # controle : meme aire que la feuille (seuil 0,20), disposee en bloc decale au hasard
    m = sat >= 0.20
    dec = rng.integers(40, 184, size=(len(X), 2))
    variantes.append(("fond_seul_masque_decale", 0.20,
                      ~np.stack([np.roll(m[i], tuple(dec[i]), (0, 1)) for i in range(len(X))])))
    for ident in demandes:
        if ident == "E0_F4_g42":
            chemin, cle = "resultats/S6_determinisme/E0_F4_a/modele_E0_graine42.keras", "cnn_maison"
        else:
            chemin, exp = chemin_modele(ident)
            cle = campagne.EXPERIENCES[exp][1]
        mod = tf.keras.models.load_model(os.path.join(R, chemin))
        for nom, s, garde in variantes:
            p = classes(mod, X, garde, cle)
            lignes.append([ident, nom, s, "" if garde is None else "%.3f" % garde.mean(),
                           "%.4f" % macro_f1(y, p), "%.4f" % (p == y).mean()])
            print("  ".join(str(v) for v in lignes[-1]), flush=True)
        tf.keras.backend.clear_session()
    with open(sortie, "w", newline="", encoding="utf-8") as g:
        w = csv.writer(g, lineterminator="\n")
        w.writerow(["modele", "image", "seuil_saturation", "part_conservee", "macro_f1", "exactitude"])
        w.writerows(lignes)
    print("\n".join("  ".join(l) for l in lignes[:2]))
    from commandes_S7 import consigner
    consigner("fond_feuille")
    return 0


if __name__ == "__main__":
    sys.exit(main())
