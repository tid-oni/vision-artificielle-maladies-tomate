# -*- coding: utf-8 -*-
"""
PFA 07 - Deduplication perceptuelle, groupes et partitions (action R2).

Lit manifest.csv (produit par audit_corpus.py), puis :
 1. construit les groupes de vues proches dans PlantVillage :
    deux images de distance de Hamming pHash <= 8 sont reliees ;
    chaque composante connexe forme un groupe (groupe_id) ;
 2. liste les paires de distance 9 a 12 pour inspection manuelle
    (paires_a_verifier.csv) ;
 3. tire la partition 70/15/15 PAR GROUPES, stratifiee par classe,
    graine 2026, et l'ecrit dans le manifeste + train/val/test_interne.csv.

Usage :
  python dedup.py --manifest <manifest.csv> --out <dir> [--seuil 8] [--graine 2026]
"""
import argparse
import csv
import os
import random
from collections import defaultdict

import numpy as np

RATIOS = {"train": 0.70, "val": 0.15, "test_interne": 0.15}


def hamming_pairs(hashes, seuil_max):
    """Toutes les paires (i, j, distance) avec distance <= seuil_max.
    hashes : liste de chaines hexadecimales 64 bits."""
    arr = np.array([int(h, 16) for h in hashes], dtype=np.uint64)
    n = len(arr)
    pop = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint8)
    pairs = []
    chunk = 256
    for i0 in range(0, n, chunk):
        i1 = min(i0 + chunk, n)
        x = arr[i0:i1, None] ^ arr[None, :]            # (c, n) uint64
        d = pop[x.view(np.uint8).reshape(i1 - i0, n, 8)].sum(axis=2)  # distances
        ii, jj = np.nonzero(d <= seuil_max)
        for a, b in zip(ii, jj):
            gi, gj = i0 + int(a), int(b)
            if gi < gj:
                pairs.append((gi, gj, int(d[a, b])))
    return pairs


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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--seuil", type=int, default=8)
    ap.add_argument("--graine", type=int, default=2026)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    with open(a.manifest, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    cols = list(rows[0].keys())

    # --- 1. Groupes sur PlantVillage (images retenues uniquement) ---
    pv = [r for r in rows if r["corpus"] == "PlantVillage" and r["statut"] == "retenue"]
    pairs = hamming_pairs([r["phash"] for r in pv], 12)

    uf = UnionFind(len(pv))
    n_proches = 0
    with open(os.path.join(a.out, "paires_a_verifier.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["image_1", "image_2", "distance_hamming"])
        for i, j, d in pairs:
            if d <= a.seuil:
                uf.union(i, j)
                n_proches += 1
            else:  # distance 9..12 : a inspecter manuellement
                w.writerow([pv[i]["id_image"], pv[j]["id_image"], d])

    groupes = defaultdict(list)
    for idx, r in enumerate(pv):
        groupes[uf.find(idx)].append(idx)
    for gnum, (racine, membres) in enumerate(sorted(groupes.items())):
        for idx in membres:
            pv[idx]["groupe_id"] = f"G{gnum:05d}"

    multi = sum(1 for m in groupes.values() if len(m) > 1)
    print(f"PlantVillage retenues : {len(pv)}")
    print(f"Paires proches (distance <= {a.seuil}) : {n_proches}")
    print(f"Groupes : {len(groupes)} (dont {multi} de taille > 1, "
          f"plus grand : {max(len(m) for m in groupes.values())})")

    # --- 2. Partition 70/15/15 par groupes, stratifiee par classe ---
    # Chaque groupe est affecte a la classe majoritaire de ses images, puis,
    # classe par classe, les groupes (melanges avec la graine) remplissent
    # les quotas train/val/test par deficit maximal.
    rng = random.Random(a.graine)
    par_classe = defaultdict(list)   # classe -> [(groupe, taille, indices)]
    for racine, membres in groupes.items():
        classes = defaultdict(int)
        for idx in membres:
            classes[pv[idx]["classe_harmonisee"]] += 1
        maj = max(classes, key=lambda c: classes[c])
        par_classe[maj].append((len(membres), membres))

    for classe, gs in sorted(par_classe.items()):
        total = sum(t for t, _ in gs)
        cibles = {p: total * r for p, r in RATIOS.items()}
        affecte = {p: 0 for p in RATIOS}
        rng.shuffle(gs)
        # les gros groupes d'abord : meilleur respect des quotas
        for taille, membres in sorted(gs, key=lambda x: -x[0]):
            part = max(RATIOS, key=lambda p: (cibles[p] - affecte[p]) / RATIOS[p])
            for idx in membres:
                pv[idx]["partition"] = part
            affecte[part] += taille
        print(f"{classe:14s} " + "  ".join(f"{p}={affecte[p]}" for p in RATIOS))

    # --- 3. PlantDoc : exclusion des quasi-doublons inter-corpus,
    #        puis partition TE-scene pour les images restantes ---
    # Une image PlantDoc perceptuellement proche d'une image PlantVillage
    # provient probablement du meme cliche : la conserver contaminerait
    # le test externe. Elle est exclue avec motif trace.
    pdoc = [r for r in rows if r["corpus"] == "PlantDoc" and r["statut"] != "exclue"]
    h_pv = np.array([int(r["phash"], 16) for r in pv], dtype=np.uint64)
    h_pd = np.array([int(r["phash"], 16) for r in pdoc], dtype=np.uint64)
    pop = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint8)
    n_inter = 0
    for i0 in range(0, len(h_pd), 128):
        x = h_pd[i0:i0 + 128, None] ^ h_pv[None, :]
        d = pop[x.view(np.uint8).reshape(x.shape[0], len(h_pv), 8)].sum(axis=2)
        for i in np.nonzero((d <= a.seuil).any(axis=1))[0]:
            r = pdoc[i0 + int(i)]
            j = int(d[i].argmin())
            r["statut"] = "exclue"
            r["motif_exclusion"] = f"quasi_doublon_inter_corpus:{pv[j]['id_image']} (d={int(d[i, j])})"
            n_inter += 1
    print(f"PlantDoc : {n_inter} image(s) exclue(s) comme quasi-doublon inter-corpus")
    for r in rows:
        if r["corpus"] == "PlantDoc" and r["statut"] != "exclue":
            r["partition"] = "TE-scene"

    # --- 4. Ecritures ---
    with open(a.manifest, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(rows)
    # exclusions.csv regenere pour refleter les exclusions inter-corpus
    with open(os.path.join(a.out, "exclusions.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id_image", "corpus", "classe_origine", "motif_exclusion"])
        for r in rows:
            if r["statut"] == "exclue":
                w.writerow([r["id_image"], r["corpus"], r["classe_origine"], r["motif_exclusion"]])
    for part in RATIOS:
        nom = os.path.join(a.out, f"{part if part != 'test_interne' else 'test_interne'}.csv")
        with open(nom, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["id_image", "classe_harmonisee", "groupe_id"])
            for r in pv:
                if r["partition"] == part:
                    w.writerow([r["id_image"], r["classe_harmonisee"], r["groupe_id"]])
    with open(os.path.join(a.out, "config_partition.txt"), "w", encoding="utf-8") as f:
        f.write(f"graine={a.graine}\nseuil_hamming={a.seuil}\nratios={RATIOS}\n"
                f"methode=groupes (composantes connexes pHash) ; affectation gloutonne "
                f"stratifiee par classe, gros groupes d'abord\n")
    print(f"\nPartitions ecrites dans {a.out} ; manifeste mis a jour.")


if __name__ == "__main__":
    main()
