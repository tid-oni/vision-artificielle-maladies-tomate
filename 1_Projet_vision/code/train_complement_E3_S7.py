# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Complement descriptif : EfficientNet-B0 en phase 2 (S7/annexes/COMPLEMENT_E3_S7.md).

Appelle train_reglage_fin_S7.py, scelle et non modifie, apres avoir ajoute la premiere couche degelee
d'E3 en regime RB : debut de l'avant-dernier bloc, comme pour E1 (expanded_conv_9) et E2
(expanded_conv_13). Memes arguments, memes sorties : resultats/S7/E3_<regime>_<bras>/.

Usage : python scripts/train_complement_E3_S7.py --regime RC --bras aucune --graine 42 --source <dossier phase 1>
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import train_reglage_fin_S7 as reglage  # noqa: E402

reglage.COUPE_RB["E3"] = "block6d_"

if __name__ == "__main__":
    if "--experience" not in sys.argv:
        sys.argv[1:1] = ["--experience", "E3"]
    sys.exit(reglage.main())
