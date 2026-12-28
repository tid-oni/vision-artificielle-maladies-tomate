# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S5 - Action 8 : campagne E1 a E4, cinq graines, conditions egales.

Demande de l'expertise S4
-------------------------
  Action 8 : "Executer E1-E4 sur cinq graines, budget et conditions identiques.
   Echeance S5-S6. Preuve attendue : tableaux macro-F1 par classe et par
   graine, courbes, logs, modeles, temps et decision fondee sur validation."

Les quatre architectures sont celles nommees par l'addendum 1.3 :

  E1  MobileNetV3Small    939 120 parametres de dos
  E2  MobileNetV3Large  2 996 352
  E3  EfficientNetB0    4 049 571
  E4  MobileNetV2       2 257 984

Regime d'entrainement : B, dos gele, augmentation active a chaque epoque.
C'est le regime qui preserve la comparabilite avec E0, dont l'augmentation
est figee par le protocole 1.0. Le reglage fin complet (regime C) n'est pas
applique ici : il est reserve a la seule architecture retenue sur validation.

Conditions strictement identiques pour les quatre experiences
-------------------------------------------------------------
  tete                GlobalAveragePooling2D + Dense(5, softmax)
  optimiseur          Adam, taux 1e-3
  lots                32
  epoques             10 au maximum
  arret anticipe      patience 3 sur le macro-F1 de validation
  augmentation        celle de donnees.augmenter, inchangee depuis S3
  graines             42, 2025, 2026, 7, 1337
  partitions          train_S3 et val_S3, inchangees

Seule la normalisation d'entree differe, parce qu'elle DOIT differer :
MobileNetV2 ne porte pas de couche de normalisation integree. Ce point est
etabli par verif_graphe_S5.py avant tout entrainement.

Ordre d'execution : graine par graine, et pour chaque graine les quatre
experiences. Si la campagne devait etre interrompue, les resultats
disponibles formeraient ainsi une comparaison equilibree des quatre
architectures, et non une ou deux experiences completes contre rien.

RESPECT DU PROTOCOLE GELE
-------------------------
Comme train_e0.py, ce script ne lit QUE train_S3.csv et val_S3.csv. Il refuse
de demarrer si le sceau de l'addendum 1.3 est absent, et n'ouvre jamais
test_interne_S3.csv ni les listes TE-scene / TE-crop.

Reprise : une experience dont le fichier de predictions existe deja est
sautee. La campagne peut donc etre relancee apres une interruption sans
recalculer ce qui est acquis.

Usage (depuis le dossier 'pfa 2026') :
  python scripts/train_e1e4_S5.py
  python scripts/train_e1e4_S5.py --experiences E1 --graines 42
  python scripts/train_e1e4_S5.py --limite 200 --epoques 1     essai technique

Sorties (resultats/E1E4/) :
  config_<exp>_graine<g>.yaml        configuration exacte de l'execution
  courbes_<exp>_graine<g>.csv        perte et macro-F1 par epoque
  confusion_<exp>_graine<g>.csv      matrice de confusion sur validation
  predictions_<exp>_graine<g>.csv    une ligne par image de validation
  modele_<exp>_graine<g>.keras       checkpoint du meilleur macro-F1
  resultats_E1E4_S5.csv              une ligne par experience et graine
  journal_E1E4_S5.txt                synthese lisible, reecrite a chaque pas
