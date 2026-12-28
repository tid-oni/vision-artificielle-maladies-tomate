# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Modeles mesures sur le telephone et sorties de reference sur PC.

--liste    (Python Windows) ecrit S7/annexes/modeles_android_S7.csv : E0 F4 graine 42,
           E1 et E2 du regime retenu, variantes quantifiees du modele principal. T et tau
           de chaque reseau suivent les regles de l'addendum 1.5 (calibration_S7.py) ; les
           variantes d'un meme reseau partagent T et tau de son fichier fp32.
           --avant-apres ajoute les cinq fichiers mesures au jalon S6, inchanges, pour le seul lot
           de 60 images : la seule difference avec S6 est alors le pretraitement du telephone.
--sorties  (conteneur pfa07:s5) sorties LiteRT du PC sur les tenseurs PIL de chaque lot :
           resultats/S7/exports/reference_android_<lot>.npz

Usage : python scripts/reference_pc_android_S7.py --liste --principal E1_RB_aucune_g42 --autres E0_F4_g42,E2_RB_aucune_g42
        python scripts/reference_pc_android_S7.py --sorties [--lots te_scene]
"""
import argparse
import csv
import os
import sys

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
R = os.path.dirname(ICI)
LISTE = os.path.join(R, "S7", "annexes", "modeles_android_S7.csv")
LOTS = os.path.join(R, "outils", "android", "lots_S7")
SORTIES = os.path.join(R, "resultats", "S7", "exports")
NORME = {"E0": "e0", "E1": "brut", "E2": "brut", "E3": "brut", "E4": "v2"}


S6 = {"E0": 2026, "E1": 42, "E2": 42, "E3": 42, "E4": 42}      # graine des fichiers mesures en S6 (exports/, inchanges)
SEUIL_S6 = 0.822916                                            # seuil du jalon S6, sans calibration (analyse S6, E1 graine 42)


def liste(principal, autres, avant_apres=False):
    import calibration_S7 as cal
    lignes = []
    for nom, variantes in [(principal, ("fp32", "fp16", "dr8", "int8"))] + [(x, ("fp32",)) for x in autres if x]:
        P = cal.lire_npz(nom, "fp32")
        T = cal.ajuster_T(P, cal.Y)
        C, _a, _t, _T = cal.hors_pli(P, cal.Y, cal.plis(), True)
        T = T if cal.nll(C, cal.Y) < cal.nll(P, cal.Y) else 1.0
        tau, regle = cal.regle_tau(cal.calibrer(P, T), cal.Y)
        print("%-22s T %.6f  tau %.6f  (%s)" % (nom, T, tau, regle))
        for v in variantes:
            lignes.append(["%s_%s" % (nom, v), "%s_%s.tflite" % (nom, v), NORME[nom[:2]], "%.9f" % T, "%.9f" % tau])
    if avant_apres:
        for e, g in S6.items():
            lignes.append(["S6_%s_g%d" % (e, g), "modele_%s_graine%d_fp32.tflite" % (e, g), NORME[e], "%.9f" % 1, "%.9f" % SEUIL_S6])
    with open(LISTE, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["nom", "fichier", "normalisation", "temperature", "seuil"])
        w.writerows(lignes)


def sorties(lots=None):
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    import donnees
    from exporter_litert_S7 import interprete
    cle = {"e0": "cnn_maison", "brut": "mobilenet_v3_small", "v2": "mobilenet_v2"}
    modeles = list(csv.DictReader(open(LISTE, encoding="utf-8")))
    for lot in lots or sorted(os.listdir(LOTS)):
        t = np.memmap(os.path.join(LOTS, lot, "pil_uint8.bin"), np.uint8, "r").reshape(-1, 224, 224, 3)
        res = {}
        for m in modeles:
            if m["nom"].startswith("S6_") and lot != "lot60":
                continue
            fichier = [f for f in (os.path.join(R, "exports", "S7", m["fichier"]), os.path.join(R, "exports", m["fichier"])) if os.path.exists(f)][0]
            it, _noyaux = interprete(tf, model_path=fichier)
            e, s = it.get_input_details()[0]["index"], it.get_output_details()[0]["index"]
            P = np.zeros((len(t), 5), np.float32)
            for i in range(len(t)):                        # image par image : le lot de 1 083 images ne tient pas en flottants
                it.set_tensor(e, donnees.normaliser(np.asarray(t[i:i + 1], np.float32), cle[m["normalisation"]]).astype(np.float32))
                it.invoke()
                P[i] = it.get_tensor(s)[0]
            res[m["nom"]] = P
        np.savez_compressed(os.path.join(SORTIES, "reference_android_%s.npz" % lot), **res)
        print("%s : %d images, %d modeles" % (lot, len(t), len(res)), flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--liste", action="store_true")
    ap.add_argument("--sorties", action="store_true")
    ap.add_argument("--lots", help="lots a calculer, separes par des virgules ; tous par defaut")
    ap.add_argument("--principal")
    ap.add_argument("--autres", default="")
    ap.add_argument("--avant-apres", action="store_true", help="ajoute les cinq fichiers mesures en S6 (lot60 seulement)")
    a = ap.parse_args()
    if a.liste:
        liste(a.principal, a.autres.split(","), a.avant_apres)
    if a.sorties:
        sorties(a.lots.split(",") if a.lots else None)
