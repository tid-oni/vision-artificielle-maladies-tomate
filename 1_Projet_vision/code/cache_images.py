# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S3 - Cache de decodage des images.

Motivation
----------
L'entrainement relit et redecode chaque image a chaque epoque. Mesure sur ce
poste : environ 3,7 s par lot de 32, soit une dizaine de minutes par epoque et
plusieurs heures pour les trois graines de E0, alors que le calcul du reseau
lui-meme est marginal.

Le cache stocke UNE SEULE FOIS le resultat de l'etape deterministe du
pretraitement : lecture, conversion RGB et redimensionnement en 224 x 224, en
uint8. Les etapes variables (augmentation aleatoire, normalisation propre a
l'architecture) restent appliquees a chaque lot par donnees.py, inchange.

Le cache ne modifie donc pas le pipeline valide en R7 : il memorise son
prefixe deterministe. tests_pipeline.py verifie cette equivalence image par
image sur un echantillon.

Taille : 7 209 images x 224 x 224 x 3 octets = environ 1,1 Go, lu en
memory-map, sans charger le tableau entier en memoire vive.

Usage (depuis le dossier 'pfa 2026') :
  python scripts/cache_images.py              construit le cache manquant
  python scripts/cache_images.py --refaire    reconstruit tout

Sorties (cache/) :
  images_224.npy    tableau uint8 (N, 224, 224, 3)
  index.json        correspondance id_image -> ligne, et parametres du cache
"""
import argparse
import json
import os
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import donnees  # noqa: E402

LISTES = ["train_S3.csv", "val_S3.csv", "test_interne_S3.csv"]


def chemin_cache(racine):
    return (os.path.join(racine, "cache", "images_224.npy"),
            os.path.join(racine, "cache", "index.json"))


def charger_index(racine):
    """Retourne (tableau memmap, index) ou (None, None) si le cache est absent."""
    npy, idx = chemin_cache(racine)
    if not (os.path.exists(npy) and os.path.exists(idx)):
        return None, None
    with open(idx, encoding="utf-8") as f:
        meta = json.load(f)
    if meta.get("taille") != donnees.TAILLE:
        return None, None
    try:
        arr = np.load(npy, mmap_mode="r")
    except Exception:
        return None, None
    if arr.shape[0] != len(meta["index"]):
        return None, None
    return arr, meta["index"]


def main():
    ici = os.path.dirname(os.path.abspath(__file__))
    racine = os.path.dirname(ici)
    ap = argparse.ArgumentParser()
    ap.add_argument("--racine", default=racine)
    ap.add_argument("--refaire", action="store_true")
    a = ap.parse_args()

    npy, idx = chemin_cache(a.racine)
    os.makedirs(os.path.dirname(npy), exist_ok=True)
    if not a.refaire and charger_index(a.racine)[0] is not None:
        print("Cache deja present et coherent : %s" % npy)
        print("Utiliser --refaire pour le reconstruire.")
        return 0

    identifiants = []
    vus = set()
    for nom in LISTES:
        for ident, _classe, _groupe in donnees.lire_partition(a.racine, nom):
            if ident not in vus:
                vus.add(ident)
                identifiants.append(ident)
    n = len(identifiants)
    t = donnees.TAILLE
    octets = n * t * t * 3
    print("Images a mettre en cache : %d" % n)
    print("Taille du fichier        : %.2f Go" % (octets / 1e9))

    arr = np.lib.format.open_memmap(npy, mode="w+", dtype=np.uint8, shape=(n, t, t, 3))
    debut = time.time()
    for i, ident in enumerate(identifiants):
        chemin = donnees.chemin_image(a.racine, ident)
        if chemin is None:
            raise FileNotFoundError(ident)
        arr[i] = donnees.charger_image(chemin, t).astype(np.uint8)
        if (i + 1) % 500 == 0 or i + 1 == n:
            ecoule = time.time() - debut
            reste = ecoule / (i + 1) * (n - i - 1)
            print("  %5d / %d   %5.0f s ecoulees, ~%3.0f s restantes"
                  % (i + 1, n, ecoule, reste), flush=True)
    arr.flush()
    del arr

    with open(idx, "w", encoding="utf-8") as f:
        json.dump({"taille": t,
                   "interpolation": "bilineaire",
                   "contenu": "image decodee RGB redimensionnee, avant augmentation "
                              "et avant normalisation",
                   "index": {ident: i for i, ident in enumerate(identifiants)}},
                  f, ensure_ascii=False)
    print("\nCache ecrit : %s (%.2f Go) en %.0f s"
          % (npy, os.path.getsize(npy) / 1e9, time.time() - debut))
    return 0


if __name__ == "__main__":
    sys.exit(main())
