# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S6 - Etude des augmentations (ablation controlee).

Ce que demandent les deux sources
---------------------------------
  Cahier des charges, table 10.1 : S6 = "Etude des augmentations et de leur
  effet", resultat attendu "Resultats E3" (E3 du cadrage = modele choisi avec
  augmentation). Section 5.4 : "Trois configurations seront comparees : sans
  augmentation, augmentations geometriques, puis augmentations geometriques et
  photometriques moderees." Section 9.3 : retrait "entrainement sans
  augmentation".
  Expertise S5, section 8 : "Etude des augmentations prevue au cadrage.
  Ablation controlee, memes graines et budget."

Les trois configurations
------------------------
  aucune       aucune transformation ; seul l'ordre des lots est tire au hasard.
  geometrique  symetrie horizontale, rotation +/-15 deg, zoom +/-10 % ; le
               facteur de luminosite est TIRE mais non applique, pour que les
               tirages geometriques soient exactement ceux de geo_photo.
  geo_photo    donnees.augmenter tel quel : la configuration de la campagne
               E1-E4 (luminosite +/-10 % en plus).

Tout le reste est identique et vient du script scelle train_e1e4_S5.py :
architecture, tete, Adam 1e-3, lots de 32, 10 epoques au plus, patience 3,
graines 42, 2025, 2026, 7, 1337, partitions train_S3 / val_S3, checkpoint au
meilleur macro-F1 de validation. Le script scelle n'est pas modifie : ce
module remplace seulement la fonction donnees.augmenter avant de l'appeler.

Controle avant entrainement (--autotest, toujours execute)
----------------------------------------------------------
Sur 20 images du cache et 5 graines, on verifie que :
  1. geometrique consomme exactement les memes tirages que donnees.augmenter
     (memes valeurs, meme nombre) ;
  2. donnees.augmenter(x) == clip(geometrique(x) * facteur, 0, 255) a
     l'identique : la seule difference est bien la luminosite ;
  3. aucune renvoie l'image inchangee.
Le script refuse d'entrainer si un controle echoue.

Aucun jeu de test n'est lu : train_e1e4_S5.py ne lit que train_S3 et val_S3.

Usage (via le lanceur a configuration fixee) :
  python scripts/lancer_config_S6.py --intra 4 --inter 1 --determinisme \
     --fiche resultats/ablation_S6/aucune/fiche.txt \
     scripts/train_ablation_S6.py --config aucune -- --experiences E1 \
     --graines 42,2025,2026,7,1337 --sortie ablation_S6/aucune
