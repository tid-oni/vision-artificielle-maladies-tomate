# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Cout des cinq reseaux : parametres, multiplications-additions,
taille du fichier FP32 et latence mesuree au jalon S6 (rapport final, section 1.4).
Aucun entrainement, aucune prediction.
  mult.-add. = somme sur les couches Conv2D, DepthwiseConv2D et Dense, image 224 x 224.
Usage (conteneur pfa07:s5) : python scripts/cout_architectures_S7.py
Sortie : S7/annexes/cout_architectures_S7.csv
"""
import csv
import json
import os

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import tensorflow as tf  # noqa: E402

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = tf.keras.layers
MODELES = {"E0": "resultats/E0_S3_original/modele_E0_graine2026.keras"}
MODELES.update({e: "resultats/E1E4/modele_%s_graine42.keras" % e for e in ("E1", "E2", "E3", "E4")})


def madds(m):
    n = 0
    for l in m.layers:
        if isinstance(l, tf.keras.Model):
            n += madds(l)
        elif isinstance(l, K.DepthwiseConv2D):
            _b, h, w, c = l.output.shape
            n += h * w * c * l.kernel_size[0] * l.kernel_size[1]
        elif isinstance(l, K.Conv2D):
            _b, h, w, c = l.output.shape
            n += h * w * c * l.kernel_size[0] * l.kernel_size[1] * l.input.shape[-1] // l.groups
        elif isinstance(l, K.Dense):
            n += l.input.shape[-1] * l.units
    return n


p = json.load(open(os.path.join(R, "S6", "annexes", "resume_parite_S6_v1.1.json"), encoding="utf-8"))["latence"]
lignes = []
for e, ch in MODELES.items():
    m = tf.keras.models.load_model(os.path.join(R, ch))
    dos = [l for l in m.layers if isinstance(l, tf.keras.Model)]
    f = os.path.join(R, "exports", "modele_%s_fp32.tflite" % os.path.basename(ch)[7:-6])
    lat = next(v for k, v in p.items() if k.startswith(e))
    lignes.append([e, dos[0].count_params() if dos else m.count_params(), m.count_params(), madds(m), os.path.getsize(f),
                   lat["inference_ms"]["mediane"], lat["total_ms"]["mediane"], lat["total_ms"]["p95"]])
    print(lignes[-1], flush=True)
with open(os.path.join(R, "S7", "annexes", "cout_architectures_S7.csv"), "w", newline="", encoding="utf-8") as g:
    w = csv.writer(g, lineterminator="\n")
    w.writerow(["exp", "parametres_dos", "parametres_total", "madds", "octets_fp32", "inference_mediane_ms", "total_mediane_ms", "total_p95_ms"])
    w.writerows(lignes)
