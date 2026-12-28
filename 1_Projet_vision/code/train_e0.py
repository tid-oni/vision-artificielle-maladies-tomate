# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S3 - R8 : reference E0 reproductible (CNN depuis zero).

Repond a la recommandation R8 du rapport d'expertise S2 :
  "Entrainer le CNN de reference selon les trois graines annoncees, avec suivi
   des pertes, du macro-F1 par classe et des matrices de confusion. Presenter
   les echecs eventuels sans masquer les resultats defavorables.
   Preuve : checkpoints, configurations, courbes et resultats sur validation."

Configuration figee au jalon S2 (tableau "Parametres figes"), reprise ici sans
modification :
  architecture  4 blocs Conv-BN-ReLU-MaxPool (32, 64, 128, 128) + GAP + Dense(5)
  entree        224 x 224 x 3, normalisation x/255
  optimiseur    Adam, taux 1e-3
  lots          32
  epoques       10 au maximum
  arret         patience 3 sur le macro-F1 de validation
  graines       42, 2025, 2026
  perte         entropie croisee standard

RESPECT DU PROTOCOLE GELE
-------------------------
Ce script ne lit QUE train_S3.csv et val_S3.csv. Il refuse de s'executer si
sceau_protocole.txt est absent, et n'ouvre jamais test_interne_S3.csv ni les
listes TE : conformement au protocole, les tests ne sont ouverts qu'apres gel
complet des decisions, par un autre script.

Usage (depuis le dossier 'pfa 2026') :
  python scripts/train_e0.py                 les 3 graines
  python scripts/train_e0.py --graines 42    une seule graine
  python scripts/train_e0.py --limite 200    essai rapide (non probant)

Sorties (resultats/E0/) :
  config_E0_graine<g>.yaml      configuration exacte de l'execution
  courbes_E0_graine<g>.csv      perte et macro-F1 par epoque
  confusion_E0_graine<g>.csv    matrice de confusion sur validation
  modele_E0_graine<g>.keras     checkpoint du meilleur macro-F1
  journal_E0.txt                synthese des trois graines
"""
import argparse
import csv
import datetime
import os
import platform
import random
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import donnees  # noqa: E402
from cache_images import charger_index  # noqa: E402

GRAINES = [42, 2025, 2026]
ARCHITECTURE = "cnn_maison"


def exiger_tensorflow():
    try:
        import tensorflow as tf  # noqa: F401
        return tf
    except Exception as e:
        print("TensorFlow n'est pas disponible dans cet environnement.")
        print("  cause : %s: %s" % (type(e).__name__, str(e)[:160]))
        print("")
        print("Le livrable S2 engage la pile Keras / keras.applications / LiteRT.")
        print("Installation (une seule fois, depuis un terminal) :")
        print("    python -m pip install tensorflow-cpu")
        print("")
        print("Si l'import echoue ensuite sur une DLL manquante sous Windows,")
        print("installer d'abord le Visual C++ Redistributable 2015-2022 x64 :")
        print("    outils\\vc_redist.x64.exe /install /passive /norestart")
        sys.exit(3)


class SequencePFA:
    """Generateur de lots : charge les images a la volee via donnees.py.

    Le corpus d'entrainement represente environ 3 Go en float32 une fois
    decode ; il n'est donc pas charge en memoire d'un seul tenant. Le
    chargement passe par le module teste en R7, de sorte que l'entrainement
    utilise exactement le code valide par les tests.
    """

    def __init__(self, racine, elements, lot, entrainement, graine, cache=None):
        self.cache = cache
        self.racine = racine
        self.elements = list(elements)
        self.lot = lot
        self.entrainement = entrainement
        self.alea = random.Random(graine) if entrainement else None
        self.melange = random.Random(graine + 1)
        if entrainement:
            self.melange.shuffle(self.elements)

    def __len__(self):
        return (len(self.elements) + self.lot - 1) // self.lot

    def __getitem__(self, i):
        bloc = self.elements[i * self.lot:(i + 1) * self.lot]
        X, y = donnees.charger_lot(self.racine, bloc, ARCHITECTURE,
                                   alea=self.alea, cache=self.cache)
        return X, y

    def on_epoch_end(self):
        if self.entrainement:
            self.melange.shuffle(self.elements)


def construire_sequence(tf, racine, elements, lot, entrainement, graine, cache=None):
    """Enveloppe SequencePFA dans une keras.utils.Sequence."""
    base = SequencePFA(racine, elements, lot, entrainement, graine, cache)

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


def construire_modele(tf, graine):
    """CNN de reference E0, tel que fige au jalon S2."""
    tf.keras.utils.set_random_seed(graine)
    K = tf.keras.layers
    entree = tf.keras.Input(shape=(donnees.TAILLE, donnees.TAILLE, 3), name="image")
    x = entree
    for filtres in (32, 64, 128, 128):
        x = K.Conv2D(filtres, 3, padding="same", use_bias=False)(x)
        x = K.BatchNormalization()(x)
        x = K.ReLU()(x)
        x = K.MaxPooling2D(2)(x)
    x = K.GlobalAveragePooling2D()(x)
    sortie = K.Dense(len(donnees.CLASSES), activation="softmax", name="classe")(x)
    modele = tf.keras.Model(entree, sortie, name="E0_cnn_maison")
    modele.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return modele


def macro_f1(vrais, predits, nb_classes):
    """Macro-F1 et F1 par classe, calcules sans dependance externe."""
    f1s = []
    for c in range(nb_classes):
        vp = int(np.sum((predits == c) & (vrais == c)))
        fp = int(np.sum((predits == c) & (vrais != c)))
        fn = int(np.sum((predits != c) & (vrais == c)))
        prec = vp / (vp + fp) if vp + fp else 0.0
        rapp = vp / (vp + fn) if vp + fn else 0.0
        f1s.append(2 * prec * rapp / (prec + rapp) if prec + rapp else 0.0)
    return float(np.mean(f1s)), f1s


def creer_rappel_f1(tf, sequence_val, etiquettes_val, dossier, graine, historique):
    """Callback : macro-F1 de validation en fin d'epoque + sauvegarde du meilleur."""
    class RappelF1(tf.keras.callbacks.Callback):
        def __init__(self):
            super().__init__()
            self.meilleur = -1.0
            self.patience = 0

        def on_epoch_end(self, epoque, logs=None):
            logs = logs or {}
            proba = self.model.predict(sequence_val, verbose=0)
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
            print("    epoque %2d  perte %.4f  macro-F1 val %.4f"
                  % (epoque + 1, logs.get("loss", float("nan")), mf1))
            if mf1 > self.meilleur:
                self.meilleur = mf1
                self.patience = 0
                self.model.save(os.path.join(dossier, "modele_E0_graine%d.keras" % graine))
            else:
                self.patience += 1
                if self.patience >= 3:          # patience figee au jalon S2
                    print("    arret anticipe : %d epoques sans gain" % self.patience)
                    self.model.stop_training = True
    return RappelF1()


