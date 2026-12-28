# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S3 - R3/R4 : regroupement anti-fuite fonde sur l'identite de feuille.

Motif du changement
-------------------
Le regroupement du jalon S2 reposait sur la seule proximite perceptuelle
(pHash, distance de Hamming <= 10). L'audit S3 (audit_identite_feuille.py)
montre que ce critere est inadapte a la detection d'identite de feuille :

  - precision au seuil 10 : 6,6 % seulement des paires liees sont la meme feuille ;
  - rappel au seuil 10    : 9,3 % seulement des paires de meme feuille sont liees ;
  - distance pHash mediane entre deux vues d'une meme feuille : 24 bits.

Consequences constatees : une composante parasite de 521 images (5 classes,
8 sessions) et surtout 144 feuilles reparties entre plusieurs partitions,
soit une fuite reelle non detectee par le controle S2.

Correction retenue
------------------
Le rapport d'expertise S2 (reponse technique n.1) recommande d'exploiter
"prefixes de prise de vue, numero de feuille, series temporelles". PlantVillage
encode effectivement l'identite de la feuille dans le nom de fichier :

    <uuid>___RS_Erly.B 8389.JPG          -> session RS_Erly.B, feuille 8389
    <uuid>___GHLB2 Leaf 131.1.JPG        -> feuille GHLB2 Leaf 131, vue .1
    <uuid>___GHLB_PS Leaf 24 Day 16.jpg  -> feuille GHLB_PS Leaf 24, jour 16

