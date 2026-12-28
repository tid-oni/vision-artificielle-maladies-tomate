# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Lots de mesure Android et references PC (addendum 1.5, section 10).

Ecrit dans outils/android/lots_S7/<lot>/ :
  lot.csv          rang, fichier, identifiant, classe
  *.jpg            fichiers d'origine, octet pour octet (lot60, val1083)
  pil_uint8.bin    tenseurs PIL 224 x 224 x 3 (exif_transpose, RGB, bilineaire)
et dans S7/annexes/reference_android_<lot>.csv, pour chaque image : dimensions,
orientation, SHA-256 des octets RGB decodes par PIL et du tenseur 224.

Lots :
  lot60      les 60 images de S6 (lot_parite_60_S6.csv)
  val1083    toute la validation
  mosaiques  24 photographies synthetiques 4000 x 3000 (mosaiques d'images de
             validation, JPEG qualite 95, 4:2:0), orientations EXIF 1, 3, 6, 8
Aucune image de test dans ces trois lots.

  te_scene   (--te-scene) les 473 images de TE-scene v1.3, pour verifier APRES l'evaluation unique que
             le telephone rend les memes reponses que le PC sur des photographies reelles. Refuse tant que
             le resultat du fichier deploye n'est pas ecrit : ce lot ne peut donc rien influencer.

Usage (conteneur pfa07:s5, Pillow 12.2.0) : python scripts/preparer_lots_android_S7.py [--te-scene]
"""
import csv
import datetime
import hashlib
import io
import os
import sys

import numpy as np
import PIL
from PIL import Image, ImageOps, features

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402

R = os.path.dirname(ICI)
L = os.path.join(R, "outils", "android", "lots_S7")
sha = lambda b: hashlib.sha256(b).hexdigest()


def ecrire(lot, elements):
    """elements : liste de (nom de fichier, octets, identifiant, classe)"""
    d = os.path.join(L, lot)
    os.makedirs(d, exist_ok=True)
    tenseurs, lignes, listes = [], [], []
    for i, (nom, octets, ident, classe) in enumerate(elements):
        open(os.path.join(d, nom), "wb").write(octets)
        with Image.open(io.BytesIO(octets)) as im:
            o = im.getexif().get(274, 1)
            brut = np.asarray(im.convert("RGB"), dtype=np.uint8)
            t = np.asarray(ImageOps.exif_transpose(im).convert("RGB")
                           .resize((224, 224), Image.BILINEAR), dtype=np.uint8)
        tenseurs.append(t)
        listes.append([i, nom, ident.replace(",", ";"), classe])
        lignes.append([i, ident, classe, nom, brut.shape[1], brut.shape[0], o, len(octets),
                       sha(octets), sha(brut.tobytes()), sha(t.tobytes())])
    np.stack(tenseurs).tofile(os.path.join(d, "pil_uint8.bin"))
    with open(os.path.join(d, "lot.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["rang", "fichier", "id_image", "classe"])
        w.writerows(listes)
    with open(os.path.join(R, "S7", "annexes", "reference_android_%s.csv" % lot), "w", newline="",
              encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["rang", "id_image", "classe", "fichier", "largeur", "hauteur", "orientation",
                    "octets", "sha256_fichier", "sha256_decode_pil", "sha256_tenseur_pil"])
        w.writerows(lignes)
    print("%-10s %5d images, %8.1f Mo" % (lot, len(lignes), sum(l[7] for l in lignes) / 1e6), flush=True)
    return np.stack(tenseurs)


def mosaique(photos, k):
    m, n = Image.new("RGB", (4000, 3000)), k * 192
    for y in range(0, 3000, 256):
        for x in range(0, 4000, 256):
            m.paste(photos[n % len(photos)], (x, y))
            n += 1
    o = (1, 3, 6, 8)[k % 4]
    inverse = {1: None, 3: Image.ROTATE_180, 6: Image.ROTATE_90, 8: Image.ROTATE_270}[o]
    brut = m if inverse is None else m.transpose(inverse)      # pixels tels que stockes par le capteur
    exif = Image.Exif()
    exif[274] = o
    t = io.BytesIO()
    brut.save(t, format="JPEG", quality=95, subsampling=2, exif=exif)
    return t.getvalue()


def te_scene(lire):
    for f in (os.path.join("S7", "annexes", "sceau_protocole_v1.6.txt"), os.path.join("resultats", "S7", "evaluation", "deploye.npz"),
              os.path.join("S7", "annexes", "evaluation_finale_S7.txt")):
        if not os.path.exists(os.path.join(R, f)):
            raise SystemExit("REFUS : %s absent, l'evaluation unique n'est pas terminee." % f)
    l = list(csv.DictReader(open(os.path.join(R, "S6", "annexes", "te_scene_v1.3.csv"), encoding="utf-8-sig")))
    assert len(l) == 473
    with open(os.path.join(R, "S7", "annexes", "journal_acces_jeux_verrouilles_S7.csv"), "a", newline="", encoding="utf-8") as f:
        csv.writer(f, lineterminator="\n").writerow([
            datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M"), "TE-scene v1.3", "preparer_lots_android_S7.py --te-scene",
            "473 images copiees pour le telephone, et leur tenseur 224 calcule par Pillow", "non a cette etape ; le fichier deploye les lira sur le telephone",
            "controle de parite PC / telephone apres l'evaluation unique (addendum 1.6, section 5.12)"])
    ecrire("te_scene", [("%04d%s" % (i, os.path.splitext(donnees.chemin_image(R, r["id_image"]))[1].lower()), lire(r["id_image"]),
                         r["id_image"], r["classe_harmonisee"]) for i, r in enumerate(l)])
    return 0


def main():
    print("Pillow %s, libjpeg-turbo %s, numpy %s" % (PIL.__version__, features.version("libjpeg_turbo"),
                                                     np.__version__))
    lire = lambda i: open(donnees.chemin_image(R, i), "rb").read()
    if "--te-scene" in sys.argv:
        return te_scene(lire)
    l60 = list(csv.DictReader(open(os.path.join(R, "S6", "annexes", "lot_parite_60_S6.csv"),
                                   encoding="utf-8-sig")))
    ecrire("lot60", [("%04d.jpg" % i, lire(r["id_image"]), r["id_image"], r["classe"])
                     for i, r in enumerate(l60)])
    val = donnees.lire_partition(R, "val_S3.csv")
    T = ecrire("val1083", [("%04d.jpg" % i, lire(v[0]), v[0], v[1]) for i, v in enumerate(val)])
    from cache_images import charger_index
    tab, index = charger_index(R)
    egal = sum(np.array_equal(T[i], np.asarray(tab[index[v[0]]], np.uint8)) for i, v in enumerate(val))
    print("tenseurs identiques au cache d'entrainement : %d / %d" % (egal, len(val)))
    ordre = np.random.default_rng(2026).permutation(len(val))
    photos = [Image.open(donnees.chemin_image(R, val[i][0])).convert("RGB") for i in ordre]
    ecrire("mosaiques", [("%04d.jpg" % k, mosaique(photos, k), "mosaique_%02d" % k, "synthetique")
                         for k in range(24)])
    return 0


if __name__ == "__main__":
    sys.exit(main())