def ecrire_config(chemin, graine, n_train, n_val, duree, epoques, machine):
    """Configuration YAML de l'experience, ecrite sans dependance externe."""
    lignes = [
        "# PFA 07 - configuration figee de l'experience E0",
        "experience: E0",
        "description: CNN depuis zero, reference sans transfert",
        "graine: %d" % graine,
        "architecture:",
        "  type: cnn_maison",
        "  blocs: [32, 64, 128, 128]",
        "  motif_bloc: Conv2D(3x3, sans biais) - BatchNormalization - ReLU - MaxPooling2D(2)",
        "  tete: GlobalAveragePooling2D - Dense(5, softmax)",
        "entree:",
        "  taille: [%d, %d, 3]" % (donnees.TAILLE, donnees.TAILLE),
        "  normalisation: division par 255",
        "  interpolation: bilineaire",
        "optimisation:",
        "  optimiseur: Adam",
        "  taux: 1.0e-3",
        "  perte: sparse_categorical_crossentropy",
        "  taille_lot: 32",
        "  epoques_max: %d" % epoques,
        "  arret_anticipe: patience 3 sur macro_f1_val",
        "augmentation:",
        "  entrainement: symetrie horizontale, rotation +/-15 deg, zoom +/-10 %, luminosite +/-10 %",
        "  validation: aucune (chemin deterministe)",
        "donnees:",
        "  manifeste: livrable3_annexes/manifest_S3.csv",
        "  train: livrable3_annexes/train_S3.csv (%d images)" % n_train,
        "  val: livrable3_annexes/val_S3.csv (%d images)" % n_val,
        "  test: NON OUVERT (protocole gele, section 5)",
        "execution:",
        "  date: %s" % datetime.datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S %z"),
        "  duree_secondes: %.1f" % duree,
        "  machine: %s" % machine,
        "  python: %s" % platform.python_version(),
    ]
    with open(chemin, "w", encoding="utf-8") as f:
        f.write("\n".join(lignes) + "\n")


