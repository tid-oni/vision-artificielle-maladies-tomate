# -*- coding: utf-8 -*-
"""
PFA 07 - Pipeline complet de preparation des donnees (jalon S2).
Enchaine les quatre etapes dans l'ordre et s'arrete a la premiere erreur :

  1. audit_corpus.py   : manifeste, exclusions, effectifs
  2. dedup.py          : groupes pHash, partition 70/15/15, exclusions inter-corpus
  3. apply_revue.py    : application de la revue visuelle (si revue_visuelle.csv rempli)
  4. check_leakage.py  : controle final d'absence de fuite (verdict CONFORME attendu)

Usage (depuis le dossier 'pfa 2026') :
  python scripts/run_pipeline.py
Options : --racine <dossier pfa 2026> si lance d'ailleurs ; --sans-revue pour
s'arreter avant l'etape 3 (premiere execution, revue pas encore faite).

Le pipeline est deterministe (graine 2026) : le relancer sur les memes depots
redonne exactement les memes partitions et les memes chiffres.
"""
import argparse
import os
import subprocess
import sys

PV_COMMIT = "7f7ecc7e1eaca78107e3affe7cb5abd9427e139a"
PD_COMMIT = "5467f6012d78d1c446145d5f582da6096f852ae8"


def run(titre, args):
    print(f"\n===== {titre} =====")
    r = subprocess.run([sys.executable, "-I"] + args)
    if r.returncode != 0:
        sys.exit(f"ECHEC a l'etape : {titre} (code {r.returncode})")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--racine", default=None,
                    help="dossier 'pfa 2026' (par defaut : parent du dossier scripts)")
    ap.add_argument("--sans-revue", action="store_true",
                    help="ne pas appliquer revue_visuelle.csv (premiere execution)")
    a = ap.parse_args()

    scripts = os.path.dirname(os.path.abspath(__file__))
    racine = a.racine or os.path.dirname(scripts)
    data = os.path.join(racine, "data")
    out = os.path.join(racine, "livrable2_annexes")
    manifest = os.path.join(out, "manifest.csv")
    revue = os.path.join(out, "revue_visuelle.csv")

    run("1/4 Audit des corpus", [
        os.path.join(scripts, "audit_corpus.py"),
        "--plantvillage", os.path.join(data, "PlantVillage-Dataset"),
        "--plantdoc", os.path.join(data, "PlantDoc-tomato"),
        "--out", out,
        "--pv-commit", PV_COMMIT, "--pd-commit", PD_COMMIT,
        "--mapping", os.path.join(data, "PlantDoc-tomato", "mapping.tsv")])

    run("2/4 Deduplication et partitions", [
        os.path.join(scripts, "dedup.py"),
        "--manifest", manifest, "--out", out, "--seuil", "10", "--graine", "2026"])

    if a.sans_revue:
        print("\nEtape 3 sautee (--sans-revue) : remplir revue_visuelle.csv puis relancer.")
    elif os.path.exists(revue):
        run("3/4 Application de la revue visuelle", [
            os.path.join(scripts, "apply_revue.py"),
            "--manifest", manifest, "--revue", revue])
    else:
        print(f"\nEtape 3 sautee : {revue} introuvable.")

    run("4/4 Controle de fuite", [
        os.path.join(scripts, "check_leakage.py"),
        "--manifest", manifest, "--out", out, "--seuil", "10"])

    print("\nPipeline termine : voir rapport_controle.txt dans livrable2_annexes.")


if __name__ == "__main__":
    main()
