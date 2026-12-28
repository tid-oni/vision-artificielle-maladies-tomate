# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Evaluation finale : predictions sur les jeux verrouilles
(protocole S3, section 5 ; addenda 1.5, section 11, et 1.6). UNE SEULE OUVERTURE.

Ce script ne calcule aucun score : il ecrit des probabilites. Les scores viennent
de analyse_finale_S7.py, qui ne lit que ces fichiers. Les deux sont scelles par
l'addendum 1.6 avant l'ouverture.

Jeux :
  interne       test_interne_S3 (1083 images)
  scene         TE-scene v1.0 (492 images, dont v1.2 et v1.3), orientation EXIF appliquee
  scene_brute   les memes images dont l'orientation EXIF n'est pas neutre, lues sans EXIF
  recadrage     TE-crop v1.0 (toutes les boites) : boite dans le repere du fichier, puis EXIF
  perturbe      test interne sous les 29 niveaux de protocole_mesures_S7.json

Verrou : refuse de lire un jeu de test tant que S7/annexes/sceau_decisions.txt et
sceau_protocole_v1.6.txt n'existent pas, si l'empreinte d'un modele a change, ou si
une image differe du manifeste S3 (SHA-256).

Sorties, dans resultats/S7/evaluation/ : <modele>.npz des que le modele a vu les quatre
jeux ; <modele>_perturbe.npz pour les configurations marquees "perturbe". Un fichier est
ecrit sous un nom provisoire puis renomme : une panne ne laisse jamais un fichier tronque
sous son nom definitif, et la relance reprend ce qui manque, a l'identique.

--repetition : meme code, memes tailles de jeux, sur des images de VALIDATION a la place
des tests (boites fictives, cinq photographies reenregistrees tournees avec l'orientation
EXIF 6), sorties dans resultats/S7/evaluation_repetition/. Sert a verifier le programme
avant le gel, sans ouvrir aucun jeu.

Usage (conteneur pfa07:s5) :
  python scripts/evaluation_finale_S7.py --part 1/4 [--repetition]
