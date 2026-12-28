# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Gel des decisions avant l'ouverture des tests
(protocole S3, section 5 : sceau_decisions.txt ; addendum 1.6).

Ecrit S7/annexes/modeles_geles_S7.csv (tous les modeles qui seront evalues, avec leur
empreinte) et S7/annexes/sceau_decisions.txt (decisions, T, tau, listes, scripts).
Les fichiers image des tests ne sont pas decodes : leurs octets sont compares au
manifeste S3 par leur empreinte SHA-256, et l'acces est inscrit au journal.

Refus :
  - si le fichier deploye n'est pas celui que designent les trois decisions ;
  - si E2 est retenue sans P95 mesure sur le telephone, inferieur ou egal a 200 ms. La mesure
    S7 du fichier est prise ; si elle manque, celle de S6 du meme reseau, et le sceau le dit ;
  - si le telephone n'a pas encore ete mesure (deploiement provisoire, lot manquant ou M1 hors
    tolerance pour le fichier deploye), sauf motif donne par --telephone-absent "..." : ce
    motif est alors inscrit dans le sceau ;
  - si un reglage fin ne part pas de la phase 1 presente sur le disque ;
  - si l'addendum 1.6 est deja scelle : on ne gele pas deux fois.

--repetition : memes controles, memes modeles et memes reglages que le gel, inscrits dans
resultats/S7/evaluation_repetition/ ; l'evaluation tourne alors sur des images de validation.

