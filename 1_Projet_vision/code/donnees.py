# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S3 - Chargement, pretraitement et augmentation des images.

Module partage par tests_pipeline.py (R7) et train_e0.py (R8), afin que les
tests portent exactement sur le code utilise a l'entrainement. Il ne depend
que de Pillow et numpy : il est donc verifiable independamment du cadre
d'apprentissage.

Conventions figees
------------------
  - lecture en RGB (Pillow), jamais BGR ;
  - redimensionnement en 224 x 224, interpolation bilineaire ;
  - sortie float32 ;
  - les transformations aleatoires ne s'appliquent QUE si alea est fourni,
    ce qui rend le chemin validation/test deterministe par construction.

Normalisations par architecture
-------------------------------
  cnn_maison            x / 255                -> [0, 1]
  mobilenet_v3          x tel quel, [0, 255]   normalisation integree au
  mobilenet_v3_small    x tel quel, [0, 255]   graphe keras.applications
  mobilenet_v3_large    x tel quel, [0, 255]
  efficientnet_b0       x tel quel, [0, 255]   idem
  mobilenet_v2          x / 127,5 - 1          -> [-1, 1] : AUCUNE
                                               normalisation integree

Pour MobileNetV3 et EfficientNet-B0, les modeles Keras embarquent leur propre
couche de normalisation (Rescaling/Normalization). Appliquer en amont une
division par 255 produirait une double normalisation silencieuse, erreur que
le rapport d'expertise signale au point 11 de ses reponses techniques. Les
fonctions ci-dessous rendent ce choix explicite et testable.

Extension du jalon S5 (addendum au protocole, version 1.3)
----------------------------------------------------------
Les quatre architectures comparees en E1 a E4 sont nommees explicitement dans
l'addendum 1.3, l'expertise S4 exigeant des conditions identiques et donc des
architectures identifiees. Trois cles sont ajoutees ici :

  mobilenet_v3_small    identique a la cle historique 'mobilenet_v3' ;
  mobilenet_v3_large    meme famille, meme prefixe de normalisation integre ;
  mobilenet_v2          cas DIFFERENT : l'inspection du graphe
                        (verif_graphe_S5.txt) etablit que MobileNetV2 ne
                        contient AUCUNE couche Rescaling. Le reseau attend
                        des valeurs dans [-1, 1]. Omettre cette
                        normalisation amont serait l'erreur symetrique de
                        celle signalee au jalon S3 : la premiere
                        convolution recevrait des entrees d'echelle 255.

La cle historique 'mobilenet_v3' est conservee inchangee : budget_e1_S4.py et
tests_pipeline.py l'emploient, et leurs resultats publies doivent rester
reproductibles a l'identique.
"""
import csv
import os

import numpy as np
from PIL import Image

TAILLE = 224
CLASSES = ["alternariose", "cladosporiose", "mildiou", "saine", "septoriose"]
INDEX_CLASSE = {c: i for i, c in enumerate(CLASSES)}

# Architectures dont le graphe keras.applications porte deja sa propre couche
# de normalisation : ne rien appliquer en amont (verif_graphe_S4/S5).
NORMALISATION_INTEGREE = ("mobilenet_v3", "mobilenet_v3_small",
                          "mobilenet_v3_large", "efficientnet_b0")
# Architectures attendant une entree dans [-1, 1], normalisation a appliquer.
NORMALISATION_SYMETRIQUE = ("mobilenet_v2",)

RACINES = {
    "PlantVillage": os.path.join("data", "PlantVillage-Dataset"),
    "PlantDoc": os.path.join("data", "PlantDoc-tomato"),
}


_MAPPING = {}


def mapping_plantdoc(racine_projet):
    """Table identifiant d'origine -> nom de fichier reellement present sur disque.

    Quatorze fichiers PlantDoc portent un '?' dans leur nom d'origine, que
    Windows n'autorise pas : ils ont ete assainis au telechargement ('?' -> '_')
    et la correspondance est conservee dans data/PlantDoc-tomato/mapping.tsv.
    Le manifeste conserve l'identifiant d'origine ; tout acces disque doit donc
    passer par cette table.
    """
    if racine_projet in _MAPPING:
        return _MAPPING[racine_projet]
    table = {}
    chemin = os.path.join(racine_projet, "data", "PlantDoc-tomato", "mapping.tsv")
    if os.path.exists(chemin):
        with open(chemin, encoding="utf-8") as f:
            for ligne in f:
                parts = ligne.rstrip("\n").split("\t")
                if len(parts) == 2:
                    table[parts[0]] = parts[1]
    _MAPPING[racine_projet] = table
    return table


def chemin_image(racine_projet, id_image):
    """Chemin disque d'un identifiant du manifeste, quel que soit le corpus."""
    candidats = [id_image]
    assaini = mapping_plantdoc(racine_projet).get(id_image)
    if assaini and assaini != id_image:
        candidats.append(assaini)
    for ident in candidats:
        for sous in RACINES.values():
            essai = os.path.join(racine_projet, sous, ident.replace("/", os.sep))
            if os.path.exists(essai):
                return essai
    return None


