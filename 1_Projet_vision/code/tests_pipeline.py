# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S3 - R7 : tests automatiques du pipeline de donnees.

Repond a la recommandation R7 du rapport d'expertise S2 :
  "Tester les correspondances fichier-classe-groupe, l'ordre RGB, la taille
   224x224 et les normalisations propres a chaque architecture. Conserver les
   transformations aleatoires uniquement en entrainement et verifier
   visuellement que les symptomes restent lisibles.
   Preuve : tests automatiques et planches avant/apres."

Les tests portent sur donnees.py, le module effectivement utilise a
l'entrainement, et non sur une reimplementation. Ils ne dependent pas du cadre
d'apprentissage et peuvent donc etre executes des maintenant.

Usage (depuis le dossier 'pfa 2026') :
  python scripts/tests_pipeline.py

Sorties (livrable3_annexes/) :
  tests_pipeline.txt          journal des tests
  planche_augmentation.png    planche avant/apres sur une image par classe
Code retour 0 si tous les tests passent, 1 sinon.
"""
import argparse
import collections
import csv
import os
import random
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import donnees  # noqa: E402

RESULTATS = []


def test(nom):
    """Decorateur : execute le test, capture son echec, journalise le verdict."""
    def deco(fn):
        def execute(*args, **kwargs):
            try:
                detail = fn(*args, **kwargs)
                RESULTATS.append(("OK", nom, detail or ""))
                return True
            except AssertionError as e:
                RESULTATS.append(("ECHEC", nom, str(e)))
                return False
            except Exception as e:  # erreur inattendue : tout aussi bloquante
                RESULTATS.append(("ERREUR", nom, "%s: %s" % (type(e).__name__, e)))
                return False
        return execute
    return deco


# --------------------------------------------------------------------------
# 1. Correspondance fichier - classe - groupe
# --------------------------------------------------------------------------
@test("Correspondance fichier-classe-groupe entre partitions et manifeste")
def t_correspondance(racine):
    chemin = os.path.join(racine, "livrable3_annexes", "manifest_S3.csv")
    with open(chemin, encoding="utf-8-sig", newline="") as f:
        man = {r["id_image"]: r for r in csv.DictReader(f)}
    total = 0
    for nom in ["train_S3.csv", "val_S3.csv", "test_interne_S3.csv"]:
        for ident, classe, groupe in donnees.lire_partition(racine, nom):
            total += 1
            assert ident in man, "%s absent du manifeste (%s)" % (ident, nom)
            r = man[ident]
            assert r["classe_harmonisee"] == classe, \
                "classe divergente pour %s : %s vs %s" % (ident, r["classe_harmonisee"], classe)
            assert r["groupe_id"] == groupe, \
                "groupe divergent pour %s : %s vs %s" % (ident, r["groupe_id"], groupe)
            assert r["statut"] == "retenue", "%s est exclue mais figure dans %s" % (ident, nom)
    return "%d identifiants verifies" % total


@test("Aucun identifiant present dans deux partitions")
def t_disjonction(racine):
    vu = {}
    for nom in ["train_S3.csv", "val_S3.csv", "test_interne_S3.csv"]:
        for ident, _, _ in donnees.lire_partition(racine, nom):
            assert ident not in vu, "%s present dans %s et %s" % (ident, vu[ident], nom)
            vu[ident] = nom
    return "%d identifiants, tous uniques" % len(vu)


@test("Tous les fichiers images existent sur le disque")
def t_fichiers(racine):
    manquants = []
    total = 0
    for nom in ["train_S3.csv", "val_S3.csv", "test_interne_S3.csv"]:
        for ident, _, _ in donnees.lire_partition(racine, nom):
            total += 1
            if donnees.chemin_image(racine, ident) is None:
                manquants.append(ident)
    assert not manquants, "%d fichier(s) introuvable(s), ex. %s" % (
        len(manquants), manquants[0])
    return "%d fichiers presents" % total


@test("Classes connues et effectifs non nuls dans chaque partition")
def t_classes(racine):
    for nom in ["train_S3.csv", "val_S3.csv", "test_interne_S3.csv"]:
        c = collections.Counter(cl for _, cl, _ in donnees.lire_partition(racine, nom))
        inconnues = set(c) - set(donnees.CLASSES)
        assert not inconnues, "classe inconnue dans %s : %s" % (nom, inconnues)
        for cl in donnees.CLASSES:
            assert c[cl] > 0, "classe %s vide dans %s" % (cl, nom)
    return "5 classes presentes dans les 3 partitions"


# --------------------------------------------------------------------------
# 2. Ordre des canaux et geometrie
# --------------------------------------------------------------------------
@test("Ordre des canaux RGB (et non BGR)")
def t_rgb(racine, tmp):
    # Image temoin : un carre rouge pur. En RGB le premier canal vaut 255.
    temoin = os.path.join(tmp, "temoin_rouge.png")
    Image.new("RGB", (64, 48), (255, 0, 0)).save(temoin)
    x = donnees.charger_image(temoin)
    assert x[..., 0].mean() > 250, "canal 0 attendu rouge, obtenu %.1f" % x[..., 0].mean()
    assert x[..., 1].mean() < 5, "canal 1 devrait etre nul"
    assert x[..., 2].mean() < 5, "canal 2 devrait etre nul (BGR detecte ?)"

    # Image temoin bleue : verification symetrique.
    temoin_b = os.path.join(tmp, "temoin_bleu.png")
    Image.new("RGB", (64, 48), (0, 0, 255)).save(temoin_b)
    xb = donnees.charger_image(temoin_b)
    assert xb[..., 2].mean() > 250 and xb[..., 0].mean() < 5, \
        "ordre des canaux inverse sur l'image bleue"
    return "rouge -> canal 0, bleu -> canal 2"


@test("Taille de sortie 224 x 224 x 3 pour toutes les formes d'entree")
def t_taille(racine, tmp):
    for dims, mode in [((640, 480), "RGB"), ((100, 400), "RGB"),
                       ((224, 224), "L"), ((300, 300), "RGBA")]:
        p = os.path.join(tmp, "forme_%dx%d_%s.png" % (dims[0], dims[1], mode))
        Image.new(mode, dims, 128 if mode == "L" else None).save(p)
        x = donnees.charger_image(p)
        assert x.shape == (224, 224, 3), "forme %s pour une entree %s %s" % (
            x.shape, dims, mode)
        assert x.dtype == np.float32, "dtype %s au lieu de float32" % x.dtype
    return "4 formes d'entree converties en (224, 224, 3) float32"


@test("Images reelles du corpus : forme et plage de valeurs")
def t_images_reelles(racine):
    elements = donnees.lire_partition(racine, "val_S3.csv")[:24]
    X, y = donnees.charger_lot(racine, elements, "cnn_maison")
    assert X.shape == (24, 224, 224, 3), "forme du lot : %s" % (X.shape,)
    assert 0.0 <= X.min() and X.max() <= 1.0, \
        "cnn_maison doit produire [0,1], obtenu [%.3f, %.3f]" % (X.min(), X.max())
    assert set(y.tolist()) <= set(range(5)), "etiquettes hors [0,4]"
    return "lot de 24 images, plage [%.3f, %.3f]" % (X.min(), X.max())


# --------------------------------------------------------------------------
# 3. Normalisations propres a chaque architecture
# --------------------------------------------------------------------------
@test("Normalisation distincte et correcte par architecture")
def t_normalisation(racine):
    elements = donnees.lire_partition(racine, "val_S3.csv")[:8]
    brut, _ = None, None
    plages = {}
    for arch in ["cnn_maison", "mobilenet_v3", "efficientnet_b0"]:
        X, _ = donnees.charger_lot(racine, elements, arch)
        plages[arch] = (float(X.min()), float(X.max()))
    assert plages["cnn_maison"][1] <= 1.0, \
        "cnn_maison : plage %s, division par 255 attendue" % (plages["cnn_maison"],)
    for arch in ["mobilenet_v3", "efficientnet_b0"]:
        assert plages[arch][1] > 1.5, \
            ("%s : plage %s. Les modeles keras.applications normalisent dans "
             "leur graphe ; une division par 255 en amont produirait une "
             "double normalisation." % (arch, plages[arch]))
    return "; ".join("%s [%.2f, %.1f]" % (a, *plages[a]) for a in plages)


@test("Architecture inconnue rejetee explicitement")
def t_arch_inconnue(racine):
    try:
        donnees.normaliser(np.zeros((2, 2, 3), np.float32), "resnet_imaginaire")
    except ValueError:
        return "ValueError levee comme attendu"
    raise AssertionError("une architecture inconnue a ete acceptee silencieusement")


# --------------------------------------------------------------------------
# 4. Augmentations : uniquement a l'entrainement
# --------------------------------------------------------------------------
@test("Chemin validation/test strictement deterministe (aucune augmentation)")
def t_determinisme(racine):
    elements = donnees.lire_partition(racine, "val_S3.csv")[:12]
    A, ya = donnees.charger_lot(racine, elements, "cnn_maison", alea=None)
    B, yb = donnees.charger_lot(racine, elements, "cnn_maison", alea=None)
    assert np.array_equal(A, B), "deux chargements de validation different"
    assert np.array_equal(ya, yb), "etiquettes divergentes"
    return "12 images, deux chargements strictement identiques"


@test("Chemin entrainement effectivement aleatoire")
def t_aleatoire(racine):
    elements = donnees.lire_partition(racine, "train_S3.csv")[:12]
    A, _ = donnees.charger_lot(racine, elements, "cnn_maison", alea=random.Random(1))
    B, _ = donnees.charger_lot(racine, elements, "cnn_maison", alea=random.Random(2))
    assert not np.array_equal(A, B), \
        "deux graines differentes produisent le meme lot : augmentation inactive"
    return "deux graines produisent des lots distincts"


@test("Augmentation reproductible a graine egale")
def t_reproductible(racine):
    elements = donnees.lire_partition(racine, "train_S3.csv")[:8]
    A, _ = donnees.charger_lot(racine, elements, "cnn_maison", alea=random.Random(2026))
    B, _ = donnees.charger_lot(racine, elements, "cnn_maison", alea=random.Random(2026))
    assert np.array_equal(A, B), "meme graine, lots differents : pipeline non reproductible"
    return "graine 2026 : lots identiques"


@test("Amplitudes d'augmentation moderees (symptomes preserves)")
def t_amplitude(racine):
    """L'augmentation ne doit pas detruire le signal : on borne l'ecart moyen."""
    elements = donnees.lire_partition(racine, "train_S3.csv")[:30]
    base, _ = donnees.charger_lot(racine, elements, "cnn_maison", alea=None)
    aug, _ = donnees.charger_lot(racine, elements, "cnn_maison", alea=random.Random(7))
    ecart = float(np.abs(aug - base).mean())
    assert ecart < 0.35, \
        "ecart moyen %.3f : augmentation trop agressive pour des lesions fines" % ecart
    # la luminosite moyenne ne doit pas deriver systematiquement
    derive = float(abs(aug.mean() - base.mean()))
    assert derive < 0.08, "derive de luminosite moyenne %.3f trop forte" % derive
    return "ecart moyen %.3f, derive de luminosite %.3f" % (ecart, derive)


@test("Cache d'images equivalent au decodage direct")
def t_cache(racine):
    """Le cache ne doit memoriser que le prefixe deterministe du pretraitement.

    S'il est absent, le test est neutre : l'entrainement retombe sur la lecture
    disque, deja couverte par les tests precedents.
    """
    from cache_images import charger_index
    cache = charger_index(racine)
    if cache[0] is None:
        return "cache absent : lecture disque directe (test sans objet)"
    elements = donnees.lire_partition(racine, "val_S3.csv")[:16]
    elements += donnees.lire_partition(racine, "train_S3.csv")[:16]
    direct, ya = donnees.charger_lot(racine, elements, "cnn_maison", alea=None)
    par_cache, yb = donnees.charger_lot(racine, elements, "cnn_maison", alea=None,
                                        cache=cache)
    assert np.array_equal(ya, yb), "etiquettes divergentes entre cache et disque"
    ecart = float(np.abs(direct - par_cache).max())
    assert ecart == 0.0, \
        "le cache ne restitue pas l'image decodee a l'identique (ecart max %.6f)" % ecart
    # l'augmentation doit rester identique elle aussi, a graine egale
    a1, _ = donnees.charger_lot(racine, elements, "cnn_maison",
                                alea=random.Random(5))
    a2, _ = donnees.charger_lot(racine, elements, "cnn_maison",
                                alea=random.Random(5), cache=cache)
    assert np.array_equal(a1, a2), \
        "l'augmentation differe selon que le cache est utilise ou non"
    return "%d images identiques au bit pres, avec et sans augmentation" % len(elements)


# --------------------------------------------------------------------------
# 5. Planche visuelle avant / apres
# --------------------------------------------------------------------------
def planche_augmentation(racine, sortie):
    """Une ligne par classe : image d'origine puis trois augmentations."""
    try:
        from PIL import ImageDraw, ImageFont
    except ImportError:
        return None
    try:
        police = ImageFont.truetype("segoeuib.ttf", 17)
    except OSError:
        police = ImageFont.load_default()

    elements = donnees.lire_partition(racine, "train_S3.csv")
    par_classe = {}
    for e in elements:
        par_classe.setdefault(e[1], e)
    vign, ecart, marge, entete = 176, 14, 150, 62
    cols = 4
    larg = marge + cols * (vign + ecart) + ecart
    haut = entete + len(donnees.CLASSES) * (vign + ecart) + ecart
    planche = Image.new("RGB", (larg, haut), "white")
    d = ImageDraw.Draw(planche)
    d.text((16, 9), "R7 - augmentations controlees : origine puis 3 tirages",
           fill="black", font=police)
    for k, titre in enumerate(["origine", "tirage 1", "tirage 2", "tirage 3"]):
        d.text((marge + k * (vign + ecart) + 4, entete - 24), titre,
               fill=(90, 90, 90), font=police)

    alea = random.Random(2026)
    for r, cl in enumerate(donnees.CLASSES):
        if cl not in par_classe:
            continue
        e = par_classe[cl]
        chemin = donnees.chemin_image(racine, e[0])
        base = donnees.charger_image(chemin)
        y = entete + r * (vign + ecart)
        d.text((12, y + vign // 2 - 8), cl, fill="black", font=police)
        for c in range(cols):
            x = marge + c * (vign + ecart)
            img = base if c == 0 else donnees.augmenter(base, alea)
            vue = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
            planche.paste(vue.resize((vign, vign), Image.BILINEAR), (x, y))
            d.rectangle([x, y, x + vign - 1, y + vign - 1], outline=(195, 195, 195))
    planche.save(sortie)
    return sortie


def main():
    ici = os.path.dirname(os.path.abspath(__file__))
    racine = os.path.dirname(ici)
    ap = argparse.ArgumentParser()
    ap.add_argument("--racine", default=racine)
    a = ap.parse_args()

    out = os.path.join(a.racine, "livrable3_annexes")
    os.makedirs(out, exist_ok=True)
    tmp = os.path.join(out, "_temoins")
    os.makedirs(tmp, exist_ok=True)

    t_correspondance(a.racine)
    t_disjonction(a.racine)
    t_fichiers(a.racine)
    t_classes(a.racine)
    t_rgb(a.racine, tmp)
    t_taille(a.racine, tmp)
    t_images_reelles(a.racine)
    t_normalisation(a.racine)
    t_arch_inconnue(a.racine)
    t_determinisme(a.racine)
    t_aleatoire(a.racine)
    t_reproductible(a.racine)
    t_amplitude(a.racine)
    t_cache(a.racine)

    chemin_planche = planche_augmentation(a.racine, os.path.join(out, "planche_augmentation.png"))

    L = ["PFA 07 - Jalon S3 - R7 : tests automatiques du pipeline de donnees",
         "=" * 76, ""]
    for verdict, nom, detail in RESULTATS:
        L.append("%-7s %s" % (verdict, nom))
        if detail:
            L.append("        %s" % detail)
    echecs = [r for r in RESULTATS if r[0] != "OK"]
    L.append("")
    L.append("%d test(s) execute(s), %d reussi(s), %d en echec."
             % (len(RESULTATS), len(RESULTATS) - len(echecs), len(echecs)))
    if chemin_planche:
        L.append("Planche avant/apres : %s" % os.path.basename(chemin_planche))
    L.append("")
    L.append("Verdict : %s" % ("PIPELINE CONFORME" if not echecs else "CORRECTIONS REQUISES"))
    L.append("")
    L.append("Portee et limite : ces tests valident le chargement, la geometrie,")
    L.append("l'ordre des canaux, la separation des partitions et la discipline")
    L.append("d'augmentation. La concordance numerique entre le graphe Keras")
    L.append("exporte et l'execution LiteRT sur appareil releve de R11 et sera")
    L.append("traitee au jalon S8-S9.")

    texte = "\n".join(L)
    with open(os.path.join(out, "tests_pipeline.txt"), "w", encoding="utf-8") as f:
        f.write(texte + "\n")
    print(texte)
    return 1 if echecs else 0


if __name__ == "__main__":
    sys.exit(main())
