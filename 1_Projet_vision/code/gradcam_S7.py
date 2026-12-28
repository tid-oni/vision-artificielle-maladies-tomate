# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Cartes Grad-CAM du modele retenu (cahier des charges 6.3 ;
livrable S2, section 7.2 ; expertise S6, section 3). Analyse descriptive : aucune
decision ne s'appuie sur ces cartes.

Tirage des planches (regle du livrable S2) : 5 predictions correctes, 5 erreurs de
confiance superieure a 0,9 et 5 cas ou la carte est surtout hors de la feuille
(part < 0,5), tires au hasard, graine 2026, parmi toutes les images du jeu.

Indicateur : part de la carte (normalisee a somme 1) situee sur la feuille.
  val    feuille = saturation HSV >= 0,20. Masque APPROCHE : il peut exclure des
         lesions sombres et inclure un fond sature ; l'indicateur n'est donc ni une
         borne basse ni une borne haute (correction du rapport S6, section 2.4).
  scene  feuille = union des boites annotees de TE-crop v1.3 (annotation humaine),
         sur les scenes qui en ont une. Exige l'ouverture des tests (memes verrous
         qu'evaluation_finale_S7.py).
Une carte montre ce qui accompagne une prediction, pas ce qui la cause : le test
feuille seule / fond seul (fond_feuille_S7.py) est donne a cote.

Usage (conteneur pfa07:s5) :
  python scripts/gradcam_S7.py --jeu val --modeles E1_G_aucune_g42,E1_RB_aucune_g42
Sorties : S7/annexes/gradcam/gradcam_<jeu>_S7.csv et .txt ; planches de validation
dans S7/annexes/gradcam/, planches de scenes dans resultats/S7/gradcam_scene/
(images PlantDoc : jamais redistribuees).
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
import evaluation_finale_S7 as ev  # noqa: E402
import perturbations_S7 as pert  # noqa: E402

R = ev.R
CL = donnees.CLASSES
CLE = {"E0": "cnn_maison", "E1": "mobilenet_v3_small", "E2": "mobilenet_v3_large", "E3": "efficientnet_b0", "E4": "mobilenet_v2"}


def cartes(tf, m, X):
    """-> probabilites [n,5], cartes [n,224,224] de la classe predite"""
    couche = [l for l in m.layers if len(l.output.shape) == 4][-1]
    if isinstance(couche, tf.keras.Model):
        suite = m.layers[m.layers.index(couche) + 1:]

        def gm(x):
            f_ = z = couche(x, training=False)
            for l_ in suite:
                z = l_(z, training=False) if isinstance(l_, tf.keras.layers.Dropout) else l_(z)
            return f_, z
    else:
        g_ = tf.keras.Model(m.inputs, [couche.output, m.output])
        gm = lambda x: g_(x, training=False)
    P, C = [], []
    for i in range(0, len(X), 16):
        x = tf.convert_to_tensor(X[i:i + 16])
        with tf.GradientTape() as tape:
            f, out = gm(x)
            score = tf.reduce_sum(tf.reduce_max(out, axis=1))   # somme : gradients independants par image
        w = tf.reduce_mean(tape.gradient(score, f), axis=(1, 2))
        cam = tf.nn.relu(tf.reduce_sum(f * w[:, None, None, :], axis=-1))
        C.append(tf.image.resize(cam[..., None], (224, 224), method="bilinear")[..., 0].numpy())
        P.append(out.numpy())
    return np.concatenate(P), np.concatenate(C)