def charger_image(chemin, taille=TAILLE):
    """Lit une image et renvoie un tableau RGB float32 de forme (taille, taille, 3).

    La conversion en RGB est explicite : elle garantit l'ordre des canaux et
    neutralise les images en niveaux de gris, en CMJN ou avec canal alpha.
    """
    with Image.open(chemin) as im:
        im = im.convert("RGB").resize((taille, taille), Image.BILINEAR)
        return np.asarray(im, dtype=np.float32)


def normaliser(x, architecture):
    """Applique la normalisation propre a l'architecture visee."""
    if architecture == "cnn_maison":
        return x / 255.0
    if architecture in NORMALISATION_INTEGREE:
        # normalisation integree au graphe Keras : ne rien faire ici
        return x
    if architecture in NORMALISATION_SYMETRIQUE:
        # MobileNetV2 : aucune couche Rescaling dans le graphe, le reseau
        # attend [-1, 1]. Verifie par verif_graphe_S5.py.
        return x / 127.5 - 1.0
    raise ValueError("architecture inconnue : %s" % architecture)


def augmenter(x, alea):
    """Augmentations controlees, appliquees uniquement a l'entrainement.

    Amplitudes volontairement moderees : le rapport d'expertise signale
    qu'une augmentation trop agressive efface ou denature les symptomes,
    qui sont ici de petites lesions foliaires.

      - symetrie horizontale             (une feuille n'a pas de lateralite)
      - rotation  +/- 15 degres
      - zoom      +/- 10 %
      - luminosite +/- 10 %

    Ne sont PAS appliquees : symetrie verticale (change l'orientation
    naturelle de la feuille), deformations de teinte (la couleur porte le
    symptome), flou (efface les lesions fines).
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
        if neuf > cote:                      # zoom avant : recadrage central
            d = (neuf - cote) // 2
            img = img.crop((d, d, d + cote, d + cote))
        else:                                # zoom arriere : remplissage noir
            fond = Image.new("RGB", (cote, cote), (0, 0, 0))
            d = (cote - neuf) // 2
            fond.paste(img, (d, d))
            img = fond

    y = np.asarray(img, dtype=np.float32)
    y = np.clip(y * alea.uniform(0.9, 1.1), 0.0, 255.0)
    return y


def lire_partition(racine_projet, nom_csv):
    """Lit une liste de partition et renvoie [(id_image, classe, groupe), ...]."""
    chemin = os.path.join(racine_projet, "livrable3_annexes", nom_csv)
    with open(chemin, encoding="utf-8-sig", newline="") as f:
        return [(r["id_image"], r["classe_harmonisee"], r["groupe_id"])
                for r in csv.DictReader(f)]


def charger_lot(racine_projet, elements, architecture, alea=None, taille=TAILLE,
                cache=None):
    """Charge un lot d'images en tableau (n, taille, taille, 3) et ses etiquettes.

    alea : instance de random.Random. S'il vaut None, aucune transformation
    aleatoire n'est appliquee ; le resultat est alors strictement deterministe.

    cache : couple (tableau, index) produit par cache_images.charger_index().
    Le cache ne contient que le resultat de l'etape DETERMINISTE (lecture,
    conversion RGB, redimensionnement). L'augmentation et la normalisation
    restent appliquees ici, a l'identique. Un identifiant absent du cache
    retombe automatiquement sur la lecture disque.
    """
    tab, index = cache if cache else (None, None)
    X = np.zeros((len(elements), taille, taille, 3), dtype=np.float32)
    y = np.zeros((len(elements),), dtype=np.int64)
    for i, (ident, classe, _groupe) in enumerate(elements):
        ligne = index.get(ident) if index is not None else None
        if ligne is not None:
            img = tab[ligne].astype(np.float32)
        else:
            chemin = chemin_image(racine_projet, ident)
            if chemin is None:
                raise FileNotFoundError(ident)
            img = charger_image(chemin, taille)
        if alea is not None:
            img = augmenter(img, alea)
        X[i] = normaliser(img, architecture)
        y[i] = INDEX_CLASSE[classe]
    return X, y
