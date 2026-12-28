# -*- coding: utf-8 -*-
"""
PFA 07 - Kit de rejeu - Reconstruit data/ a partir des deux depots d'images, sans dependance cachee.

Chaque image du manifeste S3 est lue dans l'objet Git du commit exact (jamais dans la copie de
travail : quatorze noms PlantDoc contiennent un "?", que Windows refuse), son SHA-256 est compare
au manifeste, puis elle est ecrite sous le nom attendu (S7/kit_rejeu/plantdoc_mapping.tsv).

Usage :
  git clone --no-checkout https://github.com/spMohanty/PlantVillage-Dataset pv
  git clone --no-checkout https://github.com/pratikkayal/PlantDoc-Dataset pd
  python scripts/preparer_corpus_S7.py --plantvillage pv --plantdoc pd
Code retour 0 si toutes les images sont conformes. Un fichier deja present n'est jamais ecrase.
"""
import argparse
import csv
import hashlib
import os
import shutil
import subprocess
import sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COMMIT = {"PlantVillage": "7f7ecc7e1eaca78107e3affe7cb5abd9427e139a", "PlantDoc": "5467f6012d78d1c446145d5f582da6096f852ae8"}
DOSSIER = {"PlantVillage": "PlantVillage-Dataset", "PlantDoc": "PlantDoc-tomato"}
AUTRES = {"PlantVillage": ["leaf-map.json", "README_HF.md"], "PlantDoc": []}


class Depot:
    """lecture d'objets par un seul processus git cat-file --batch"""

    def __init__(self, chemin, commit):
        self.c = commit
        self.p = subprocess.Popen(["git", "-C", chemin, "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)

    def lire(self, rel):
        self.p.stdin.write(("%s:%s\n" % (self.c, rel)).encode("utf-8"))
        self.p.stdin.flush()
        t = self.p.stdout.readline().split()
        if len(t) < 3 or t[1] != b"blob":
            return None
        d = self.p.stdout.read(int(t[2]))
        self.p.stdout.read(1)
        return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plantvillage", required=True)
    ap.add_argument("--plantdoc", required=True)
    ap.add_argument("--sortie", default=os.path.join(R, "data"))
    ap.add_argument("--commits", default="", help="essai local : <commit PlantVillage>,<commit PlantDoc>")
    a = ap.parse_args()
    com = dict(zip(COMMIT, a.commits.split(","))) if a.commits else COMMIT
    t = os.path.join(R, "S7", "kit_rejeu", "plantdoc_mapping.tsv")
    noms = dict(l.rstrip("\n").split("\t") for l in open(t, encoding="utf-8") if "\t" in l)
    ecarts = 0
    for corpus, src in (("PlantVillage", a.plantvillage), ("PlantDoc", a.plantdoc)):
        D = Depot(src, com[corpus])
        n = deja = 0
        with open(os.path.join(R, "livrable3_annexes", "manifest_S3.csv"), encoding="utf-8-sig", newline="") as f:
            lignes = [(r["id_image"], r["sha256"]) for r in csv.DictReader(f) if r["corpus"] == corpus]
        for rel, h in lignes + [(x, None) for x in AUTRES[corpus]]:
            d = D.lire(rel)
            if d is None or (h and hashlib.sha256(d).hexdigest() != h):
                ecarts += 1
                print("   ECART %s : %s" % ("absent du depot" if d is None else "empreinte differente", rel))
                continue
            q = os.path.join(a.sortie, DOSSIER[corpus], *noms.get(rel, rel).split("/"))
            n += 1
            if os.path.exists(q):
                deja += 1
                continue
            os.makedirs(os.path.dirname(q), exist_ok=True)
            with open(q, "wb") as g:
                g.write(d)
        print("%s : %d fichiers conformes sur %d (dont %d deja en place)" % (corpus, n, len(lignes) + len(AUTRES[corpus]), deja))
    q = os.path.join(a.sortie, DOSSIER["PlantDoc"], "mapping.tsv")
    if not os.path.exists(q):
        shutil.copyfile(t, q)
    print("CONFORME" if not ecarts else "NON CONFORME : %d ecarts" % ecarts)
    return 1 if ecarts else 0


if __name__ == "__main__":
    sys.exit(main())