"""
import argparse
import os
import random
import sys

import numpy as np
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402

AUGMENTER_ORIGINAL = donnees.augmenter

DESCRIPTIONS = {
    "aucune": "aucune transformation (ordre des lots seul tire au hasard)",
    "geometrique": "symetrie horizontale, rotation +/-15 deg, zoom +/-10 % "
                   "(facteur de luminosite tire mais non applique)",
    "geo_photo": "symetrie horizontale, rotation +/-15 deg, zoom +/-10 %, "
                 "luminosite +/-10 % (donnees.augmenter, configuration E1-E4)",
}


def augmenter_aucune(x, alea):
    return x


def augmenter_geometrique(x, alea):
    """Recopie de donnees.augmenter sans l'application de la luminosite.

    L'ordre et le nombre des tirages sont identiques a l'original ; le
    controle --autotest le verifie avant tout entrainement.
    """
    img = Image.fromarray(np.clip(x, 0, 255).astype(np.uint8))
    if alea.random() < 0.5:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    angle = alea.uniform(-15.0, 15.0)
    if abs(angle) > 0.01:
        img = img.rotate(angle, resample=Image.BILINEAR, fillcolor=(0, 0, 0))
    facteur = alea.uniform(0.9, 1.1)
    if abs(facteur - 1.0) > 0.001:
        cote = img.size[0]
        neuf = max(8, int(round(cote * facteur)))
        img = img.resize((neuf, neuf), Image.BILINEAR)
        if neuf > cote:
            d = (neuf - cote) // 2
            img = img.crop((d, d, d + cote, d + cote))
        else:
            fond = Image.new("RGB", (cote, cote), (0, 0, 0))
            d = (cote - neuf) // 2
            fond.paste(img, (d, d))
            img = fond
    y = np.asarray(img, dtype=np.float32)
    alea.uniform(0.9, 1.1)          # luminosite : tiree, NON appliquee
    return y


FONCTIONS = {"aucune": augmenter_aucune, "geometrique": augmenter_geometrique,
             "geo_photo": AUGMENTER_ORIGINAL}


class AleaEnregistre(random.Random):
    """random.Random qui garde la trace de chaque tirage."""

    def __init__(self, graine):
        super().__init__(graine)
        self.tirages = []

    def random(self):
        v = super().random()
        self.tirages.append(("random", v))
        return v

    def uniform(self, a, b):
        v = super().uniform(a, b)
        self.tirages.append(("uniform", v))
        return v


def autotest(racine):
    from cache_images import charger_index
    tab, index = charger_index(racine)
    if tab is None:
        return False, ["cache absent : autotest impossible"]
    train = donnees.lire_partition(racine, "train_S3.csv")[:20]
    lignes, ok = [], True
    for graine in (42, 2025, 2026, 7, 1337):
        for ident, _c, _g in train:
            x = tab[index[ident]].astype(np.float32)
            r1, r2 = AleaEnregistre(graine), AleaEnregistre(graine)
            y_orig = AUGMENTER_ORIGINAL(x.copy(), r1)
            y_geo = augmenter_geometrique(x.copy(), r2)
            if r1.tirages != r2.tirages:
                ok = False
                lignes.append("ECHEC tirages differents : %s graine %d" % (ident, graine))
                continue
            facteur = r1.tirages[-1][1]
            if not np.array_equal(y_orig, np.clip(y_geo * facteur, 0.0, 255.0)):
                ok = False
                lignes.append("ECHEC luminosite : %s graine %d" % (ident, graine))
            if not np.array_equal(augmenter_aucune(x, r1), x):
                ok = False
                lignes.append("ECHEC identite : %s graine %d" % (ident, graine))
    lignes.append("autotest : %s (%d images x 5 graines)"
                  % ("CONFORME" if ok else "NON CONFORME", len(train)))
    return ok, lignes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True, choices=sorted(FONCTIONS))
    ap.add_argument("--racine", default=os.path.dirname(ICI))
    ap.add_argument("reste", nargs=argparse.REMAINDER,
                    help="arguments transmis a train_e1e4_S5.py (apres --)")
    a = ap.parse_args()
    reste = a.reste[1:] if a.reste and a.reste[0] == "--" else a.reste

    ok, lignes = autotest(a.racine)
    print("\n".join(lignes), flush=True)
    if not ok:
        return 4

    import train_e1e4_S5 as campagne
    donnees.augmenter = FONCTIONS[a.config]

    ecrire_config_original = campagne.ecrire_config

    def ecrire_config(chemin, *args, **kw):
        ecrire_config_original(chemin, *args, **kw)
        with open(chemin, "a", encoding="utf-8") as f:
            f.write("ablation_S6:\n")
            f.write("  configuration: %s\n" % a.config)
            f.write("  augmentation_effective: %s\n" % DESCRIPTIONS[a.config])
            f.write("  note: la ligne augmentation.entrainement ci-dessus est ecrite en dur "
                    "par le script scelle train_e1e4_S5.py ; pour l'ablation, seule la "
                    "presente section fait foi.\n")
            f.write("  autotest: %s\n" % lignes[-1])
    campagne.ecrire_config = ecrire_config

    sys.argv = ["train_e1e4_S5.py"] + reste
    return campagne.main()


if __name__ == "__main__":
    sys.exit(main())
