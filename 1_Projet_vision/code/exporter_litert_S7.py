# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Export LiteRT et quantification (addendum 1.5, section 9).

Quatre variantes d'un meme point de controle :
  fp32  poids et calculs en float32
  fp16  poids en float16
  dr8   poids int8, activations calculees en float (plage dynamique)
  int8  poids et activations int8 ; entrees et sorties float32
Calibration int8 : 200 images de train_S3 (40 par classe, random.Random(2026) sur
les identifiants tries), pretraitement d'entrainement, sans augmentation.

Pour chaque variante, sorties sur toute la validation (tenseurs PIL) ecrites dans
resultats/S7/exports/<nom>_<variante>_val.npz et bilan dans
S7/annexes/exports_S7_<nom>.csv (taille, SHA-256, macro-F1, accord avec fp32,
ecart a Keras). Une variante par conteneur est possible : le bilan se complete.

Usage (conteneur pfa07:s5) :
  python scripts/exporter_litert_S7.py --nom E1_RB_aucune_g42 --exp E1 \
     --modele resultats/S7/E1_RB_aucune/modele_E1_graine42.keras --variantes fp32,fp16,dr8,int8
"""
import argparse
import csv
import hashlib
import json
import os
import random
import sys

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402

R = os.path.dirname(ICI)
CLE = {"E0": "cnn_maison", "E1": "mobilenet_v3_small", "E2": "mobilenet_v3_large",
       "E3": "efficientnet_b0", "E4": "mobilenet_v2"}
VARIANTES = ("fp32", "fp16", "dr8", "int8")


def ids_calibration():
    par = {}
    for ident, classe, _g in donnees.lire_partition(R, "train_S3.csv"):
        par.setdefault(classe, []).append(ident)
    rng, out = random.Random(2026), []
    for c in sorted(par):
        out += rng.sample(sorted(par[c]), 40)
    return out


def convertir(tf, modele, variante, entrees_calibration):
    def convertisseur():
        try:
            return tf.lite.TFLiteConverter.from_keras_model(modele)
        except Exception:
            d = "/tmp/sm_%d" % os.getpid()
            modele.export(d)
            return tf.lite.TFLiteConverter.from_saved_model(d)
    c = convertisseur()
    if variante != "fp32":
        c.optimizations = [tf.lite.Optimize.DEFAULT]
    if variante == "fp16":
        c.target_spec.supported_types = [tf.float16]
    if variante == "int8":
        def representatif():
            for x in entrees_calibration:
                yield [x[None].astype(np.float32)]
        c.representative_dataset = representatif
    return c.convert()


def interprete(tf, **modele):
    """-> interprete pret, noyaux utilises. modele : model_path=... ou model_content=...
    Si l'accelerateur XNNPACK refuse le fichier, on passe aux noyaux integres de LiteRT et
    on le dit. Meme repli sur le telephone (Classifieur.java)."""
    res = tf.lite.experimental.OpResolverType
    for noyaux, op in (("xnnpack", res.AUTO), ("integres", res.BUILTIN_WITHOUT_DEFAULT_DELEGATES)):
        try:
            it = tf.lite.Interpreter(num_threads=4, experimental_op_resolver_type=op, **modele)
            it.allocate_tensors()
            return it, noyaux
        except RuntimeError as err:
            print("   %s refuse : %s" % (noyaux, str(err).replace("\n", " ")[:160]), flush=True)
    raise SystemExit("aucun noyau LiteRT n'accepte ce fichier")


def executer(tf, octets, X):
    """-> sorties, types des tenseurs, noyaux utilises"""
    it, noyaux = interprete(tf, model_content=octets)
    e, s = it.get_input_details()[0], it.get_output_details()[0]
    assert e["dtype"] == np.float32 and s["dtype"] == np.float32
    P = np.zeros((len(X), 5), np.float32)
    for i in range(len(X)):
        it.set_tensor(e["index"], X[i:i + 1])
        it.invoke()
        P[i] = it.get_tensor(s["index"])[0]
    types = {}
    for t in it.get_tensor_details():
        types[t["dtype"].__name__] = types.get(t["dtype"].__name__, 0) + 1
    return P, types, noyaux


def macro_f1(y, p):
    m = np.bincount(y * 5 + p, minlength=25).reshape(5, 5).astype(float)
    tp, den = np.diag(m), m.sum(0) + m.sum(1)
    return float(np.mean(np.where(den > 0, 2 * tp / np.where(den > 0, den, 1), 0)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--nom", required=True)
    ap.add_argument("--exp", required=True, choices=list(CLE))
    ap.add_argument("--modele", required=True)
    ap.add_argument("--variantes", default="fp32")
    a = ap.parse_args()
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    from cache_images import charger_index
    tf.get_logger().setLevel("ERROR")
    S = os.path.join(R, "resultats", "S7", "exports")
    E = os.path.join(R, "exports", "S7")
    os.makedirs(S, exist_ok=True)
    os.makedirs(E, exist_ok=True)

    import keras
    modele = keras.models.load_model(os.path.join(R, a.modele))
    tab, index = charger_index(R)
    norm = lambda ids: donnees.normaliser(np.stack([tab[index[i]] for i in ids]).astype(np.float32),
                                          CLE[a.exp]).astype(np.float32)
    val = donnees.lire_partition(R, "val_S3.csv")
    y = np.array([donnees.CLASSES.index(c) for _i, c, _g in val])
    X = norm([i for i, _c, _g in val])
    Xc = norm(ids_calibration())
    pk = modele.predict(X, batch_size=64, verbose=0)
    for v in a.variantes.split(","):
        assert v in VARIANTES
        octets = convertir(tf, modele, v, Xc)
        nom = "%s_%s.tflite" % (a.nom, v)
        with open(os.path.join(E, nom), "wb") as f:
            f.write(octets)
        P, types, noyaux = executer(tf, octets, X)
        np.savez_compressed(os.path.join(S, "%s_%s_val.npz" % (a.nom, v)), p=P)
        ligne = {
            "modele": a.nom, "variante": v, "fichier": nom, "octets": len(octets),
            "sha256": hashlib.sha256(octets).hexdigest(),
            "macro_f1_val": "%.6f" % macro_f1(y, P.argmax(1)),
            "macro_f1_keras": "%.6f" % macro_f1(y, pk.argmax(1)),
            "ecart_max_keras": "%.3e" % np.abs(P - pk).max(),
            "noyaux_pc": noyaux,
            "types_tenseurs": " ".join("%s:%d" % kv for kv in sorted(types.items())),
            "source_sha256": hashlib.sha256(open(os.path.join(R, a.modele), "rb").read()).hexdigest()}
        with open(os.path.join(S, "%s_%s.json" % (a.nom, v)), "w", encoding="utf-8") as f:
            json.dump(ligne, f)
        print("  ".join("%s=%s" % kv for kv in ligne.items() if kv[0] != "source_sha256"), flush=True)
    assembler(a.nom)
    return 0


def assembler(nom):
    """Bilan des variantes deja exportees : chaque conteneur peut n'en traiter qu'une."""
    S = os.path.join(R, "resultats", "S7", "exports")
    lignes, ref = [], None
    for v in VARIANTES:
        ch = os.path.join(S, "%s_%s.json" % (nom, v))
        if not os.path.exists(ch):
            continue
        l = json.load(open(ch, encoding="utf-8"))
        P = np.load(os.path.join(S, "%s_%s_val.npz" % (nom, v)))["p"]
        if v == "fp32":
            ref = P
        l["accord_fp32"] = "" if ref is None else "%.6f" % (P.argmax(1) == ref.argmax(1)).mean()
        l["ecart_max_fp32"] = "" if ref is None else "%.3e" % np.abs(P - ref).max()
        lignes.append(l)
    if lignes:
        with open(os.path.join(R, "S7", "annexes", "exports_S7_%s.csv" % nom), "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, list(lignes[0]), lineterminator="\n")
            w.writeheader()
            w.writerows(lignes)


if __name__ == "__main__":
    sys.exit(main())
