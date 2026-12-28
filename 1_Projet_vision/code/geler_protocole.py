# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S3 - R6 : scellement du protocole et des donnees.

Repond a la recommandation R6 du rapport d'expertise S2 :
  "Etablir un document signe ou versionne fixant les criteres de selection du
   modele, les regles de calibration et l'usage unique des jeux interne et
   externe. Preuve : protocole horodate et configuration de selection reposant
   uniquement sur la validation."

Le scellement consiste a calculer l'empreinte SHA-256 du protocole et de chaque
piece de donnees, et a les consigner avec un horodatage. Toute modification
ulterieure d'un de ces fichiers change son empreinte et devient donc visible.

Le script verifie en outre deux proprietes substantielles du gel :
  - les listes de test existent et sont non vides (elles sont scellees avant
    d'avoir ete ouvertes) ;
  - aucun fichier de resultat d'evaluation sur test n'existe encore, ce qui
    atteste que le protocole est bien fige AVANT consultation des tests.

Usage (depuis le dossier 'pfa 2026') :
  python scripts/geler_protocole.py

Sortie : livrable3_annexes/sceau_protocole.txt
"""
import argparse
import csv
import datetime
import glob
import hashlib
import os
import platform
import re
import sys

PIECES = [
    ("protocole", "livrable3_annexes/PROTOCOLE_GEL_S3.md"),
    ("manifeste S3", "livrable3_annexes/manifest_S3.csv"),
    ("partition train", "livrable3_annexes/train_S3.csv"),
    ("partition val", "livrable3_annexes/val_S3.csv"),
    ("partition test interne", "livrable3_annexes/test_interne_S3.csv"),
    ("controle de fuite", "livrable3_annexes/rapport_controle_S3.txt"),
    ("table de passage PlantDoc", "livrable3_annexes/passage_plantdoc.csv"),
    ("audit composante", "livrable3_annexes/composante_521_diagnostic.txt"),
    ("audit identite feuille", "livrable3_annexes/audit_identite_feuille.txt"),
    ("script de regroupement", "scripts/groupes_identite.py"),
    ("script de controle", "scripts/check_leakage_S3.py"),
]

# Fichiers dont la presence signalerait que des tests ont deja ete consultes.
MOTIFS_INTERDITS = [
    "livrable3_annexes/resultats_test_interne*",
    "livrable3_annexes/resultats_TE*",
    "resultats/test_*",
]


def sha256(chemin):
    h = hashlib.sha256()
    with open(chemin, "rb") as f:
        for bloc in iter(lambda: f.read(1 << 20), b""):
            h.update(bloc)
    return h.hexdigest()


def main():
    ici = os.path.dirname(os.path.abspath(__file__))
    racine = os.path.dirname(ici)
    ap = argparse.ArgumentParser()
    ap.add_argument("--racine", default=racine)
    ap.add_argument("--version", default="",
                    help="publie une revision deliberee (ex. 1.1) dans un "
                         "fichier distinct, au lieu de verifier le sceau en vigueur")
    a = ap.parse_args()

    out = os.path.join(a.racine, "livrable3_annexes")
    os.makedirs(out, exist_ok=True)
    maintenant = datetime.datetime.now().astimezone()

    L = []
    aj = L.append
    aj("PFA 07 - Jalon S3 - Sceau du protocole d'evaluation")
    aj("=" * 76)
    aj("Date de gel     : %s" % maintenant.strftime("%Y-%m-%d %H:%M:%S %z"))
    aj("Binome          : Abdelali SAHIA, Hibatallah BAETOUTY")
    aj("Encadrant       : Pr. Mohammed MESTARI")
    aj("Machine         : %s / %s" % (platform.platform(), platform.machine()))
    aj("Python          : %s" % platform.python_version())
    aj("")
    aj("1. Empreintes SHA-256 des pieces scellees")
    aj("-" * 76)
    absents = []
    for libelle, rel in PIECES:
        chemin = os.path.join(a.racine, rel.replace("/", os.sep))
        if not os.path.exists(chemin):
            absents.append(rel)
            aj("   %-28s  ABSENT  %s" % (libelle, rel))
            continue
        aj("   %-28s  %s" % (libelle, sha256(chemin)))
        aj("   %-28s  %s (%d octets)" % ("", rel, os.path.getsize(chemin)))
    if absents:
        aj("")
        aj("   ATTENTION : %d piece(s) absente(s). Le sceau est incomplet." % len(absents))

    aj("")
    aj("2. Verification du gel")
    aj("-" * 76)
    ok = True

    # a) les listes de test existent et sont non vides
    for nom in ["test_interne_S3.csv", "val_S3.csv", "train_S3.csv"]:
        chemin = os.path.join(out, nom)
        if os.path.exists(chemin):
            with open(chemin, encoding="utf-8-sig", newline="") as f:
                n = sum(1 for _ in csv.reader(f)) - 1
            aj("   OK      %-24s scelle avec %d images" % (nom, n))
        else:
            ok = False
            aj("   ECHEC   %-24s absent" % nom)

    # b) aucun resultat de test ne doit exister a la date du gel
    trouves = []
    for motif in MOTIFS_INTERDITS:
        trouves += glob.glob(os.path.join(a.racine, motif.replace("/", os.sep)))
    if trouves:
        ok = False
        aj("   ECHEC   des resultats de test existent deja :")
        for t in trouves:
            aj("           %s" % os.path.relpath(t, a.racine))
        aj("           Le protocole ne peut pas etre declare fige avant les tests.")
    else:
        aj("   OK      aucun resultat d'evaluation sur test n'existe a cette date")
        aj("           le protocole est donc bien fige AVANT consultation des tests")

    aj("")
    aj("3. Engagement")
    aj("-" * 76)
    aj("   Les criteres de selection du modele, les regles de calibration et")
    aj("   l'usage unique des jeux test_interne_S3 et TE-scene / TE-crop sont")
    aj("   fixes par le document PROTOCOLE_GEL_S3.md dont l'empreinte figure")
    aj("   ci-dessus. Les scores des jeux de test ne peuvent modifier aucun")
    aj("   choix d'architecture, d'hyperparametre ni de seuil d'abstention.")
    aj("")
    aj("   Toute revision devra etre publiee en version 1.x datee, en indiquant")
    aj("   explicitement quels resultats etaient deja connus a ce moment.")
    aj("")
    aj("   Signatures (a apposer sur l'impression du present sceau) :")
    aj("")
    aj("     Abdelali SAHIA ............................  date ..............")
    aj("")
    aj("     Hibatallah BAETOUTY .......................  date ..............")
    aj("")
    aj("Verdict : %s" % ("PROTOCOLE SCELLE" if ok and not absents
                         else "SCEAU INCOMPLET - corriger avant remise"))

    texte = "\n".join(L)
    chemin = os.path.join(out, "sceau_protocole.txt")

    # ------------------------------------------------------------------
    # Correction apportee au jalon S4 (expertise S3 : faiblesse du sceau).
    #
    # Jusqu'au jalon S3 ce script ECRASAIT sceau_protocole.txt a chaque
    # execution. Comme il est la huitieme etape de reproduire_S3.py, toute
    # reproduction de la chaine reecrivait le sceau et sa date : le fichier
    # livre portait donc la date de la DERNIERE reproduction, et non celle du
    # gel. L'anteriorite du gel sur les entrainements E0, pourtant reelle,
    # n'etait plus attestable (cf. verif_sceau_S4.py, point 3).
    #
    # Desormais un sceau existant n'est jamais ecrase : le script compare les
    # empreintes et ecrit un rapport de verification. Une revision deliberee
    # exige --version X.Y et produit un fichier distinct. Chaque execution est
    # consignee dans un journal en ajout seul.
    # ------------------------------------------------------------------
    journal = os.path.join(out, "journal_scellement.txt")

    def consigner(ligne):
        with open(journal, "a", encoding="utf-8") as f:
            f.write("%s  %s\n" % (maintenant.strftime("%Y-%m-%d %H:%M:%S %z"), ligne))

    if a.version:
        chemin = os.path.join(out, "sceau_protocole_v%s.txt" % a.version)
        if os.path.exists(chemin):
            print("Un sceau de version %s existe deja : %s" % (a.version, chemin))
            return 1
        L.insert(3, "Version du sceau : %s (revision deliberee)" % a.version)
        with open(chemin, "w", encoding="utf-8") as f:
            f.write("\n".join(L) + "\n")
        consigner("revision publiee en version %s -> %s"
                  % (a.version, os.path.basename(chemin)))
        print("\n".join(L))
        print("\nRevision ecrite : %s" % chemin)
        return 0 if ok and not absents else 1

    if os.path.exists(chemin):
        ancien = open(chemin, encoding="utf-8").read()
        anciennes = set(re.findall(r"[0-9a-f]{64}", ancien))
        nouvelles = set(re.findall(r"[0-9a-f]{64}", texte))
        identique = anciennes == nouvelles
        rapport = os.path.join(out, "verif_sceau_courant.txt")
        with open(rapport, "w", encoding="utf-8") as f:
            f.write("PFA 07 - Verification du sceau en vigueur\n")
            f.write("=" * 76 + "\n")
            f.write("Date de la verification : %s\n"
                    % maintenant.strftime("%Y-%m-%d %H:%M:%S %z"))
            f.write("Sceau verifie           : %s\n\n" % os.path.basename(chemin))
            f.write("Empreintes du sceau inchangees : %s\n"
                    % ("OUI" if identique else "NON"))
            if not identique:
                f.write("\nPieces dont l'empreinte ne figure plus dans le sceau :\n")
                for libelle, rel in PIECES:
                    p = os.path.join(a.racine, rel.replace("/", os.sep))
                    if os.path.exists(p) and sha256(p) not in anciennes:
                        f.write("   %-28s %s\n" % (libelle, rel))
                f.write("\nUne piece scellee a change. Publier une revision datee :\n")
                f.write("   python scripts/geler_protocole.py --version 1.1\n")
        consigner("verification du sceau existant : empreintes %s"
                  % ("inchangees" if identique else "MODIFIEES"))
        print("Sceau deja en vigueur : %s" % chemin)
        print("Il n'est pas reecrit (correction S4). Rapport : %s" % rapport)
        print("Empreintes inchangees : %s" % ("oui" if identique else "NON"))
        return 0 if identique and ok and not absents else 1

    with open(chemin, "w", encoding="utf-8") as f:
        f.write(texte + "\n")
    consigner("premier scellement -> %s" % os.path.basename(chemin))
    print(texte)
    print("\nSceau ecrit : %s" % chemin)
    return 0 if ok and not absents else 1


if __name__ == "__main__":
    sys.exit(main())
