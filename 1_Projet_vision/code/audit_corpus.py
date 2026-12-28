# -*- coding: utf-8 -*-
"""
PFA 07 - Audit des corpus (action R1 du rapport d'expertise).
Produit manifest.csv et exclusions.csv pour les 5 classes tomate
de PlantVillage (variante couleur) et de PlantDoc (train + test).

Usage :
  python audit_corpus.py --plantvillage <dir> --plantdoc <dir> --out <dir>
      --pv-commit <sha> --pd-commit <sha> [--mapping <mapping.tsv>]

Binome : A. SAHIA, H. BAETOUTY - EMSI 5IAD - novembre 2026
"""
import argparse
import csv
import hashlib
import os
import sys

from PIL import Image
import imagehash

# Correspondance des classes (tableau 2 de la note de cadrage V1.0)
PV_CLASSES = {
    "Tomato___healthy": "saine",
    "Tomato___Early_blight": "alternariose",
    "Tomato___Late_blight": "mildiou",
    "Tomato___Septoria_leaf_spot": "septoriose",
    "Tomato___Leaf_Mold": "cladosporiose",
}
PD_CLASSES = {
    "Tomato leaf": "saine",
    "Tomato Early blight leaf": "alternariose",
    "Tomato leaf late blight": "mildiou",
    "Tomato Septoria leaf spot": "septoriose",
    "Tomato mold leaf": "cladosporiose",
}

COLS = ["id_image", "sha256", "phash", "corpus", "commit", "classe_origine",
        "classe_harmonisee", "largeur", "hauteur", "format", "groupe_id",
        "partition", "statut", "motif_exclusion"]


def sha256_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def audit_image(path):
    """Retourne (phash, largeur, hauteur, format) ou None si illisible."""
    try:
        with Image.open(path) as im:
            im.load()
            w, hgt, fmt = im.width, im.height, (im.format or "?")
            ph = str(imagehash.phash(im.convert("RGB")))
        return ph, w, hgt, fmt
    except Exception:
        return None


def walk_corpus(root, classes, corpus, commit, id_prefix, rename=None):
    rows = []
    for dossier, classe_fr in sorted(classes.items()):
        full = os.path.join(root, dossier)
        if not os.path.isdir(full):
            sys.exit(f"ERREUR : dossier introuvable : {full}")
        for name in sorted(os.listdir(full)):
            local = os.path.join(full, name)
            if not os.path.isfile(local):
                continue
            rel_local = f"{id_prefix}{dossier}/{name}"
            # id_image = chemin d'origine dans le depot (avant assainissement
            # des noms invalides sur Windows), fourni par mapping.tsv
            id_image = rename.get(rel_local, rel_local) if rename else rel_local
            row = {c: "" for c in COLS}
            row.update(id_image=id_image, corpus=corpus, commit=commit,
                       classe_origine=dossier, classe_harmonisee=classe_fr,
                       statut="retenue", motif_exclusion="")
            row["sha256"] = sha256_of(local)
            meta = audit_image(local)
            if meta is None:
                row["statut"], row["motif_exclusion"] = "exclue", "fichier_illisible"
            else:
                row["phash"], row["largeur"], row["hauteur"], row["format"] = meta
            rows.append(row)
    return rows


def mark_exact_duplicates(rows):
    """Doublons exacts (meme sha256) au sein d'un meme corpus :
    premiere occurrence (ordre alphabetique) conservee."""
    seen = {}
    for row in rows:
        if row["statut"] == "exclue":
            continue
        key = (row["corpus"], row["sha256"])
        if key in seen:
            row["statut"], row["motif_exclusion"] = "exclue", f"doublon_exact_de:{seen[key]}"
        else:
            seen[key] = row["id_image"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plantvillage", required=True)
    ap.add_argument("--plantdoc", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--pv-commit", required=True)
    ap.add_argument("--pd-commit", required=True)
    ap.add_argument("--mapping", default=None,
                    help="mapping.tsv : nom d'origine -> nom local assaini (PlantDoc)")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    # mapping nom local assaini -> nom d'origine dans le depot
    rename = {}
    if a.mapping:
        with open(a.mapping, encoding="utf-8") as f:
            for line in f:
                orig, san = line.rstrip("\n").split("\t")
                rename[san] = orig

    rows = walk_corpus(os.path.join(a.plantvillage, "raw", "color"),
                       PV_CLASSES, "PlantVillage", a.pv_commit, "raw/color/")
    # PlantDoc : les dossiers train/ et test/ contiennent chacun les 5 classes
    pd_classes = {f"{split}/{d}": fr
                  for split in ("train", "test")
                  for d, fr in PD_CLASSES.items()}
    rows += walk_corpus(a.plantdoc, pd_classes, "PlantDoc", a.pd_commit, "",
                        rename=rename)

    mark_exact_duplicates(rows)

    # Les images PlantDoc retenues restent "a_verifier" : la revue visuelle
    # (double relecture du binome, action R1) est une etape humaine.
    for row in rows:
        if row["corpus"] == "PlantDoc" and row["statut"] == "retenue":
            row["statut"] = "a_verifier"

    with open(os.path.join(a.out, "manifest.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLS)
        w.writeheader()
        w.writerows(rows)
    with open(os.path.join(a.out, "exclusions.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["id_image", "corpus", "classe_origine", "motif_exclusion"])
        w.writeheader()
        for row in rows:
            if row["statut"] == "exclue":
                w.writerow({k: row[k] for k in ("id_image", "corpus", "classe_origine", "motif_exclusion")})

    # Effectifs avant / apres
    stats = {}
    for row in rows:
        key = (row["corpus"], row["classe_harmonisee"])
        s = stats.setdefault(key, {"avant": 0, "exclues": 0})
        s["avant"] += 1
        if row["statut"] == "exclue":
            s["exclues"] += 1
    with open(os.path.join(a.out, "effectifs.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["corpus", "classe", "avant", "exclues", "apres"])
        for (corpus, classe), s in sorted(stats.items()):
            w.writerow([corpus, classe, s["avant"], s["exclues"], s["avant"] - s["exclues"]])
            print(f"{corpus:12s} {classe:14s} avant={s['avant']:5d} exclues={s['exclues']:3d} apres={s['avant']-s['exclues']:5d}")
    print(f"\nManifeste : {len(rows)} lignes -> {a.out}")


if __name__ == "__main__":
    main()
