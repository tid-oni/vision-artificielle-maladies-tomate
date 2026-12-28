# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Phase 2 : reglage fin et controle de budget
(addendum 1.5, sections 3 et 4 ; expertise S6, actions N2 et N5).

Principe
--------
La phase 1 (dos gele, train_e1e4_S5.py / train_ablation_S6.py, scelles) n'est pas
modifiee. Ce script part de ses points de controle et poursuit l'apprentissage
sous l'un des trois regimes declares :

  GP  dos gele prolonge  : tete seule, Adam 1e-3, 30 epoques au plus, patience 5.
                           Controle de budget : autant d'epoques que RB, sans degel.
  RB  deux derniers blocs: 2 derniers blocs residuels inverses + convolution finale
                           + tete, Adam 1e-5, 30 epoques au plus, patience 5
                           (parametres figes au livrable S2, section 6.3).
  RC  reseau complet     : toutes les couches, Adam 1e-4, 10 epoques au plus,
                           patience 3 (regime C de l'addendum 1.2 ; taux du script
                           budget_e1_S4.py).

Dans les trois regimes, TOUTES les BatchNormalization restent en mode inference et
leurs parametres sont geles (livrable S2, section 6.3) ; le graphe du modele appelle
deja le dos avec training=False.

Bras d'augmentation : fonctions scellees de train_ablation_S6.py (autotest rejoue
avant tout entrainement). Ordre des lots et augmentations : graine + 100000,
identiques pour tous les regimes d'une meme graine.

Le point de controle retenu est la meilleure epoque de PHASE 2 (macro-F1 de
validation) ; le modele de phase 1 n'est pas candidat : une degradation reste
donc visible.

Aucun jeu de test n'est lu : seules train_S3 et val_S3 le sont.

Usage (conteneur pfa07:s5, via le lanceur F4) :
  python scripts/lancer_config_S6.py --intra 4 --inter 1 --determinisme \
     --fiche resultats/S7/E1_RB_aucune/fiche_g42.txt \
     scripts/train_reglage_fin_S7.py --experience E1 --regime RB --bras aucune \
     --graine 42 --source resultats/ablation_S6/aucune

Sorties, dans resultats/S7/<exp>_<regime>_<bras>/ :
  modele_<exp>_graine<g>.keras, config_..., courbes_..., confusion_...,
  predictions_... (probabilites a 9 chiffres significatifs), resultat_...csv