Le groupe devient donc l'union (union-find) de deux relations :
  1. PREUVE PRIMAIRE  : meme code de feuille  (metadonnee d'acquisition) ;
  2. FILET SECONDAIRE : distance pHash <= 8   (quasi-doublons sans code commun).

Le seuil secondaire est ramene de 10 a 8 : a 10 la precision tombe a 6,6 % et
le chainage transitif fabrique la composante de 521 images.

PlantDoc ne porte pas de code d'acquisition exploitable ; ce corpus constitue
integralement TE-scene et n'est pas partitionne, la question ne se pose donc pas.

Usage (depuis le dossier 'pfa 2026') :
  python scripts/groupes_identite.py

Sorties (livrable3_annexes/) :
  manifest_S3.csv        manifeste regroupe et repartitionne
  train_S3.csv, val_S3.csv, test_interne_S3.csv
  effectifs_S3.csv       effectifs par classe et partition, S2 vs S3
  groupes_S3.csv         composition de chaque groupe multi-images
"""
import argparse
import collections
import csv
import os
import random
import re
import sys

import numpy as np

RATIOS = {"train": 0.70, "val": 0.15, "test_interne": 0.15}
CLASSES = ["alternariose", "cladosporiose", "mildiou", "saine", "septoriose"]


def code_feuille(id_image):
    """Identifiant de la feuille physique, deduit du nom de fichier PlantVillage.

    Retire le suffixe de vue ('.1', '.2') et l'indication de jour ('Day 16'),
    qui designent plusieurs cliches d'une meme feuille.
    Retourne None si le nom ne porte pas de code exploitable.
    """
    base = os.path.basename(id_image)
    if "___" not in base:
        return None
    reste = os.path.splitext(base.split("___", 1)[1])[0].strip()
    reste = re.sub(r"\s+Day\s+\d+$", "", reste)      # serie temporelle
    reste = re.sub(r"\.\d+$", "", reste)             # vue supplementaire
    return reste or None


class UnionFind:
    def __init__(self, n):
        self.p = list(range(n))

    def find(self, x):
        while self.p[x] != x:
            self.p[x] = self.p[self.p[x]]
            x = self.p[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.p[rb] = ra


def paires_proches(hashes, seuil):
    """Paires (i, j) de distance de Hamming <= seuil entre empreintes 64 bits."""
    arr = np.array([int(h, 16) for h in hashes], dtype=np.uint64)
    n = len(arr)
    pop = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint8)
    out = []
    for i0 in range(0, n, 256):
        i1 = min(i0 + 256, n)
        x = arr[i0:i1, None] ^ arr[None, :]
        d = pop[x.view(np.uint8).reshape(i1 - i0, n, 8)].sum(axis=2)
        ii, jj = np.nonzero(d <= seuil)
        m = (ii + i0) < jj
        for i, j in zip(ii[m] + i0, jj[m]):
            out.append((int(i), int(j)))
    return out


def main():
    ici = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser()
    ap.add_argument("--racine", default=os.path.dirname(ici))
    ap.add_argument("--seuil", type=int, default=8,
                    help="seuil pHash du filet secondaire (defaut 8)")
    ap.add_argument("--graine", type=int, default=2026)
    a = ap.parse_args()

    src = os.path.join(a.racine, "livrable2_annexes", "manifest.csv")
    out = os.path.join(a.racine, "livrable3_annexes")
    os.makedirs(out, exist_ok=True)

    with open(src, encoding="utf-8-sig", newline="") as f:
        lecteur = csv.DictReader(f)
        cols = lecteur.fieldnames
        lignes = [r for r in lecteur]

    pv = [r for r in lignes if r["corpus"] == "PlantVillage" and r["statut"] == "retenue"]
    n = len(pv)
    print("PlantVillage retenues : %d" % n)

    # --- 1. Regroupement : code feuille (primaire) U pHash <= seuil (secondaire)
    uf = UnionFind(n)
    par_code = collections.defaultdict(list)
    sans_code = 0
    for i, r in enumerate(pv):
        c = code_feuille(r["id_image"])
        if c:
            par_code[c].append(i)
        else:
            sans_code += 1
    liens_code = 0
    for membres in par_code.values():
        for k in range(1, len(membres)):
            uf.union(membres[0], membres[k])
            liens_code += 1
    print("Codes de feuille distincts : %d  (images sans code : %d)"
          % (len(par_code), sans_code))
    print("Liens par identite de feuille : %d" % liens_code)

    pp = paires_proches([r["phash"] for r in pv], a.seuil)
    liens_phash = 0
    for i, j in pp:
        if uf.find(i) != uf.find(j):
            liens_phash += 1
        uf.union(i, j)
    print("Paires pHash <= %d : %d  (dont %d apportent un lien nouveau)"
          % (a.seuil, len(pp), liens_phash))

    groupes = collections.defaultdict(list)
    for i in range(n):
        groupes[uf.find(i)].append(i)
    tailles = sorted((len(m) for m in groupes.values()), reverse=True)
    print("Groupes : %d (dont %d de taille > 1, plus grand : %d)"
          % (len(groupes), sum(1 for t in tailles if t > 1), tailles[0]))

    # identifiants de groupe stables (tries par plus petit index membre)
    ordonnes = sorted(groupes.values(), key=lambda m: min(m))
    for k, membres in enumerate(ordonnes):
        for i in membres:
            pv[i]["groupe_id"] = "H%05d" % k

    # --- 2. Partition 70/15/15 par groupes, stratifiee par classe --------
    # Methode identique au jalon S2 : classe majoritaire du groupe, gros
    # groupes d'abord, affectation au deficit relatif maximal.
    rng = random.Random(a.graine)
    par_classe = collections.defaultdict(list)
    for membres in ordonnes:
        cl = collections.Counter(pv[i]["classe_harmonisee"] for i in membres)
        par_classe[max(cl, key=lambda c: cl[c])].append((len(membres), membres))

    for classe in sorted(par_classe):
        gs = par_classe[classe]
        total = sum(t for t, _ in gs)
        cibles = {p: total * r for p, r in RATIOS.items()}
        affecte = {p: 0 for p in RATIOS}
        rng.shuffle(gs)
        for taille, membres in sorted(gs, key=lambda x: -x[0]):
            part = max(RATIOS, key=lambda p: (cibles[p] - affecte[p]) / RATIOS[p])
            for i in membres:
                pv[i]["partition"] = part
            affecte[part] += taille
        print("%-14s " % classe + "  ".join("%s=%d" % (p, affecte[p]) for p in RATIOS))

    # --- 3. Ecritures -----------------------------------------------------
    avec = {r["id_image"]: r for r in pv}
    for r in lignes:
        if r["id_image"] in avec:
            r["groupe_id"] = avec[r["id_image"]]["groupe_id"]
            r["partition"] = avec[r["id_image"]]["partition"]

    with open(os.path.join(out, "manifest_S3.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(lignes)

    for part, nom in [("train", "train_S3.csv"), ("val", "val_S3.csv"),
                      ("test_interne", "test_interne_S3.csv")]:
        with open(os.path.join(out, nom), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["id_image", "classe_harmonisee", "groupe_id"])
            for r in pv:
                if r["partition"] == part:
                    w.writerow([r["id_image"], r["classe_harmonisee"], r["groupe_id"]])

    with open(os.path.join(out, "groupes_S3.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["groupe_id", "taille", "classes", "code_feuille", "partition", "origine_lien"])
        for membres in ordonnes:
            if len(membres) < 2:
                continue
            codes = {code_feuille(pv[i]["id_image"]) for i in membres}
            codes.discard(None)
            origine = "identite_feuille" if len(codes) == 1 else "feuille+phash"
            w.writerow([pv[membres[0]]["groupe_id"], len(membres),
                        "|".join(sorted({pv[i]["classe_harmonisee"] for i in membres})),
                        "|".join(sorted(codes))[:120],
                        pv[membres[0]]["partition"], origine])

    # --- 4. Comparaison S2 / S3 ------------------------------------------
    with open(src, encoding="utf-8-sig", newline="") as f:
        s2 = [r for r in csv.DictReader(f)
              if r["corpus"] == "PlantVillage" and r["statut"] == "retenue"]
    c2 = collections.Counter((r["classe_harmonisee"], r["partition"]) for r in s2)
    c3 = collections.Counter((r["classe_harmonisee"], r["partition"]) for r in pv)
    with open(os.path.join(out, "effectifs_S3.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["classe", "partition", "effectif_S2", "effectif_S3", "ecart"])
        for cl in CLASSES:
            for p in ["train", "val", "test_interne"]:
                w.writerow([cl, p, c2[(cl, p)], c3[(cl, p)], c3[(cl, p)] - c2[(cl, p)]])
    print("\nSorties ecrites dans %s" % out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
