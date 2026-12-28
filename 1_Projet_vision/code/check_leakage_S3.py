# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S3 - Controle de fuite renforce.

Le controle du jalon S2 verifiait trois proprietes et concluait "CONFORME".
L'audit S3 a montre que ce verdict etait un faux negatif : il contrelait les
groupes pHash, pas l'identite physique des feuilles. 144 feuilles (421 images)
avaient leurs cliches repartis entre train, val et test_interne.

Ce controle ajoute donc le test manquant (n.3) et un indicateur de risque
residuel (n.6) qui ne bloque pas mais doit etre rapporte.

  1. Aucun sha256 present dans deux partitions           (bloquant)
  2. Chaque groupe est contenu dans une seule partition  (bloquant)
  3. Chaque code de feuille est dans une seule partition (bloquant)  <-- NOUVEAU
  4. Aucun doublon exact entre PlantDoc et PlantVillage  (bloquant)
  5. Aucun quasi-doublon inter-corpus (distance <= 8)    (bloquant)
  6. Paires pHash proches a cheval sur deux partitions   (indicateur)

Code retour 0 si les tests bloquants passent, 1 sinon.

Usage :
  python scripts/check_leakage_S3.py [--manifest <fichier>]
"""
import argparse
import collections
import csv
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from groupes_identite import code_feuille  # noqa: E402

CLASSES = ["alternariose", "cladosporiose", "mildiou", "saine", "septoriose"]
PARTITIONS = ["train", "val", "test_interne", "TE-scene"]


def distances_inter(h_a, h_b, seuil):
    """Paires (i, j) entre deux ensembles d'empreintes, de distance <= seuil."""
    a = np.array([int(h, 16) for h in h_a], dtype=np.uint64)
    b = np.array([int(h, 16) for h in h_b], dtype=np.uint64)
    pop = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint8)
    res = []
    for i0 in range(0, len(a), 128):
        i1 = min(i0 + 128, len(a))
        x = a[i0:i1, None] ^ b[None, :]
        d = pop[x.view(np.uint8).reshape(i1 - i0, len(b), 8)].sum(axis=2)
        ii, jj = np.nonzero(d <= seuil)
        for i, j in zip(ii, jj):
            res.append((i0 + int(i), int(j), int(d[i, j])))
    return res