"""
import argparse
import csv
import datetime
import os
import platform
import random
import sys
import time

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import numpy as np  # noqa: E402

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402
from cache_images import charger_index  # noqa: E402
from train_e0 import macro_f1  # noqa: E402  (meme calcul que la reference E0)

GRAINES = [42, 2025, 2026, 7, 1337]

# experience -> (constructeur keras, cle de normalisation donnees.py, libelle)
EXPERIENCES = {
    "E1": ("MobileNetV3Small", "mobilenet_v3_small", "MobileNetV3Small, dos gele"),
    "E2": ("MobileNetV3Large", "mobilenet_v3_large", "MobileNetV3Large, dos gele"),
    "E3": ("EfficientNetB0", "efficientnet_b0", "EfficientNetB0, dos gele"),
    "E4": ("MobileNetV2", "mobilenet_v2", "MobileNetV2, dos gele"),
}
ORDRE = ["E1", "E2", "E3", "E4"]
PATIENCE = 3


class SequencePFA:
    """Generateur de lots, identique a celui de E0 mais parametre par l'architecture.

    train_e0.SequencePFA fixe l'architecture dans une constante de module : la
    reprendre telle quelle imposerait de la modifier, donc de toucher au code
    qui a produit la reference E0. Elle est donc recopiee ici avec le seul
    ajout du parametre d'architecture. Le chargement lui-meme passe toujours
    par donnees.charger_lot, c'est-a-dire par le module couvert par les
    quatorze tests de tests_pipeline.py.
    """

    def __init__(self, racine, elements, lot, entrainement, graine, architecture,
                 cache=None):
        self.cache = cache
        self.racine = racine
        self.elements = list(elements)
        self.lot = lot
        self.architecture = architecture
        self.entrainement = entrainement
        self.alea = random.Random(graine) if entrainement else None
        self.melange = random.Random(graine + 1)
        if entrainement:
            self.melange.shuffle(self.elements)

    def __len__(self):
        return (len(self.elements) + self.lot - 1) // self.lot

    def __getitem__(self, i):
        bloc = self.elements[i * self.lot:(i + 1) * self.lot]
        return donnees.charger_lot(self.racine, bloc, self.architecture,
                                   alea=self.alea, cache=self.cache)

    def on_epoch_end(self):
        if self.entrainement:
            self.melange.shuffle(self.elements)


def construire_sequence(tf, racine, elements, lot, entrainement, graine,
                        architecture, cache=None):
    base = SequencePFA(racine, elements, lot, entrainement, graine, architecture,
                       cache)

    class Seq(tf.keras.utils.Sequence):
        def __init__(self):
            super().__init__()

        def __len__(self):
            return len(base)

        def __getitem__(self, i):
            return base[i]

        def on_epoch_end(self):
            base.on_epoch_end()

    return Seq()


def construire_modele(tf, nom_ctor, graine):
    """Dos preentraine gele, tete identique pour les quatre experiences."""
    tf.keras.utils.set_random_seed(graine)
    ctor = getattr(tf.keras.applications, nom_ctor)
    dos = ctor(include_top=False, weights="imagenet", input_shape=(donnees.TAILLE,
                                                                  donnees.TAILLE, 3))
    dos.trainable = False       # gel : les BatchNormalization passent en inference
    entree = tf.keras.Input(shape=(donnees.TAILLE, donnees.TAILLE, 3), name="image")
    x = dos(entree, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    sortie = tf.keras.layers.Dense(len(donnees.CLASSES), activation="softmax",
                                   name="classe")(x)
    modele = tf.keras.Model(entree, sortie, name="%s_dos_gele" % nom_ctor)
    modele.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
                   loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    return modele, dos.count_params()


def creer_rappel_f1(tf, seq_val, etiquettes_val, chemin_modele, historique):
    """Macro-F1 de validation en fin d'epoque, sauvegarde du meilleur, arret anticipe."""
    class RappelF1(tf.keras.callbacks.Callback):
        def __init__(self):
            super().__init__()
            self.meilleur = -1.0
            self.patience = 0

        def on_epoch_end(self, epoque, logs=None):
            logs = logs or {}
            proba = self.model.predict(seq_val, verbose=0)
            predits = np.argmax(proba, axis=1)
            mf1, f1s = macro_f1(etiquettes_val, predits, len(donnees.CLASSES))
            logs["val_macro_f1"] = mf1
            historique.append({
                "epoque": epoque + 1,
                "perte": float(logs.get("loss", float("nan"))),
                "exactitude": float(logs.get("accuracy", float("nan"))),
                "perte_val": float(logs.get("val_loss", float("nan"))),
                "exactitude_val": float(logs.get("val_accuracy", float("nan"))),
                "macro_f1_val": mf1,
                **{"f1_%s" % c: f1s[i] for i, c in enumerate(donnees.CLASSES)},
            })
            print("      epoque %2d  perte %.4f  macro-F1 val %.4f"
                  % (epoque + 1, logs.get("loss", float("nan")), mf1), flush=True)
            if mf1 > self.meilleur:
                self.meilleur = mf1
                self.patience = 0
                self.model.save(chemin_modele)
            else:
                self.patience += 1
                if self.patience >= PATIENCE:
                    print("      arret anticipe : %d epoques sans gain" % self.patience,
                          flush=True)
                    self.model.stop_training = True
    return RappelF1()