Usage (Python Windows) : python scripts/geler_S7.py [--repetition | --telephone-absent "motif"]
"""
import argparse
import csv
import datetime
import hashlib
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import analyse_S7 as an                                                     # lignee()

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(R, "S7", "annexes")
LOTS = {"lot60": 60, "val1083": 1083, "mosaiques": 24}                       # addendum 1.5, section 10
GRAINES = [42, 2025, 2026, 7, 1337]
NORME = {"E0": "e0", "E1": "brut", "E2": "brut", "E3": "brut", "E4": "v2"}
sha = lambda ch: hashlib.sha256(open(os.path.join(R, ch), "rb").read()).hexdigest()


def chemin(exp, regime, bras, g):
    f = "modele_%s_graine%d.keras" % (exp, g)
    if exp == "E0":
        return ("resultats/S6_determinisme/E0_F4_a/" if g == 42 else "resultats/S7/E0_F4/g%d/" % g) + f
    if regime == "S5":
        return "resultats/E1E4/" + f
    if bras.endswith("_carte"):                                             # COMPLEMENT_GPU_S7.md
        return "resultats/S7_GPU/%s_%s_%s/" % (exp, regime, bras[:-len("_carte")]) + f
    if regime == "G":
        return ("resultats/ablation_S6/%s/" % bras if exp == "E1" else "resultats/S7/phase1_%s_%s/g%d/" % (exp, bras, g)) + f
    return "resultats/S7/%s_%s_%s/" % (exp, regime, bras) + f


def p95_de_E2(modele):
    """(P95 de bout en bout en ms, origine de la mesure) : fichier du projet mesure en S7, sinon meme reseau mesure en S6."""
    lat = os.path.join(A, "latence_android_S7.json")
    p = (json.load(open(lat, encoding="utf-8")) if os.path.exists(lat) else {}).get(modele + "_fp32", {}).get("p95")
    if p is not None:
        return float(p), "Galaxy A17, S7, ce modele en FP32"
    c = os.path.join(A, "cout_architectures_S7.csv")
    p = {r["exp"]: r["total_p95_ms"] for r in csv.DictReader(open(c, encoding="utf-8"))}["E2"] if os.path.exists(c) else ""
    return (float(p), "Galaxy A17, S6, meme reseau a dos gele : memes operations, autres poids") if p else (None, "")


def telephone_mesure(dep):
    """Ce qui manque aux mesures du fichier deploye : trois lots complets, M1 dans la tolerance, au moins 300 temps mesures."""
    nom, manque = "%s_%s" % (dep["modele"], dep["variante"]), []
    ch = lambda f: os.path.join(A, f)
    lire = lambda f: [r for r in csv.DictReader(open(ch(f), encoding="utf-8")) if r["modele"] == nom] if os.path.exists(ch(f)) else []
    par = {r["lot"]: r for r in lire("parite_android_S7.csv")}
    for lot, n in LOTS.items():
        r = par.get(lot)
        if r is None or int(r["images"]) != n:
            manque.append("%s non mesure sur le lot %s (%d images)" % (nom, lot, n))
        elif r["m1_conforme"] != "1" and not dep.get("aucun_format_conforme"):
            manque.append("%s : M1 hors tolerance sur le lot %s" % (nom, lot))
        elif any(abs(float(r.get(k) or "inf") - dep[k]) > 1e-8 for k in ("temperature", "seuil")):
            manque.append("%s : bascules d'abstention du lot %s comptees avec un autre reglage ; relancer comparer_android_S7.py" % (nom, lot))
    if sum(int(r["mesures"]) for r in lire("latence_android_S7.csv") if r["lot"] == "lot60") < 300:
        manque.append("%s : moins de 300 temps mesures sur le lot de 60 images" % nom)
    return manque


def controler(dec, dep, motif):
    """Le fichier deploye est-il bien celui que designent les decisions ? Renvoie les lignes a inscrire dans le sceau."""
    arch, reg, bras = (dec[k]["choix"] for k in ("architecture", "regime", "bras"))
    attendu = "%s_%s_%s_g42" % (arch, reg, bras)
    if dep["modele"] != attendu:
        raise SystemExit("GEL REFUSE : le fichier deploye vient de %s, les decisions designent %s. Relancer export et calibration." % (dep["modele"], attendu))
    if dep.get("provisoire") and not motif:
        raise SystemExit("GEL REFUSE : le fichier deploye n'a pas ete mesure sur le telephone (deploiement provisoire).")
    manque = telephone_mesure(dep)
    if manque and not motif:
        raise SystemExit("GEL REFUSE, mesures du telephone incompletes :\n   " + "\n   ".join(manque))
    c = os.path.join(A, "seuil_controle_S7.json")
    sc = json.load(open(c, encoding="utf-8")) if os.path.exists(c) else {}
    if any(sc.get(a) != dep[b] for a, b in (("sha256", "sha256"), ("temperature", "temperature"), ("seuil_livre", "seuil"))):
        raise SystemExit("GEL REFUSE : seuil_controle_S7.json absent ou calcule pour un autre reglage ; relancer seuil_controle_S7.py, deux etapes.")
    lignes = ["   seuil controle %s   (%s, sur la validation degradee ; descriptif, jamais installe)" % (sc["seuil_controle"], sc["regle"]),
              "   telephone     %s" % ("mesures faites sur les trois lots, voir parite_android_S7.csv et latence_android_S7.csv" if not manque
                                       else "MESURES INCOMPLETES ; motif declare : " + motif)] + ["                 " + m for m in manque]
    if arch == "E2":
        p95, origine = p95_de_E2(attendu)
        if p95 is None:
            raise SystemExit("GEL REFUSE : E2 n'est admise que si son P95 de bout en bout mesure est <= 200 ms ; mesure absente.")
        if p95 > 200:
            raise SystemExit("GEL REFUSE : P95 de E2 = %.1f ms, au-dessus de 200 ms ; la regle 3 designe alors E1." % p95)
        lignes.append("   P95 de E2     %.2f ms, au plus 200 (%s)" % (p95, origine))
    return lignes


def images_du_manifeste():
    """Octets des images de test compares au manifeste S3 ; aucun decodage, aucune prediction."""
    sys.path.insert(0, os.path.join(R, "scripts"))
    import donnees
    lire = lambda c: list(csv.DictReader(open(os.path.join(R, c), encoding="utf-8-sig")))
    e = {r["id_image"]: r["sha256"] for r in lire("livrable3_annexes/manifest_S3.csv")}
    ids = [r["id_image"] for c in ("livrable3_annexes/test_interne_S3.csv", "livrable4_annexes/te_scene_complet_v1.0.csv") for r in lire(c)]
    faux = [i for i in ids if hashlib.sha256(open(donnees.chemin_image(R, i), "rb").read()).hexdigest() != e[i]]
    if len(ids) != 1083 + 492 or faux:
        raise SystemExit("GEL REFUSE : %d images de test different du manifeste S3 : %s" % (len(faux), faux[:5]))
    j = os.path.join(A, "journal_acces_jeux_verrouilles_S7.csv")
    with open(j, "a", newline="", encoding="utf-8") as f:
        csv.writer(f, lineterminator="\n").writerow([
            datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M"), "test_interne_S3 ; TE-scene v1.0", "geler_S7.py",
            "octets des 1575 fichiers, pour leur empreinte SHA-256 ; aucune image decodee", "non",
            "verifier avant le gel que ces fichiers sont ceux du manifeste S3"])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repetition", action="store_true")
    ap.add_argument("--telephone-absent", default="")
    a = ap.parse_args()
    rep = a.repetition
    if not rep and os.path.exists(os.path.join(A, "sceau_protocole_v1.6.txt")):
        raise SystemExit("GEL REFUSE : l'addendum 1.6 est deja scelle, on ne gele pas deux fois.")
    dj = os.path.join(A, "decisions_S7.json")
    dec = json.load(open(dj, encoding="utf-8")) if os.path.exists(dj) else {}
    reg, bras = dec["regime"]["choix"], dec["bras"]["choix"]           # la repetition evalue exactement la liste du gel
    D = os.path.join(R, "resultats", "S7", "evaluation_repetition") if rep else A
    if rep:                                                            # avec les memes reglages : les pieces du gel sont recopiees
        os.makedirs(D, exist_ok=True)
        for n in ("deploiement_S7.json", "seuil_controle_S7.json", "quantification_S7.csv"):
            shutil.copyfile(os.path.join(A, n), os.path.join(D, n))
    dep = json.load(open(os.path.join(D, "deploiement_S7.json"), encoding="utf-8"))
    constat = controler(dec, dep, a.telephone_absent)
    fam = [("E0", "", "")] + [(e, "S5", "geo_photo") for e in ("E1", "E2", "E3", "E4")]
    fam += [("E1", "G", b) for b in ("aucune", "geometrique", "geo_photo")]
    fam += [("E1", r, "aucune") for r in ("GP", "RB", "RC")]
    fam += [("E1", reg, b) for b in ("aucune", "geometrique", "geo_photo")]
    fam += [("E2", "G", bras), ("E2", reg, bras)]
    fini = lambda c: os.path.exists(os.path.join(R, os.path.dirname(c), os.path.basename(c).replace("modele_", "config_").replace(".keras", ".yaml")))
    # complement descriptif, s'il est termine : sur carte graphique (COMPLEMENT_GPU_S7.md). La repetition charge aussi ces reseaux,
    # et leurs lignes viennent apres le fichier deploye : un modele illisible ne doit pas arreter l'evaluation avant le critere principal
    carte = [(e, reg, bras + "_carte") for e in ("E1", "E2", "E3")]
    comp, apres = "", []
    if all(fini(chemin(*f, g)) for f in carte for g in GRAINES):
        apres = carte
        comp = "E1, E2 et E3, cinq graines chacune, entraines sur la carte graphique (COMPLEMENT_GPU_S7.md)"
    elif all(fini(chemin("E3", reg, bras, g)) for g in GRAINES):  # sinon E3 sur processeur (COMPLEMENT_E3_S7.md)
        fam.append(("E3", reg, bras))
        comp = "E3, cinq graines, sur processeur (COMPLEMENT_E3_S7.md)"
    else:
        finis = sum(fini(chemin(*f, g)) for f in carte for g in GRAINES)
        comp = "ABANDONNE : non termine au moment du gel (%d entrainements sur 15 sur la carte) ; H3 sera jugee sur les dos geles" % finis
    if comp:
        print("complement descriptif : " + comp)
    fam = list(dict.fromkeys(fam))
    faux = [x for e, r, b in fam + apres if e != "E0" and r in ("GP", "RB", "RC") for x in an.lignee(e, r, b)]
    if faux:
        raise SystemExit("GEL REFUSE, un reglage fin ne part pas de la phase 1 presente :\n   " + "\n   ".join(faux))
    lignes, manquants = [], []

    def famille(e, r, b):
        nom = "E0" if e == "E0" else "%s_%s_%s" % (e, r, b)
        for g in GRAINES:
            c = chemin(e, r, b, g)
            if not os.path.exists(os.path.join(R, c)) or not fini(c):   # config_*.yaml s'ecrit a la fin de l'entrainement
                manquants.append(c)
                continue
            p = e != "E0" and r != "S5" and not b.endswith("_carte") and ((e == "E1" and r in ("G", reg)) or (e == "E2" and r == reg))
            lignes.append(["%s_g%d" % (nom, g), nom, e, r, b, g, "keras", "", "", c, sha(c), NORME[e], int(p)])

    for x in fam:
        famille(*x)
    for v in ("fp32", "fp16", "dr8", "int8"):
        c = "exports/S7/%s_%s.tflite" % (dep["modele"], v)
        if os.path.exists(os.path.join(R, c)):
            lignes.append(["%s_%s" % (dep["modele"], v), "variante", "", reg, bras, 42, "tflite", v, dep["modele"], c, sha(c), dep["normalisation"], 0])
        else:
            manquants.append(c)
    if sha(dep["fichier"]) != dep["sha256"]:
        raise SystemExit("le fichier deploye a change")
    lignes.append(["deploye", "deploye", "", reg, bras, 42, "tflite", "", dep["modele"], dep["fichier"], dep["sha256"], dep["normalisation"], 1])
    for x in apres:
        famille(*x)
    if manquants:
        raise SystemExit("GEL IMPOSSIBLE, fichiers absents :\n  " + "\n  ".join(manquants))
    with open(os.path.join(D, "modeles_geles_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["modele", "famille", "exp", "regime", "bras", "graine", "type", "variante", "base", "chemin", "sha256",
                    "normalisation", "perturbe"])
        w.writerows(lignes)
    print("%d modeles ; absents : %d" % (len(lignes), len(manquants)))
    if rep:
        return 0
    images_du_manifeste()
    listes = ["livrable3_annexes/test_interne_S3.csv", "livrable4_annexes/te_scene_complet_v1.0.csv", "livrable4_annexes/te_scene_v1.2.csv",
              "S6/annexes/te_scene_v1.3.csv", "livrable5_annexes/te_crop_manifeste_v1.0_S5.csv", "S6/annexes/te_crop_manifeste_v1.3_S6.csv",
              "S7/annexes/grappes_te_scene_v1.3_S7.csv", "S7/annexes/photographies_multiples_te_scene_S7.csv",
              "livrable5_annexes/perimetre_ambigu_S5.csv", "livrable3_annexes/manifest_S3.csv", "S7/kit_rejeu/plantdoc_mapping.tsv"]
    L = ["PFA 07 - sceau_decisions.txt (protocole S3, section 5)", "=" * 78,
         "Ecrit le %s, AVANT toute ouverture d'un jeu de test." % datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"), "",
         "Decisions prises sur validation (S7/annexes/decisions_S7.json) :"]
    for k, v in dec.items():
        L.append("   %-13s %s" % (k, v["choix"]))
    L += ["   fichier       %s" % dep["fichier"], "   empreinte     %s" % dep["sha256"],
          "   temperature   %s" % dep["temperature"], "   seuil tau     %s   (%s)" % (dep["seuil"], dep["regle_seuil"]),
          *constat, "   complement    %s" % comp,
          "   images        1083 fichiers du test interne et 492 de TE-scene v1.0, identiques au manifeste S3 (SHA-256)", "",
          "%d modeles geles : modeles_geles_S7.csv  %s" % (len(lignes), sha("S7/annexes/modeles_geles_S7.csv")), "", "Listes des jeux de test :"]
    L += ["   %s  %s" % (sha(x), x) for x in listes]
    L += ["", "Programmes :"] + ["   %s  %s" % (sha("scripts/" + x), "scripts/" + x) for x in (
        "evaluation_finale_S7.py", "analyse_finale_S7.py", "perturbations_S7.py", "calibration_S7.py", "seuil_controle_S7.py", "analyse_S7.py", "exporter_litert_S7.py",
        "lancer_config_S6.py", "donnees.py")]
    L += ["", "Critere principal : macro-F1 du fichier deploye sur TE-scene v1.3, IC a 95 % par scenes."]
    open(os.path.join(A, "sceau_decisions.txt"), "w", encoding="utf-8", newline="\n").write("\n".join(L) + "\n")
    print("\n".join(L))
    return 0


if __name__ == "__main__":
    sys.exit(main())
