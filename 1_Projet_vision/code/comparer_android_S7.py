# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Parite et latence sur le Galaxy A17 (addendum 1.5, section 10).

Tolerances inchangees depuis l'addendum 1.4 : M1 <= 1e-4 (entiers : 0,02) avec les memes
decisions ; M3 >= 95 % d'accord et ecart <= 0,10. Objectifs ajoutes : pixels decodes
identiques (M2a), tenseur 224 identique (M2b), aucune bascule d'abstention.

Le fichier deploye est juge avec sa temperature et son seuil (deploiement_S7.json) des qu'ils existent : ce programme tourne
donc deux fois, avant la calibration (il donne les P95 et M1) puis apres. Le lot te_scene, mesure apres l'ouverture des tests,
n'entre pas dans le bilan M1 dont depend le choix du format.

Usage (Python Windows) : python scripts/comparer_android_S7.py
                         essai : --mesures <dossier> --references <dossier> --modeles <liste.csv> --sortie <dossier>
Lit   S7/annexes/mesures_android/<lot>/ et resultats/S7/exports/reference_android_<lot>.npz
Ecrit S7/annexes/parite_android_S7.txt, .csv, latence_android_S7.csv, latence_android_S7.json
"""
import argparse
import csv
import json
import os
import sys

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
R = os.path.dirname(ICI)
A = os.path.join(R, "S7", "annexes")
lire = lambda *p: list(csv.DictReader(open(os.path.join(*p), encoding="utf-8")))
P5 = lambda l: np.array([[float(r["p%d" % k]) for k in range(5)] for r in l])


def calibrer(P, T):
    z = np.log(np.maximum(P, 1e-12)) / T
    z = np.exp(z - z.max(1, keepdims=True))
    return z / z.sum(1, keepdims=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mesures", default=os.path.join(A, "mesures_android"))
    ap.add_argument("--references", default=os.path.join(R, "resultats", "S7", "exports"))
    ap.add_argument("--modeles", default=os.path.join(A, "modeles_android_S7.csv"))
    ap.add_argument("--sortie", default=A)
    a = ap.parse_args()
    M, d = a.mesures, os.path.join(A, "deploiement_S7.json")
    dep = json.load(open(d, encoding="utf-8")) if os.path.samefile(a.sortie, A) and os.path.exists(d) else {}
    deploye = "%s_%s" % (dep["modele"], dep["variante"]) if dep and not dep.get("provisoire") else None
    par = json.load(open(os.path.join(A, "protocole_mesures_S7.json"), encoding="utf-8"))
    tol, tq = par["android"]["tolerances_inchangees"], par["quantification"]["tolerances"]
    modeles = {r["nom"]: r for r in lire(a.modeles)}
    entier = lambda l: all(os.path.exists(os.path.join(M, l, x)) for x in ("m2.csv", "memoire.csv", "TERMINE.txt"))
    lots = [l for l in ("lot60", "mosaiques", "val1083", "te_scene") if entier(l)]
    for l in ("lot60", "mosaiques", "val1083", "te_scene"):
        if os.path.isdir(os.path.join(M, l)) and l not in lots:
            print("ATTENTION : lot %s incomplet (mesure interrompue), non lu" % l)
    if not lots:
        print("[A EXECUTER] aucune mesure rapatriee")
        return 2
    app = {r["cle"]: r["valeur"] for r in lire(M, lots[0], "appareil.csv")}
    L = ["PFA 07 - Jalon S7 - Parite Android / PIL apres correction du redimensionnement", "=" * 78,
         "%s %s, Android %s (API %s), SoC %s ; LiteRT %s, 4 fils." % (
             app["fabricant"], app["modele"], app["android"], app["api"], app.get("soc", "?"), app["litert_runtime"]), ""]
    lignes, lat, res = [], [], {"m1": {}}
    for lot in lots:
        ref = lire(A, "reference_android_%s.csv" % lot)
        m2 = lire(M, lot, "m2.csv")
        assert [r["rang"] for r in ref] == [r["rang"] for r in m2]
        n = len(ref)
        da = sum(a["sha256_decode"] == b["sha256_decode_pil"] for a, b in zip(m2, ref))
        db = sum(a["sha256_tenseur"] == b["sha256_tenseur_pil"] for a, b in zip(m2, ref))
        do = sum(int(a["orientation"]) == (int(b["orientation"]) or 1) for a, b in zip(m2, ref))
        L += ["%s : %d images" % (lot, n), "-" * 78,
              "   M2a pixels decodes identiques a PIL : %d / %d ; orientation lue : %d / %d" % (da, n, do, n),
              "   M2b tenseur 224 identique a PIL     : %d / %d" % (db, n)]
        bin_ = os.path.join(M, lot, "android_uint8.bin")
        if db < n and os.path.exists(bin_):
            t = np.fromfile(bin_, np.uint8).reshape(n, -1).astype(int)
            q = np.fromfile(os.path.join(R, "outils", "android", "lots_S7", lot, "pil_uint8.bin"), np.uint8).reshape(n, -1).astype(int)
            L.append("       ecart absolu moyen %.4f, maximal %d (echelle 0-255)" % (np.abs(t - q).mean(), np.abs(t - q).max()))
        z = np.load(os.path.join(a.references, "reference_android_%s.npz" % lot))
        absents, cal = [], []
        if os.path.exists(os.path.join(M, lot, "noyaux.csv")):
            for t, g in sorted({r["noyaux"]: [x["modele"] for x in lire(M, lot, "noyaux.csv") if x["noyaux"] == r["noyaux"]] for r in lire(M, lot, "noyaux.csv")}.items()):
                L.append("   noyaux de calcul %s : %s" % (t, ", ".join(g)))
        L.append("   %-28s %10s %7s %10s %8s %9s %9s   %s" % ("modele", "M1 ecart", "accord", "M3 ecart", "accord", "bascules", "P95 (ms)", "verdict"))
        for nom, r in modeles.items():
            if not os.path.exists(os.path.join(M, lot, "m3_%s.csv" % nom)):
                absents.append(nom)
                continue
            if nom not in z.files:
                L.append("   %-28s mesure sur le telephone, mais sans sortie de reference du PC pour ce lot : non compare" % nom)
                continue
            Q = z[nom].astype(np.float64)
            T, tau = float(r["temperature"]), float(r["seuil"])
            m1, m3 = P5(lire(M, lot, "m1_%s.csv" % nom)), P5(lire(M, lot, "m3_%s.csv" % nom))
            e1, a1 = float(np.abs(m1 - Q).max()), float((m1.argmax(1) == Q.argmax(1)).mean())
            e3, a3 = float(np.abs(m3 - Q).max()), float((m3.argmax(1) == Q.argmax(1)).mean())
            l3 = lire(M, lot, "m3_%s.csv" % nom)
            conf, acc = np.array([float(x["confiance_calibree"]) for x in l3]), np.array([int(x["accepte"]) for x in l3])
            ici = calibrer(m3, T).max(1)                       # la calibration du telephone, refaite sur PC
            cal.append((float(np.abs(conf - ici).max()), int((acc != (ici >= tau)).sum())))
            if nom == deploye:                                 # reglage definitif, ajuste apres la mesure des P95
                T, tau = float(dep["temperature"]), float(dep["seuil"])
                acc = calibrer(m3, T).max(1) >= tau
            b = int((acc != (calibrer(Q, T).max(1) >= tau)).sum())
            t1 = tq["m1_entier"] if nom.endswith(("dr8", "int8")) else tol["M1_ecart_max"]
            ok1 = e1 <= t1 and a1 == 1.0
            ok3 = a3 >= tol["M3_accord_min"] and e3 <= tol["M3_ecart_max"]
            la = lire(M, lot, "latence_%s.csv" % nom)
            v = {c: np.array([float(x[c]) for x in la]) for c in ("decodage_ms", "redim_ms", "norm_ms", "inference_ms", "decision_ms", "total_ms")}
            p95 = float(np.percentile(v["total_ms"], 95))
            L.append("   %-28s %10.2e %6.1f%% %10.2e %7.1f%% %9d %9.2f   %s" % (
                nom, e1, 100 * a1, e3, 100 * a3, b, p95, "CONFORME" if ok1 and ok3 else "ECART : " + " ".join(x for x, y in (("M1", ok1), ("M3", ok3)) if not y)))
            lignes.append([lot, nom, n, da, db, "%.3e" % e1, "%.6f" % a1, "%.3e" % e3, "%.6f" % a3, b, int(ok1), int(ok3), "%.9f" % T, "%.9f" % tau])
            lat.append([lot, nom, len(la)] + ["%.3f" % f(v[c]) for c in v for f in (np.median, lambda x: np.percentile(x, 95))])
            if lot == "lot60":
                res[nom] = {"mediane": float(np.median(v["total_ms"])), "p95": p95, "inference_mediane": float(np.median(v["inference_ms"])),
                            "inference_p95": float(np.percentile(v["inference_ms"], 95))}
            if lot != "te_scene":
                res["m1"].setdefault(nom, {"ok": True})
                res["m1"][nom]["ok"] = bool(res["m1"][nom]["ok"] and ok1)
        if cal:
            L.append("   calibration calculee par le telephone, refaite sur PC : ecart maximal %.1e, %d decision d'abstention differente%s" % (
                max(x for x, _n in cal), sum(n for _x, n in cal), "" if sum(n for _x, n in cal) < 2 else "s"))
        if deploye and deploye not in absents:
            L.append("   bascules de %s : temperature et seuil du deploiement (T %.6f, tau %.6f)" % (deploye, dep["temperature"], dep["seuil"]))
        if absents:
            L.append("   non mesures sur ce lot : " + ", ".join(absents))
        mem = {r["etape"]: int(r["pss_ko"]) for r in lire(M, lot, "memoire.csv")}
        L += ["   memoire PSS de l'application de mesure, relevee en fin de passe : " + ", ".join("%s %.0f Mo" % (k.replace("pic_", ""), v / 1024) for k, v in mem.items()), ""]
        res.setdefault("memoire", {})[lot] = mem
    for nom, tete, l in (("parite_android_S7.csv", ["lot", "modele", "images", "decodages_identiques", "tenseurs_identiques", "m1_ecart_max", "m1_accord",
                                                   "m3_ecart_max", "m3_accord", "bascules_abstention", "m1_conforme", "m3_conforme", "temperature", "seuil"], lignes),
                         ("latence_android_S7.csv", ["lot", "modele", "mesures"] + ["%s_%s" % (c, s) for c in (
                             "decodage", "redimensionnement", "normalisation", "inference", "decision", "total") for s in ("mediane_ms", "p95_ms")], lat)):
        with open(os.path.join(a.sortie, nom), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, lineterminator="\n"); w.writerow(tete); w.writerows(l)
    json.dump(res, open(os.path.join(a.sortie, "latence_android_S7.json"), "w", encoding="utf-8"), indent=1)
    open(os.path.join(a.sortie, "parite_android_S7.txt"), "w", encoding="utf-8", newline="\n").write("\n".join(L) + "\n")
    print("\n".join(L))
    return 0


if __name__ == "__main__":
    sys.exit(main())