def ecrire_config(chemin, exp, nom_ctor, cle, graine, n_train, n_val, duree,
                  epoques, machine, params_dos, params_total):
    lignes = [
        "# PFA 07 - configuration figee de l'experience %s" % exp,
        "experience: %s" % exp,
        "description: %s" % EXPERIENCES[exp][2],
        "regime: B (dos gele, augmentation active a chaque epoque)",
        "graine: %d" % graine,
        "architecture:",
        "  dos: %s (keras.applications, poids imagenet, include_top=False)" % nom_ctor,
        "  dos_gele: true",
        "  parametres_dos: %d" % params_dos,
        "  parametres_total: %d" % params_total,
        "  tete: GlobalAveragePooling2D - Dense(5, softmax)",
        "entree:",
        "  taille: [%d, %d, 3]" % (donnees.TAILLE, donnees.TAILLE),
        "  cle_normalisation: %s" % cle,
        "  interpolation: bilineaire",
        "optimisation:",
        "  optimiseur: Adam",
        "  taux: 1.0e-3",
        "  perte: sparse_categorical_crossentropy",
        "  taille_lot: 32",
        "  epoques_max: %d" % epoques,
        "  arret_anticipe: patience %d sur macro_f1_val" % PATIENCE,
        "augmentation:",
        "  entrainement: symetrie horizontale, rotation +/-15 deg, zoom +/-10 %, luminosite +/-10 %",
        "  validation: aucune (chemin deterministe)",
        "donnees:",
        "  manifeste: livrable3_annexes/manifest_S3.csv",
        "  train: livrable3_annexes/train_S3.csv (%d images)" % n_train,
        "  val: livrable3_annexes/val_S3.csv (%d images)" % n_val,
        "  test: NON OUVERT (protocole gele, section 5)",
        "protocole:",
        "  addendum: livrable5_annexes/PROTOCOLE_ADDENDUM_S5_v1.3.md",
        "execution:",
        "  date: %s" % datetime.datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S %z"),
        "  duree_secondes: %.1f" % duree,
        "  machine: %s" % machine,
        "  python: %s" % platform.python_version(),
    ]
    with open(chemin, "w", encoding="utf-8") as f:
        f.write("\n".join(lignes) + "\n")


