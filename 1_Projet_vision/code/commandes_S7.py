# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Commandes finales des analyses dont les arguments dependent des resultats.

Chaque analyse inscrit ici, une fois terminee, les arguments avec lesquels elle a ete lancee ;
scripts/rejeu_propre_S7.py les relit. Le rejeu refait donc la commande publiee, pas une commande
recopiee a la main.
"""
import json
import os
import sys

FICHIER = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "S7", "annexes", "commandes_S7.json")


HORS_REJEU = ("--completer",)            # un rejeu recalcule tout : il ne garde aucune ligne deja publiee


def lire():
    return json.load(open(FICHIER, encoding="utf-8")) if os.path.exists(FICHIER) else {}


def consigner(cle):
    c = lire()
    c[cle] = {"script": os.path.basename(sys.argv[0]), "arguments": [x for x in sys.argv[1:] if x not in HORS_REJEU]}
    with open(FICHIER, "w", encoding="utf-8", newline="\n") as f:
        json.dump(c, f, indent=1, sort_keys=True, ensure_ascii=False)
        f.write("\n")