"""
import argparse
import csv
import datetime
import hashlib
import os
import platform
import sys
import time

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import numpy as np  # noqa: E402

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import donnees  # noqa: E402
import train_ablation_S6 as ablation  # noqa: E402  (scelle : bras d'augmentation)
import train_e1e4_S5 as campagne  # noqa: E402  (scelle : generateur de lots)
from cache_images import charger_index  # noqa: E402
from train_e0 import macro_f1  # noqa: E402

DECALAGE = 100000
REGIMES = {
    "GP": {"taux": 1e-3, "epoques": 30, "patience": 5,
           "libelle": "dos gele prolonge (tete seule)"},
    "RB": {"taux": 1e-5, "epoques": 30, "patience": 5,
           "libelle": "deux derniers blocs + convolution finale + tete"},
    "RC": {"taux": 1e-4, "epoques": 10, "patience": 3,
           "libelle": "reseau complet"},
}
# premiere couche degelee en regime RB : debut de l'avant-dernier bloc
COUPE_RB = {"E1": "expanded_conv_9_", "E2": "expanded_conv_13_"}


def sha256(chemin):
    h = hashlib.sha256()
    with open(chemin, "rb") as f:
        for bloc in iter(lambda: f.read(1 << 20), b""):
            h.update(bloc)
    return h.hexdigest()


def appliquer_regime(tf, modele, exp, regime):
    """Fixe trainable couche par couche. Renvoie (couches degelees, n params)."""
    BN = tf.keras.layers.BatchNormalization
    dos = [l for l in modele.layers if isinstance(l, tf.keras.Model)]
    if len(dos) != 1:
        raise RuntimeError("un seul sous-modele attendu, %d trouves" % len(dos))
    dos = dos[0]
    degelees = []
    if regime == "GP":
        dos.trainable = False
    else:
        dos.trainable = True
        actif = regime == "RC"
        for l in dos.layers:
            if not actif and l.name.startswith(COUPE_RB[exp]):
                actif = True
            l.trainable = bool(actif and not isinstance(l, BN))
            if l.trainable and l.weights:
                degelees.append(l.name)
        if not actif:
            raise RuntimeError("couche de coupe introuvable : %s" % COUPE_RB[exp])
        if any(l.trainable for l in dos.layers if isinstance(l, BN)):
            raise RuntimeError("une BatchNormalization est restee entrainable")
    n = int(sum(np.prod(v.shape) for v in modele.trainable_variables))
    return degelees, n


def main():
    R0 = os.path.dirname(ICI)
    ap = argparse.ArgumentParser()
    ap.add_argument("--racine", default=R0)
    ap.add_argument("--experience", required=True, choices=sorted(COUPE_RB))
    ap.add_argument("--regime", required=True, choices=sorted(REGIMES))
    ap.add_argument("--bras", required=True, choices=sorted(ablation.FONCTIONS))
    ap.add_argument("--graine", type=int, required=True)
    ap.add_argument("--source", required=True,
                    help="dossier des points de controle de phase 1 (relatif a la racine)")
    ap.add_argument("--lot", type=int, default=32)
    ap.add_argument("--essai", type=int, default=0,
                    help="essai technique : N images, 1 epoque, sortie /tmp, AUCUN score affiche")
    a = ap.parse_args()
    R, exp, g = a.racine, a.experience, a.graine
    reg = REGIMES[a.regime]

    if not a.essai and not os.path.exists(
            os.path.join(R, "S7", "annexes", "sceau_protocole_v1.5.txt")):
        print("sceau_protocole_v1.5.txt absent : l'addendum 1.5 n'est pas scelle.")
        return 2

    ok, lignes = ablation.autotest(R)
    print("\n".join(lignes), flush=True)
    if not ok:
        return 4
    donnees.augmenter = ablation.FONCTIONS[a.bras]

    import tensorflow as tf
    tf.get_logger().setLevel("ERROR")
    tf.keras.utils.set_random_seed(g)

    nom = "%s_%s_%s" % (exp, a.regime, a.bras)
    dossier = os.path.join("/tmp/essai_S7" if a.essai else os.path.join(R, "resultats", "S7"), nom)
    os.makedirs(dossier, exist_ok=True)
    suff = "%s_graine%d" % (exp, g)
    chemin_modele = os.path.join(dossier, "modele_%s.keras" % suff)
    chemin_res = os.path.join(dossier, "resultat_%s.csv" % suff)
    if os.path.exists(chemin_res) and not a.essai:
        print("%s %s : deja acquis, saute." % (nom, suff))
        return 0

    source = os.path.join(R, a.source, "modele_%s.keras" % suff)
    empreinte = sha256(source)
    modele = tf.keras.models.load_model(source)
    degelees, n_app = appliquer_regime(tf, modele, exp, a.regime)
    modele.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=reg["taux"]),
                   loss="sparse_categorical_crossentropy", metrics=["accuracy"])

    train = donnees.lire_partition(R, "train_S3.csv")
    val = donnees.lire_partition(R, "val_S3.csv")
    epoques = reg["epoques"]
    if a.essai:
        train, val, epoques = train[:a.essai], val[:max(32, a.essai // 4)], 1
    y_val = np.array([donnees.INDEX_CLASSE[c] for _, c, _ in val], dtype=np.int64)
    cle = campagne.EXPERIENCES[exp][1]
    cache = charger_index(R)
    cache = cache if cache[0] is not None else None
    seq_train = campagne.construire_sequence(tf, R, train, a.lot, True, g + DECALAGE, cle, cache)
    seq_val = campagne.construire_sequence(tf, R, val, a.lot, False, g, cle, cache)

    print("=== %s | graine %d | %s | Adam %.0e | %d epoques au plus, patience %d"
          % (nom, g, reg["libelle"], reg["taux"], epoques, reg["patience"]))
    print("    parametres entraines : %d | couches a poids degelees dans le dos : %d"
          % (n_app, len(degelees)), flush=True)
    historique = []

    class Suivi(tf.keras.callbacks.Callback):
        def __init__(self):
            super().__init__()
            self.meilleur, self.attente, self.epoque_retenue = -1.0, 0, 0
            self.t = time.time()

        def on_epoch_end(self, epoque, logs=None):
            logs = logs or {}
            p = self.model.predict(seq_val, verbose=0)
            mf1, f1s = macro_f1(y_val, p.argmax(1), len(donnees.CLASSES))
            nll = float(-np.mean(np.log(np.clip(p[np.arange(len(y_val)), y_val], 1e-12, 1))))
            historique.append({"epoque": epoque + 1, "perte": float(logs.get("loss", "nan")),
                               "exactitude": float(logs.get("accuracy", "nan")),
                               "perte_val": nll, "macro_f1_val": mf1,
                               **{"f1_%s" % c: f1s[i] for i, c in enumerate(donnees.CLASSES)},
                               "duree_s": round(time.time() - self.t, 1)})
            self.t = time.time()
            if not a.essai:
                print("      epoque %2d  perte %.4f  macro-F1 val %.4f"
                      % (epoque + 1, logs.get("loss", float("nan")), mf1), flush=True)
            if mf1 > self.meilleur:
                self.meilleur, self.attente, self.epoque_retenue = mf1, 0, epoque + 1
                self.model.save(chemin_modele)
            else:
                self.attente += 1
                if self.attente >= reg["patience"]:
                    print("      arret anticipe : %d epoques sans gain" % self.attente, flush=True)
                    self.model.stop_training = True

    suivi = Suivi()
    debut = time.time()
    modele.fit(seq_train, epochs=epoques, callbacks=[suivi], verbose=0)
    duree = time.time() - debut
    if a.essai:
        print("    essai technique : %d images, 1 epoque, %.1f s (validation comprise) ; "
              "aucun score affiche" % (len(train), duree))
        os.remove(chemin_modele)
        return 0

    meilleur = tf.keras.models.load_model(chemin_modele)
    proba = meilleur.predict(seq_val, verbose=0)
    predits = proba.argmax(1)
    mf1, f1s = macro_f1(y_val, predits, len(donnees.CLASSES))

    with open(os.path.join(dossier, "courbes_%s.csv" % suff), "w", newline="",
              encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(historique[0].keys()))
        w.writeheader()
        w.writerows(historique)
    mat = np.zeros((len(donnees.CLASSES),) * 2, dtype=int)
    np.add.at(mat, (y_val, predits), 1)
    with open(os.path.join(dossier, "confusion_%s.csv" % suff), "w", newline="",
              encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["vrai \\ predit"] + donnees.CLASSES)
        for i, c in enumerate(donnees.CLASSES):
            w.writerow([c] + [int(v) for v in mat[i]])
    with open(os.path.join(dossier, "predictions_%s.csv" % suff), "w", newline="",
              encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id_image", "groupe_id", "classe_vraie", "classe_predite", "correct"]
                   + ["p_%s" % c for c in donnees.CLASSES])
        for i, (ident, classe, groupe) in enumerate(val):
            w.writerow([ident, groupe, classe, donnees.CLASSES[predits[i]],
                        int(predits[i] == y_val[i])] + ["%.9g" % p for p in proba[i]])

    fin = datetime.datetime.now().astimezone().strftime("%Y-%m-%d %H:%M:%S %z")
    cfg = [
        "# PFA 07 - configuration de phase 2 (addendum 1.5)",
        "experience: %s" % exp,
        "architecture: %s" % campagne.EXPERIENCES[exp][0],
        "regime: %s" % a.regime,
        "description: %s" % reg["libelle"],
        "bras_augmentation: %s" % a.bras,
        "augmentation_effective: %s" % ablation.DESCRIPTIONS[a.bras],
        "autotest_augmentation: %s" % lignes[-1],
        "graine: %d" % g,
        "graine_lots_et_augmentations: %d" % (g + DECALAGE),
        "phase_1:",
        "  point_de_controle: %s" % os.path.relpath(source, R).replace(os.sep, "/"),
        "  sha256: %s" % empreinte,
        "phase_2:",
        "  optimiseur: Adam",
        "  taux: %.1e" % reg["taux"],
        "  perte: sparse_categorical_crossentropy",
        "  taille_lot: %d" % a.lot,
        "  epoques_max: %d" % reg["epoques"],
        "  arret_anticipe: patience %d sur macro_f1_val" % reg["patience"],
        "  epoques_effectuees: %d" % len(historique),
        "  epoque_retenue: %d" % suivi.epoque_retenue,
        "  parametres_entraines: %d" % n_app,
        "  parametres_total: %d" % modele.count_params(),
        "  batch_normalization: mode inference, parametres geles",
        "  couches_degelees: [%s]" % ", ".join(degelees),
        "precision: float32",
        "materiel: CPU (%s), %s" % (platform.machine(), platform.platform()),
        "donnees: train_S3 (%d images), val_S3 (%d images) ; tests NON OUVERTS"
        % (len(train), len(val)),
        "execution:",
        "  fin: %s" % fin,
        "  duree_secondes: %.1f" % duree,
        "  configuration: voir fiche_g%d.txt (lancer_config_S6.py)" % g,
    ]
    with open(os.path.join(dossier, "config_%s.yaml" % suff), "w", encoding="utf-8") as f:
        f.write("\n".join(cfg) + "\n")
    ligne = {"experience": exp, "regime": a.regime, "bras": a.bras, "graine": g,
             "macro_f1": "%.6f" % mf1, "epoques": len(historique),
             "epoque_retenue": suivi.epoque_retenue, "duree_s": "%.1f" % duree,
             "parametres_entraines": n_app, "sha256_phase1": empreinte,
             "sha256_modele": sha256(chemin_modele), "date": fin,
             **{"f1_%s" % c: "%.6f" % f1s[i] for i, c in enumerate(donnees.CLASSES)}}
    with open(chemin_res, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(ligne))
        w.writeheader()
        w.writerow(ligne)
    print("  termine : %d epoques, epoque retenue %d, %.1f min"
          % (len(historique), suivi.epoque_retenue, duree / 60.0), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