def lire_resultats(chemin):
    if not os.path.exists(chemin):
        return []
    with open(chemin, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def ecrire_journal(chemin, lignes_res, graines, debut_campagne):
    """Journal lisible, reecrit apres chaque experience terminee."""
    L = ["PFA 07 - Jalon S5 - Action 8 : campagne E1 a E4, regime B, cinq graines",
         "=" * 76,
         "",
         "Mesures sur VALIDATION uniquement. Aucun jeu de test n'est ouvert.",
         "Derniere mise a jour : %s"
         % datetime.datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S %z"),
         "Experiences terminees : %d sur %d" % (len(lignes_res),
                                                len(ORDRE) * len(graines)),
         ""]
    par_exp = {}
    for r in lignes_res:
        par_exp.setdefault(r["experience"], []).append(r)

    L.append("1. Macro-F1 de validation, par experience et par graine")
    L.append("-" * 76)
    L.append("   %-4s %-20s %s" % ("exp", "architecture",
                                   "".join("%10s" % g for g in graines)))
    for exp in ORDRE:
        rs = {r["graine"]: r for r in par_exp.get(exp, [])}
        cases = "".join("%10.4f" % float(rs[str(g)]["macro_f1"]) if str(g) in rs
                        else "%10s" % "-" for g in graines)
        L.append("   %-4s %-20s %s" % (exp, EXPERIENCES[exp][0], cases))
    L.append("")
    L.append("2. Dispersion inter-graines")
    L.append("-" * 76)
    L.append("   %-4s %-20s %9s %9s %9s %9s %9s"
             % ("exp", "architecture", "moyenne", "ec-type", "mini", "maxi", "graines"))
    for exp in ORDRE:
        vals = [float(r["macro_f1"]) for r in par_exp.get(exp, [])]
        if not vals:
            continue
        et = float(np.std(vals, ddof=1)) if len(vals) > 1 else float("nan")
        L.append("   %-4s %-20s %9.4f %9.4f %9.4f %9.4f %9d"
                 % (exp, EXPERIENCES[exp][0], float(np.mean(vals)), et,
                    min(vals), max(vals), len(vals)))
    L.append("")
    L.append("   Repere : l'ecart-type inter-graines de E0 sur trois graines est")
    L.append("   0,0912 (addendum 1.2, section 1). C'est un repere descriptif et")
    L.append("   non un seuil de signification.")
    L.append("")
    L.append("3. F1 par classe, moyenne sur les graines disponibles")
    L.append("-" * 76)
    L.append("   %-4s %s" % ("exp", "".join("%16s" % c for c in donnees.CLASSES)))
    for exp in ORDRE:
        rs = par_exp.get(exp, [])
        if not rs:
            continue
        moyennes = [float(np.mean([float(r["f1_%s" % c]) for r in rs]))
                    for c in donnees.CLASSES]
        L.append("   %-4s %s" % (exp, "".join("%16.4f" % v for v in moyennes)))
    L.append("")
    L.append("4. Cout mesure")
    L.append("-" * 76)
    L.append("   %-4s %-20s %12s %12s %9s"
             % ("exp", "architecture", "duree moyenne", "duree totale", "epoques"))
    total = 0.0
    for exp in ORDRE:
        rs = par_exp.get(exp, [])
        if not rs:
            continue
        durees = [float(r["duree_s"]) for r in rs]
        total += sum(durees)
        ep = [int(r["epoques"]) for r in rs]
        L.append("   %-4s %-20s %9.1f min %9.1f min %9.1f"
                 % (exp, EXPERIENCES[exp][0], np.mean(durees) / 60.0,
                    sum(durees) / 60.0, float(np.mean(ep))))
    L.append("")
    L.append("   total du calcul effectue : %.2f h" % (total / 3600.0))
    L.append("   duree d'horloge depuis le debut de la campagne : %.2f h"
             % ((time.time() - debut_campagne) / 3600.0))
    L.append("")
    L.append("   Le budget declare par l'addendum 1.2 etait de 2 h 51 pour les")
    L.append("   quatre experiences sur cinq graines, extrapole d'un echantillon")
    L.append("   de 192 images avec MobileNetV3Small. L'ecart eventuel avec le")
    L.append("   cout reel ci-dessus est un resultat de la campagne, pas une")
    L.append("   erreur a dissimuler : l'expertise S4 classait precisement en")
    L.append("   risque le caractere optimiste de ce budget.")
    L.append("")
    L.append("5. Pieces produites, par experience et par graine")
    L.append("-" * 76)
    L.append("   config_<exp>_graine<g>.yaml      configuration exacte")
    L.append("   courbes_<exp>_graine<g>.csv      perte et macro-F1 par epoque")
    L.append("   confusion_<exp>_graine<g>.csv    matrice de confusion")
    L.append("   predictions_<exp>_graine<g>.csv  prediction et probabilites par image")
    L.append("   modele_<exp>_graine<g>.keras     checkpoint du meilleur macro-F1")
    L.append("")
    L.append("   Les predictions sont conservees par identifiant d'image, comme")
    L.append("   l'exige l'addendum 1.2 section 3 : les comparaisons entre")
    L.append("   experiences sont ainsi appariees par graine ET par image.")
    with open(chemin, "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")


def main():
    racine = os.path.dirname(ICI)
    ap = argparse.ArgumentParser()
    ap.add_argument("--racine", default=racine)
    ap.add_argument("--experiences", default=",".join(ORDRE))
    ap.add_argument("--graines", default=",".join(str(g) for g in GRAINES))
    ap.add_argument("--epoques", type=int, default=10)
    ap.add_argument("--lot", type=int, default=32)
    ap.add_argument("--limite", type=int, default=0,
                    help="essai technique : N images par partition, tirage stratifie")
    ap.add_argument("--sans-sceau", action="store_true",
                    help="essai technique uniquement : n'exige pas le sceau 1.3")
    ap.add_argument("--sortie", default="E1E4",
                    help="sous-dossier de resultats/ ; un essai technique doit "
                         "utiliser un autre nom que E1E4 pour ne pas melanger "
                         "ses lignes avec celles de la campagne")
    a = ap.parse_args()

    sceau13 = os.path.join(a.racine, "livrable5_annexes", "sceau_protocole_v1.3.txt")
    sceau10 = os.path.join(a.racine, "livrable3_annexes", "sceau_protocole.txt")
    if not os.path.exists(sceau10):
        print("sceau_protocole.txt absent : le protocole n'est pas gele.")
        return 2
    if not os.path.exists(sceau13) and not a.limite and not a.sans_sceau:
        print("sceau_protocole_v1.3.txt absent : l'addendum nommant E1 a E4")
        print("n'est pas scelle. Executer d'abord :")
        print("    python scripts/sceller_addendum_S5.py --version 1.3")
        return 2

    try:
        import tensorflow as tf
        tf.get_logger().setLevel("ERROR")
    except Exception as e:
        print("TensorFlow indisponible : %s" % e)
        return 3

    dossier = os.path.join(a.racine, "resultats", a.sortie)
    os.makedirs(dossier, exist_ok=True)
    chemin_res = os.path.join(dossier, "resultats_E1E4_S5.csv")
    chemin_journal = os.path.join(dossier, "journal_E1E4_S5.txt")

    def sous_echantillon(elements, taille, graine=2026):
        par_classe = {}
        for e in elements:
            par_classe.setdefault(e[1], []).append(e)
        rng = random.Random(graine)
        par_cl = max(1, taille // max(len(par_classe), 1))
        sortie = []
        for cl in sorted(par_classe):
            v = par_classe[cl][:]
            rng.shuffle(v)
            sortie.extend(v[:par_cl])
        rng.shuffle(sortie)
        return sortie

    train = donnees.lire_partition(a.racine, "train_S3.csv")
    val = donnees.lire_partition(a.racine, "val_S3.csv")
    if a.limite:
        train = sous_echantillon(train, a.limite)
        val = sous_echantillon(val, a.limite)
    etiquettes_val = np.array([donnees.INDEX_CLASSE[c] for _, c, _ in val],
                              dtype=np.int64)
    ids_val = [i for i, _, _ in val]
    groupes_val = [g for _, _, g in val]
    machine = "%s / %s" % (platform.platform(), platform.processor() or platform.machine())

    cache = charger_index(a.racine)
    if cache[0] is None:
        cache = None
        print("Cache d'images absent : les images seront redecodees a chaque epoque.")
    else:
        print("Cache d'images actif : %d images pre-decodees." % len(cache[1]))

    graines = [int(g) for g in a.graines.split(",")]
    exps = [e.strip().upper() for e in a.experiences.split(",") if e.strip()]
    for e in exps:
        if e not in EXPERIENCES:
            print("experience inconnue : %s" % e)
            return 2

    champs = (["experience", "architecture", "graine", "macro_f1"]
              + ["f1_%s" % c for c in donnees.CLASSES]
              + ["epoques", "duree_s", "parametres_dos", "date"])
    deja = {(r["experience"], r["graine"]) for r in lire_resultats(chemin_res)}

    print("Campagne E1 a E4, regime B (dos gele)")
    print("  train %d images | val %d images | lots de %d"
          % (len(train), len(val), a.lot))
    print("  graines : %s" % ", ".join(str(g) for g in graines))
    print("  experiences : %s" % ", ".join(exps))
    print("  deja acquises : %d" % len(deja))
    print("  test interne et TE : NON OUVERTS (protocole gele)", flush=True)

    debut_campagne = time.time()
    for graine in graines:
        for exp in exps:
            if (exp, str(graine)) in deja:
                print("\n=== %s graine %d : deja acquise, sautee ===" % (exp, graine),
                      flush=True)
                continue
            nom_ctor, cle, libelle = EXPERIENCES[exp]
            print("\n=== %s  %s  graine %d ===" % (exp, libelle, graine), flush=True)
            debut = time.time()
            chemin_modele = os.path.join(dossier, "modele_%s_graine%d.keras"
                                         % (exp, graine))
            seq_train = construire_sequence(tf, a.racine, train, a.lot, True,
                                            graine, cle, cache)
            seq_val = construire_sequence(tf, a.racine, val, a.lot, False,
                                          graine, cle, cache)
            modele, params_dos = construire_modele(tf, nom_ctor, graine)
            historique = []
            rappel = creer_rappel_f1(tf, seq_val, etiquettes_val, chemin_modele,
                                     historique)
            modele.fit(seq_train, validation_data=seq_val, epochs=a.epoques,
                       callbacks=[rappel], verbose=0)
            duree = time.time() - debut

            meilleur = tf.keras.models.load_model(chemin_modele)
            proba = meilleur.predict(seq_val, verbose=0)
            predits = np.argmax(proba, axis=1)
            mf1, f1s = macro_f1(etiquettes_val, predits, len(donnees.CLASSES))

            with open(os.path.join(dossier, "courbes_%s_graine%d.csv" % (exp, graine)),
                      "w", newline="", encoding="utf-8") as f:
                if historique:
                    w = csv.DictWriter(f, fieldnames=list(historique[0].keys()))
                    w.writeheader()
                    w.writerows(historique)

            mat = np.zeros((len(donnees.CLASSES), len(donnees.CLASSES)), dtype=int)
            for v, p in zip(etiquettes_val, predits):
                mat[v][p] += 1
            with open(os.path.join(dossier, "confusion_%s_graine%d.csv" % (exp, graine)),
                      "w", newline="", encoding="utf-8") as f:
                w = csv.writer(f)
                w.writerow(["vrai \\ predit"] + donnees.CLASSES)
                for i, c in enumerate(donnees.CLASSES):
                    w.writerow([c] + [int(x) for x in mat[i]])

            with open(os.path.join(dossier, "predictions_%s_graine%d.csv"
                                   % (exp, graine)),
                      "w", newline="", encoding="utf-8") as f:
                w = csv.writer(f)
                w.writerow(["id_image", "groupe_id", "classe_vraie", "classe_predite",
                            "correct"] + ["p_%s" % c for c in donnees.CLASSES])
                for i, ident in enumerate(ids_val):
                    w.writerow([ident, groupes_val[i],
                                donnees.CLASSES[etiquettes_val[i]],
                                donnees.CLASSES[predits[i]],
                                int(predits[i] == etiquettes_val[i])]
                               + ["%.6f" % p for p in proba[i]])

            ecrire_config(os.path.join(dossier, "config_%s_graine%d.yaml" % (exp, graine)),
                          exp, nom_ctor, cle, graine, len(train), len(val), duree,
                          a.epoques, machine, params_dos, modele.count_params())

            ligne = {"experience": exp, "architecture": nom_ctor, "graine": graine,
                     "macro_f1": "%.6f" % mf1,
                     "epoques": len(historique), "duree_s": "%.1f" % duree,
                     "parametres_dos": params_dos,
                     "date": datetime.datetime.now().astimezone().strftime(
                         "%Y-%m-%d %H:%M:%S %z")}
            for i, c in enumerate(donnees.CLASSES):
                ligne["f1_%s" % c] = "%.6f" % f1s[i]
            nouveau = not os.path.exists(chemin_res)
            with open(chemin_res, "a", newline="", encoding="utf-8") as f:
                w = csv.DictWriter(f, fieldnames=champs)
                if nouveau:
                    w.writeheader()
                w.writerow(ligne)

            print("  macro-F1 validation = %.4f  (%d epoques, %.1f min)"
                  % (mf1, len(historique), duree / 60.0), flush=True)
            ecrire_journal(chemin_journal, lire_resultats(chemin_res), graines,
                           debut_campagne)
            del modele, meilleur
            tf.keras.backend.clear_session()

    ecrire_journal(chemin_journal, lire_resultats(chemin_res), graines, debut_campagne)
    print("\nJournal : %s" % chemin_journal)
    return 0


if __name__ == "__main__":
    sys.exit(main())