"""
import argparse
import csv
import datetime
import gc
import hashlib
import io
import json
import os
import sys

import numpy as np
from PIL import Image, ImageOps

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402
import perturbations_S7 as pert  # noqa: E402
from exporter_litert_S7 import interprete  # noqa: E402

R = os.path.dirname(ICI)
A = os.path.join(R, "S7", "annexes")
NORME = {"e0": "cnn_maison", "brut": "mobilenet_v3_small", "v2": "mobilenet_v2"}
BLOC = 256                  # multiple du lot de 64 : memes lots que l'appel d'un seul tenant
JEUX = ("interne", "scene", "scene_brute", "recadrage")
ANNULE = {2: Image.FLIP_LEFT_RIGHT, 3: Image.ROTATE_180, 4: Image.FLIP_TOP_BOTTOM, 5: Image.TRANSPOSE,
          6: Image.ROTATE_270, 7: Image.TRANSVERSE, 8: Image.ROTATE_90}
lire = lambda *p: list(csv.DictReader(open(os.path.join(R, *p), encoding="utf-8-sig")))
sha = lambda ch: hashlib.sha256(open(ch, "rb").read()).hexdigest()
heure = lambda: datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")


def memoire():
    """pic de memoire du conteneur, en Go (constat, sans effet sur le calcul)"""
    try:
        return "pic de memoire %.2f Go" % (int(open("/sys/fs/cgroup/memory.peak").read()) / 2 ** 30)
    except (OSError, ValueError):
        return "pic de memoire non lisible"


def ecrire(chemin, **d):
    with open(chemin + ".tmp", "wb") as f:
        np.savez_compressed(f, **d)
        f.flush()
        os.fsync(f.fileno())                    # le contenu est sur le disque avant que le nom definitif n'existe
    os.replace(chemin + ".tmp", chemin)


def complet(chemin, formes):
    """Un resultat n'est tenu pour fait que s'il se relit et a la forme attendue (le PC a deja eu un arret brutal)."""
    try:
        with np.load(chemin) as z:
            d = {k: z[k] for k in z.files}      # tous les tableaux sont relus, pas seulement ceux dont on verifie la forme
        return all(d[k].shape == f for k, f in formes.items())
    except Exception:                           # absent, vide ou tronque : on refait
        return False


def index_lu(chemin):
    try:
        with open(chemin, encoding="utf-8") as f:
            return bool(json.load(f)["interne"])
    except Exception:
        return False


def consigner(part, n):
    """Addendum 1.5, section 11.4 : l'ouverture va au journal d'acces (partie 1 ; les autres parties ont leur propre journal)."""
    ch = os.path.join(A, "journal_acces_jeux_verrouilles_S7.csv")
    reprise = "evaluation_finale_S7.py" in open(ch, encoding="utf-8").read()
    with open(ch, "a", newline="", encoding="utf-8") as f:
        csv.writer(f, lineterminator="\n").writerow([
            heure()[:16], "test_interne_S3 ; TE-scene v1.0 (dont v1.2 et v1.3) ; TE-crop", "evaluation_finale_S7.py, part %s" % part,
            "images decodees ; predictions des %d modeles geles" % n, "OUI",
            "reprise de l'evaluation unique apres une interruption" if reprise else "OUVERTURE UNIQUE, apres le sceau 1.6 (N8)"])


def verrou(repetition, part):
    if repetition:
        return
    for f in ("sceau_decisions.txt", "sceau_protocole_v1.6.txt"):
        if not os.path.exists(os.path.join(A, f)):
            raise SystemExit("REFUS : %s absent, les jeux de test restent verrouilles." % f)
    import subprocess
    r = subprocess.run([sys.executable, os.path.join(ICI, "sceller_addendum_S7.py"), "--version", "1.6", "--verifier"],
                       capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit("REFUS : le sceau 1.6 n'est pas conforme.\n" + r.stdout[-800:])
    if sha(os.path.join(R, "data", "PlantDoc-tomato", "mapping.tsv")) != sha(os.path.join(R, "S7", "kit_rejeu", "plantdoc_mapping.tsv")):
        raise SystemExit("REFUS : la table des noms de fichiers PlantDoc a change.")
    with open(os.path.join(R, "resultats", "S7", "evaluation", "journal_ouverture_%s.txt" % part.replace("/", "_sur_")),
              "a", encoding="utf-8") as f:
        f.write("%s ouverture par %s, part %s\n" % (heure(), os.path.basename(sys.argv[0]), part))


def listes(repetition):
    """interne, scenes v1.0, boites v1.0"""
    if not repetition:
        return (donnees.lire_partition(R, "test_interne_S3.csv"),
                [(r["id_image"], r["classe_harmonisee"]) for r in lire("livrable4_annexes", "te_scene_complet_v1.0.csv")],
                lire("livrable5_annexes", "te_crop_manifeste_v1.0_S5.csv"))
    val = donnees.lire_partition(R, "val_S3.csv")
    scenes = [val[k][:2] for k in np.random.default_rng(0).permutation(len(val))[:492]]
    boites = []
    for k, (i, c) in enumerate(scenes[3:]):
        for q in range(1 + k % 5):
            boites.append({"id_image": i, "classe_harmonisee": c, "xmin": 20 + 10 * q, "ymin": 30, "xmax": 200, "ymax": 220 - 10 * q})
    return val, scenes, boites[:1422]


def carre(im):
    return np.asarray(im.convert("RGB").resize((224, 224), Image.BILINEAR), dtype=np.uint8)


def charger(repetition):
    interne, scenes, boites = listes(repetition)
    empreintes = {r["id_image"]: r["sha256"] for r in lire("livrable3_annexes", "manifest_S3.csv")}
    tournees = {i for i, _c in scenes[:5]} if repetition else set()

    def octets(i):
        o = open(donnees.chemin_image(R, i), "rb").read()
        if hashlib.sha256(o).hexdigest() != empreintes[i]:
            raise SystemExit("REFUS : %s differe du manifeste S3" % i)
        return o

    def ouvrir(i):
        im = Image.open(io.BytesIO(octets(i)))
        if i in tournees:                       # repetition seulement : fichier tourne, orientation EXIF 6
            ex, t = Image.Exif(), io.BytesIO()
            ex[274] = 6
            im.convert("RGB").transpose(Image.ROTATE_90).save(t, "JPEG", quality=95, exif=ex)
            im = Image.open(io.BytesIO(t.getvalue()))
        return im

    X = {}
    for i, _c, _g in interne:
        octets(i)
    X["interne"] = np.stack([donnees.charger_image(donnees.chemin_image(R, i)).astype(np.uint8) for i, _c, _g in interne])
    s, brut, idx = [], [], []
    for k, (i, _c) in enumerate(scenes):
        with ouvrir(i) as im:
            s.append(carre(ImageOps.exif_transpose(im)))
            if im.getexif().get(274, 1) not in (0, 1):
                brut.append(carre(im))
                idx.append(k)
    X["scene"] = np.stack(s)
    X["scene_brute"] = np.stack(brut) if brut else np.zeros((0, 224, 224, 3), np.uint8)
    c, precedent = [], (None, None)
    for b in boites:
        if precedent[0] != b["id_image"]:
            im = ouvrir(b["id_image"])
            im.load()
            precedent = (b["id_image"], im)
        im = precedent[1]
        r = im.crop(tuple(int(b[k]) for k in ("xmin", "ymin", "xmax", "ymax"))).convert("RGB")
        t = ANNULE.get(im.getexif().get(274, 1))
        c.append(carre(r.transpose(t) if t is not None else r))
    X["recadrage"] = np.stack(c)
    ref = {"interne": [[i, k, g] for i, k, g in interne], "scene": [list(x) for x in scenes],
           "scene_brute": [list(scenes[k]) for k in idx],
           "recadrage": [[b["id_image"], b["classe_harmonisee"], int(b["xmin"]), int(b["ymin"]), int(b["xmax"]), int(b["ymax"])]
                         for b in boites]}
    return X, ref


def predicteur(tf, r):
    """uint8 [n, 224, 224, 3] -> probabilites [n, 5], par blocs de BLOC images."""
    chemin, cle = os.path.join(R, r["chemin"]), NORME[r["normalisation"]]
    if r["type"] == "tflite":
        it, noyaux = interprete(tf, model_path=chemin)
        print("%s : noyaux %s" % (r["modele"], noyaux), flush=True)
        e, s = it.get_input_details()[0]["index"], it.get_output_details()[0]["index"]

        def f(x):
            P = np.zeros((len(x), 5), np.float32)
            for i in range(len(x)):
                it.set_tensor(e, x[i:i + 1])
                it.invoke()
                P[i] = it.get_tensor(s)[0]
            return P
    else:
        m = tf.keras.models.load_model(chemin)
        f = lambda x: m.predict(x, batch_size=64, verbose=0)
    norme = lambda x: donnees.normaliser(x.astype(np.float32), cle).astype(np.float32)
    return lambda X: np.concatenate([np.zeros((0, 5), np.float32)] + [f(norme(X[d:d + BLOC])) for d in range(0, len(X), BLOC)])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--part", default="1/1")
    ap.add_argument("--repetition", action="store_true")
    a = ap.parse_args()
    S = os.path.join(R, "resultats", "S7", "evaluation_repetition" if a.repetition else "evaluation")
    os.makedirs(S, exist_ok=True)
    k, n = (int(v) for v in a.part.split("/"))
    liste = ("resultats", "S7", "evaluation_repetition") if a.repetition else ("S7", "annexes")
    geles = [r for i, r in enumerate(lire(*liste, "modeles_geles_S7.csv")) if i % n == k - 1]
    for r in geles:
        if sha(os.path.join(R, r["chemin"])) != r["sha256"]:
            raise SystemExit("REFUS : empreinte differente pour %s" % r["modele"])
    chemin = lambda r, suffixe="": os.path.join(S, r["modele"] + suffixe + ".npz")
    li, ls, lb = (len(x) for x in listes(a.repetition))
    propres = [r for r in geles if not complet(chemin(r), {"interne": (li, 5), "scene": (ls, 5), "recadrage": (lb, 5)})]
    degrades = [r for r in geles if r["perturbe"] == "1" and not complet(chemin(r, "_perturbe"), {"pred": (len(pert.CONDITIONS), li)})]
    if not propres and not degrades and (k != 1 or index_lu(os.path.join(S, "index.json"))):
        print("part %s : rien a faire" % a.part)
        return 0
    verrou(a.repetition, a.part)
    if k == 1 and not a.repetition:
        consigner(a.part, len(lire(*liste, "modeles_geles_S7.csv")))
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    import tensorflow as tf
    tf.get_logger().setLevel("ERROR")
    X, ref = charger(a.repetition)
    if k == 1:
        with open(os.path.join(S, "index.json.tmp"), "w", encoding="utf-8") as f:
            json.dump(ref, f, ensure_ascii=False)
            f.flush()
            os.fsync(f.fileno())
        os.replace(os.path.join(S, "index.json.tmp"), os.path.join(S, "index.json"))
    print("part %s : %d modeles a evaluer, %d sur le test degrade ; %s ; %s" % (
        a.part, len(propres), len(degrades), {j: len(v) for j, v in X.items()}, heure()), flush=True)
    for r in propres:
        f = predicteur(tf, r)
        ecrire(chemin(r), **{j: f(X[j]) for j in JEUX})
        del f
        tf.keras.backend.clear_session()
        gc.collect()
    print("part %s : jeux non perturbes termines ; %s" % (a.part, heure()), flush=True)
    if degrades:
        Xi = X["interne"]
        del X
        f = {r["modele"]: predicteur(tf, r) for r in degrades}
        pred = {m: np.zeros((len(pert.CONDITIONS), len(Xi)), np.uint8) for m in f}
        for c, (fam, niv) in enumerate(pert.CONDITIONS):
            for d in range(0, len(Xi), BLOC):
                Z = np.stack([pert.perturber(fam, niv, Xi[i].astype(np.float32), i) for i in range(d, min(d + BLOC, len(Xi)))])
                for m in f:
                    pred[m][c, d:d + BLOC] = f[m](Z).argmax(1)
            print("part %s : condition %d/%d ; %s" % (a.part, c + 1, len(pert.CONDITIONS), heure()), flush=True)
        noms = np.array([pert.nom_condition(x, v) for x, v in pert.CONDITIONS])
        for r in degrades:
            ecrire(chemin(r, "_perturbe"), pred=pred[r["modele"]], conditions=noms)
    print("part %s : TERMINE ; %s ; %s" % (a.part, memoire(), heure()), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