def main():
    ici = os.path.dirname(os.path.abspath(__file__))
    racine = os.path.dirname(ici)
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest",
                    default=os.path.join(racine, "livrable3_annexes", "manifest_S3.csv"))
    ap.add_argument("--out",
                    default=os.path.join(racine, "livrable3_annexes", "rapport_controle_S3.txt"))
    # Asymetrie assumee des deux seuils :
    #  - regroupement INTERNE (groupes_identite.py) : seuil 8. Un faux positif
    #    sur-regroupe et sterilise des partitions entieres (cf. composante 521).
    #  - exclusion INTER-CORPUS (ici) : seuil 10. Un faux positif coute une image
    #    du test externe ; un faux negatif contamine ce test. Le cout est
    #    dissymetrique, le seuil permissif est donc le choix prudent.
    ap.add_argument("--seuil", type=int, default=10,
                    help="seuil pHash du controle inter-corpus (defaut 10)")
    ap.add_argument("--seuil-alerte", type=int, default=12)
    a = ap.parse_args()

    with open(a.manifest, encoding="utf-8-sig", newline="") as f:
        lignes = [r for r in csv.DictReader(f)]
    ret = [r for r in lignes if r["statut"] == "retenue"]
    pv = [r for r in ret if r["corpus"] == "PlantVillage"]
    pd_ = [r for r in ret if r["corpus"] == "PlantDoc"]

    sortie = []
    aj = sortie.append
    ok_global = True

    def verdict(numero, libelle, fautes, bloquant=True):
        nonlocal ok_global
        if fautes:
            if bloquant:
                ok_global = False
            aj("%-6s %d. %s : %d cas" % ("ECHEC" if bloquant else "ALERTE",
                                         numero, libelle, len(fautes)))
        else:
            aj("%-6s %d. %s" % ("OK", numero, libelle))

    aj("PFA 07 - Jalon S3 - Rapport de controle de fuite renforce")
    aj("Manifeste : %s" % a.manifest)
    aj("")

    # 1. sha256
    par_sha = collections.defaultdict(set)
    for r in ret:
        par_sha[r["sha256"]].add(r["partition"])
    verdict(1, "Aucun sha256 present dans deux partitions",
            [k for k, v in par_sha.items() if len(v) > 1])

    # 2. groupes
    par_groupe = collections.defaultdict(set)
    for r in pv:
        par_groupe[r["groupe_id"]].add(r["partition"])
    verdict(2, "Chaque groupe est contenu dans une seule partition",
            [k for k, v in par_groupe.items() if len(v) > 1])

    # 3. identite de feuille  (test absent du controle S2)
    par_feuille = collections.defaultdict(set)
    compte = collections.Counter()
    for r in pv:
        c = code_feuille(r["id_image"])
        if c:
            par_feuille[c].add(r["partition"])
            compte[c] += 1
    eclatees = [k for k, v in par_feuille.items() if len(v) > 1]
    verdict(3, "Chaque code de feuille est dans une seule partition", eclatees)
    if eclatees:
        aj("          feuilles concernees : %d images"
           % sum(compte[k] for k in eclatees))

    # 4 et 5. inter-corpus
    sha_pv = {r["sha256"] for r in pv}
    verdict(4, "Aucun doublon exact entre PlantDoc et PlantVillage",
            [r for r in pd_ if r["sha256"] in sha_pv])
    proches = distances_inter([r["phash"] for r in pd_], [r["phash"] for r in pv], a.seuil)
    verdict(5, "Aucun quasi-doublon inter-corpus (distance <= %d)" % a.seuil, proches)

    # 6. indicateur de risque residuel : paires proches a cheval
    arr = np.array([int(r["phash"], 16) for r in pv], dtype=np.uint64)
    parts = np.array([r["partition"] for r in pv])
    pop = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint8)
    a_cheval = []
    for i0 in range(0, len(arr), 256):
        i1 = min(i0 + 256, len(arr))
        x = arr[i0:i1, None] ^ arr[None, :]
        d = pop[x.view(np.uint8).reshape(i1 - i0, len(arr), 8)].sum(axis=2)
        ii, jj = np.nonzero(d <= a.seuil_alerte)
        m = (ii + i0) < jj
        for i, j in zip(ii[m] + i0, jj[m]):
            if parts[i] != parts[j]:
                a_cheval.append((int(i), int(j), int(d[i - i0, j])))
    verdict(6, "Paires pHash <= %d a cheval sur deux partitions" % a.seuil_alerte,
            a_cheval, bloquant=False)
    aj("          Indicateur non bloquant : a ce seuil la precision du pHash")
    aj("          est de 2,3 % (cf. audit_identite_feuille.py). Ces paires sont")
    aj("          tres majoritairement des feuilles differentes ; elles sont")
    aj("          listees pour audit par echantillonnage (R4).")

    aj("")
    aj("Effectifs par classe et partition :")
    aj("%-16s %12s %12s %12s %12s" % ("classe", *PARTITIONS))
    c = collections.Counter((r["classe_harmonisee"], r["partition"]) for r in ret)
    for cl in CLASSES:
        aj("%-16s %12d %12d %12d %12d" % (cl, *[c[(cl, p)] for p in PARTITIONS]))
    aj("%-16s %12d %12d %12d %12d"
       % ("TOTAL", *[sum(c[(cl, p)] for cl in CLASSES) for p in PARTITIONS]))
    aj("")
    aj("Groupes : %d ; plus grand groupe : %d images"
       % (len(par_groupe), max(collections.Counter(r["groupe_id"] for r in pv).values())))
    aj("Codes de feuille : %d ; feuilles multi-vues : %d"
       % (len(par_feuille), sum(1 for k in compte if compte[k] > 1)))
    aj("")
    aj("Verdict : %s" % ("CONFORME" if ok_global else "NON CONFORME"))

    texte = "\n".join(sortie)
    with open(a.out, "w", encoding="utf-8") as f:
        f.write(texte + "\n")
    print(texte)

    if a_cheval:
        chemin = os.path.join(os.path.dirname(a.out), "paires_a_cheval_S3.csv")
        with open(chemin, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["image_1", "partition_1", "image_2", "partition_2",
                        "distance_hamming", "meme_code_feuille"])
            for i, j, d in a_cheval:
                w.writerow([pv[i]["id_image"], pv[i]["partition"],
                            pv[j]["id_image"], pv[j]["partition"], d,
                            code_feuille(pv[i]["id_image"]) == code_feuille(pv[j]["id_image"])])
        print("\nPaires a cheval listees dans %s" % chemin)
    return 0 if ok_global else 1


if __name__ == "__main__":
    sys.exit(main())