def main():
    ici = os.path.dirname(os.path.abspath(__file__))
    racine = os.path.dirname(ici)
    ap = argparse.ArgumentParser()
    ap.add_argument("--racine", default=racine)
    ap.add_argument("--graines", default=",".join(str(g) for g in GRAINES))
    ap.add_argument("--epoques", type=int, default=10)
    ap.add_argument("--lot", type=int, default=32)
    ap.add_argument("--limite", type=int, default=0,
                    help="essai technique : N images par partition, tirees de "
                         "facon stratifiee (les listes etant triees par classe, "
                         "une simple troncature ne donnerait qu'une seule classe)")
    a = ap.parse_args()

    sceau = os.path.join(a.racine, "livrable3_annexes", "sceau_protocole.txt")
    if not os.path.exists(sceau):
        print("sceau_protocole.txt absent : le protocole n'est pas gele.")
        print("Executer d'abord : python scripts/geler_protocole.py")
        return 2

    tf = exiger_tensorflow()
    tf.get_logger().setLevel("ERROR")

    dossier = os.path.join(a.racine, "resultats", "E0")
    os.makedirs(dossier, exist_ok=True)

    def sous_echantillon(elements, taille, graine=2026):
        """Tirage stratifie par classe, pour les essais techniques."""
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
    etiquettes_val = np.array([donnees.INDEX_CLASSE[c] for _, c, _ in val], dtype=np.int64)
    machine = "%s / %s" % (platform.platform(), platform.processor() or platform.machine())

    cache = charger_index(a.racine)
    if cache[0] is None:
        cache = None
        print("Cache d'images absent : les images seront redecodees a chaque epoque.")
        print("Pour accelerer nettement : python scripts/cache_images.py")
    else:
        print("Cache d'images actif : %d images pre-decodees." % len(cache[1]))

    print("E0 - CNN de reference")
    print("  train %d images | val %d images | lots de %d"
          % (len(train), len(val), a.lot))
    print("  test interne et TE : NON OUVERTS (protocole gele)")

    resume = []
    for graine in [int(g) for g in a.graines.split(",")]:
        print("\n=== graine %d ===" % graine)
        debut = time.time()
        seq_train = construire_sequence(tf, a.racine, train, a.lot, True, graine, cache)
        seq_val = construire_sequence(tf, a.racine, val, a.lot, False, graine, cache)
        modele = construire_modele(tf, graine)
        historique = []
        rappel = creer_rappel_f1(tf, seq_val, etiquettes_val, dossier, graine, historique)
        modele.fit(seq_train, validation_data=seq_val, epochs=a.epoques,
                   callbacks=[rappel], verbose=0)
        duree = time.time() - debut

        meilleur = max(historique, key=lambda h: h["macro_f1_val"]) if historique else None
        modele_best = tf.keras.models.load_model(
            os.path.join(dossier, "modele_E0_graine%d.keras" % graine))
        predits = np.argmax(modele_best.predict(seq_val, verbose=0), axis=1)
        mf1, f1s = macro_f1(etiquettes_val, predits, len(donnees.CLASSES))

        with open(os.path.join(dossier, "courbes_E0_graine%d.csv" % graine),
                  "w", newline="", encoding="utf-8") as f:
            if historique:
                w = csv.DictWriter(f, fieldnames=list(historique[0].keys()))
                w.writeheader()
                w.writerows(historique)

        mat = np.zeros((len(donnees.CLASSES), len(donnees.CLASSES)), dtype=int)
        for v, p in zip(etiquettes_val, predits):
            mat[v][p] += 1
        with open(os.path.join(dossier, "confusion_E0_graine%d.csv" % graine),
                  "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["vrai \\ predit"] + donnees.CLASSES)
            for i, c in enumerate(donnees.CLASSES):
                w.writerow([c] + [int(x) for x in mat[i]])

        ecrire_config(os.path.join(dossier, "config_E0_graine%d.yaml" % graine),
                      graine, len(train), len(val), duree, a.epoques, machine)
        resume.append({"graine": graine, "macro_f1": mf1, "f1s": f1s,
                       "epoques": len(historique), "duree": duree})
        print("  macro-F1 validation = %.4f  (%d epoques, %.0f s)"
              % (mf1, len(historique), duree))

    L = ["PFA 07 - Jalon S3 - R8 : reference E0 (CNN depuis zero)", "=" * 76, ""]
    L.append("Mesures sur VALIDATION uniquement. Les jeux de test ne sont pas ouverts.")
    L.append("")
    L.append("%-8s %12s %9s %9s" % ("graine", "macro-F1", "epoques", "duree (s)"))
    for r in resume:
        L.append("%-8d %12.4f %9d %9.0f" % (r["graine"], r["macro_f1"],
                                            r["epoques"], r["duree"]))
    if len(resume) > 1:
        vals = [r["macro_f1"] for r in resume]
        L.append("")
        L.append("moyenne %.4f   ecart-type %.4f   etendue [%.4f ; %.4f]"
                 % (np.mean(vals), np.std(vals, ddof=1), min(vals), max(vals)))
        L.append("")
        L.append("La dispersion inter-graines ci-dessus est la reference de")
        L.append("comparaison imposee par le protocole gele (section 2) : un ecart")
        L.append("entre architectures inferieur a cette dispersion ne permet pas")
        L.append("de les departager.")
    L.append("")
    L.append("F1 par classe et par graine")
    L.append("-" * 76)
    L.append("%-8s %s" % ("graine", "".join("%16s" % c for c in donnees.CLASSES)))
    for r in resume:
        L.append("%-8d %s" % (r["graine"], "".join("%16.4f" % x for x in r["f1s"])))
    L.append("")
    L.append("Pieces produites : config_E0_graine*.yaml, courbes_E0_graine*.csv,")
    L.append("confusion_E0_graine*.csv, modele_E0_graine*.keras")

    texte = "\n".join(L)
    with open(os.path.join(dossier, "journal_E0.txt"), "w", encoding="utf-8") as f:
        f.write(texte + "\n")
    print("\n" + texte)
    return 0


if __name__ == "__main__":
    sys.exit(main())