def charger(jeu):
    """-> ids, classes vraies, images uint8 224, masques feuille"""
    if jeu == "val":
        val = donnees.lire_partition(R, "val_S3.csv")
        X = np.stack([donnees.charger_image(donnees.chemin_image(R, i)).astype(np.uint8) for i, _c, _g in val])
        M = np.stack([np.asarray(Image.fromarray(x).convert("HSV"))[..., 1] >= 0.20 * 255 for x in X])
        return [i for i, _c, _g in val], [c for _i, c, _g in val], X, M
    from PIL import ImageOps
    ev.verrou(False, "gradcam")
    with open(os.path.join(R, "S7", "annexes", "journal_acces_jeux_verrouilles_S7.csv"), "a", newline="", encoding="utf-8") as f:
        csv.writer(f, lineterminator="\n").writerow([ev.heure()[:16], "TE-scene v1.3", "gradcam_S7.py --jeu scene", "images decodees ; predictions et cartes", "OUI",
                                                     "analyse exploratoire, apres l'evaluation unique (N8)"])
    boites = {}
    for r in ev.lire("S6", "annexes", "te_crop_manifeste_v1.3_S6.csv"):
        boites.setdefault(r["id_image"], []).append([int(r[k]) for k in ("xmin", "ymin", "xmax", "ymax")])
    ids, cl, X, M = [], [], [], []
    for r in ev.lire("S6", "annexes", "te_scene_v1.3.csv"):
        i = r["id_image"]
        if i not in boites:
            continue
        with Image.open(donnees.chemin_image(R, i)) as im:
            m = Image.new("L", im.size, 0)
            for x0, y0, x1, y1 in boites[i]:
                m.paste(255, (x0, y0, x1, y1))
            o = im.getexif().get(274, 1)
            X.append(ev.carre(ImageOps.exif_transpose(im)))
        t = {2: Image.FLIP_LEFT_RIGHT, 3: Image.ROTATE_180, 4: Image.FLIP_TOP_BOTTOM, 5: Image.TRANSPOSE,
             6: Image.ROTATE_270, 7: Image.TRANSVERSE, 8: Image.ROTATE_90}.get(o)
        m = m.transpose(t) if t is not None else m
        M.append(np.asarray(m.resize((224, 224), Image.NEAREST)) > 0)
        ids.append(i)
        cl.append(r["classe_harmonisee"])
    return ids, cl, np.stack(X), np.stack(M)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jeu", choices=("val", "scene"), required=True)
    ap.add_argument("--modeles", required=True, help="le dernier sert au tirage des planches")
    a = ap.parse_args()
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    tf.get_logger().setLevel("ERROR")
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    D = os.path.join(R, "S7", "annexes", "gradcam")
    DP = D if a.jeu == "val" else os.path.join(R, "resultats", "S7", "gradcam_scene")
    os.makedirs(D, exist_ok=True)
    os.makedirs(DP, exist_ok=True)
    ids, cl, X, M = charger(a.jeu)
    y = np.array([CL.index(c) for c in cl])
    noms = a.modeles.split(",")
    res, lignes = {}, []
    L = ["PFA 07 - Jalon S7 - Grad-CAM, %s (%d images)" % ("validation" if a.jeu == "val" else "TE-scene v1.3, scenes avec boite", len(ids)), "=" * 78,
         "Classe expliquee : la classe predite. Part de la carte situee sur la feuille ; feuille = %s." % (
             "saturation HSV >= 0,20 (masque approche)" if a.jeu == "val" else "boites annotees"),
         "Part moyenne de la feuille dans l'image : %.3f. Une carte n'est pas une preuve causale." % M.mean(),
         "Pic sur la feuille : la case de 32 pixels ou la carte est la plus forte est couverte au moins a moitie par la feuille.", "",
         "%-26s %10s %10s %10s %14s %14s" % ("modele", "toutes", "correctes", "erreurs", "part < 0,5", "pic feuille")]
    for n in noms:
        m = tf.keras.models.load_model(os.path.join(R, pert.chemin_modele(n)[0]))
        P, C = cartes(tf, m, donnees.normaliser(X.astype(np.float32), CLE[n[:2]]).astype(np.float32))
        s = C.reshape(len(C), -1).sum(1)
        part = np.where(s > 0, (C * M).reshape(len(C), -1).sum(1) / np.where(s > 0, s, 1), np.nan)
        p = P.argmax(1)
        pic = np.stack([M[i, 32 * (k // 224 // 32):, 32 * (k % 224 // 32):][:32, :32].mean() for i, k in enumerate(C.reshape(len(C), -1).argmax(1))])
        res[n] = (P, C, part)
        L.append("%-26s %10.3f %10.3f %10.3f %13.1f%% %13.1f%%" % (n, np.nanmean(part), np.nanmean(part[p == y]),
                 np.nanmean(part[p != y]) if (p != y).any() else float("nan"), 100 * np.nanmean(part < 0.5), 100 * np.mean(pic >= 0.5)))
        for i in range(len(ids)):
            lignes.append([n, ids[i], cl[i], CL[p[i]], "%.4f" % P[i].max(), "%.4f" % part[i], "%.4f" % M[i].mean(), "%.4f" % pic[i]])
        print(L[-1], flush=True)
        tf.keras.backend.clear_session()
    with open(os.path.join(D, "gradcam_%s_S7.csv" % a.jeu), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["modele", "id_image", "classe_vraie", "classe_predite", "probabilite", "part_carte_sur_feuille", "part_feuille_image", "part_feuille_au_pic"])
        w.writerows(lignes)
    P, C, part = res[noms[-1]]
    p, c = P.argmax(1), P.max(1)
    rng = np.random.default_rng(2026)
    L.append("")
    choix = []
    for g, masque in (("correctes", p == y), ("erreurs_confiantes", (p != y) & (c > 0.9)), ("carte_hors_feuille", part < 0.5)):
        pop = np.flatnonzero(masque)
        idx = sorted(rng.choice(pop, min(5, len(pop)), replace=False)) if len(pop) else []
        L.append("planche %-20s %4d images possibles, %d tirees : %s" % (g, len(pop), len(idx), " ; ".join(os.path.basename(ids[i]) for i in idx)))
        if not idx:
            continue
        choix += [(g, i) for i in idx]
        fig, ax = plt.subplots(len(idx), 2 + len(noms), figsize=(2.5 * (2 + len(noms)), 2.6 * len(idx)), squeeze=False)
        for j, i in enumerate(idx):
            ax[j, 0].imshow(X[i]); ax[j, 0].set_title("vraie : %s" % cl[i], fontsize=8)
            ax[j, 1].imshow(M[i], cmap="gray"); ax[j, 1].set_title("feuille %.0f %%" % (100 * M[i].mean()), fontsize=8)
            for k, n in enumerate(noms):
                Pn, Cn, pn = res[n]
                ax[j, 2 + k].imshow(X[i]); ax[j, 2 + k].imshow(Cn[i] / (Cn[i].max() + 1e-12), cmap="jet", alpha=0.45)
                ax[j, 2 + k].set_title("%s\n%s %.2f | feuille %.0f %%" % (n, CL[Pn[i].argmax()], Pn[i].max(), 100 * pn[i]), fontsize=7)
            for q in ax[j]:
                q.axis("off")
        fig.tight_layout()
        fig.savefig(os.path.join(DP, "planche_%s_%s.png" % (a.jeu, g)), dpi=80)
        plt.close(fig)
    open(os.path.join(D, "gradcam_%s_S7.txt" % a.jeu), "w", encoding="utf-8", newline="\n").write("\n".join(L) + "\n")
    print("\n".join(L))
    if a.jeu == "val" and choix:                                # pour la figure du rapport (figures_S7.py) ; ni depot, ni archive
        S = os.path.join(R, "resultats", "S7", "gradcam_val")
        os.makedirs(S, exist_ok=True)
        I = [i for _g, i in choix]
        K = np.stack([C[i] / C[i].max() if C[i].max() > 0 else C[i] for i in I])      # mises a l'echelle AVANT l'arrondi a 16 bits : une carte faible y perdait ses niveaux
        np.savez_compressed(os.path.join(S, "selection.npz"), modele=noms[-1], groupe=[g for g, _i in choix], images=X[I].astype(np.uint8), cartes=K.astype(np.float16),
                            vraie=[cl[i] for i in I], predite=[CL[p[i]] for i in I], confiance=c[I], part=part[I])
    from commandes_S7 import consigner
    consigner("gradcam_%s" % a.jeu)
    return 0


if __name__ == "__main__":
    sys.exit(main())
