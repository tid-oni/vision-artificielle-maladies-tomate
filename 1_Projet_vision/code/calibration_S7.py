# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Calibration, abstention et choix du fichier deploye
(addendum 1.5, sections 7 a 9). Validation seulement.

  1. Temperature : un parametre T sur log(p), NLL minimale ; validation croisee a
     5 plis par groupes de feuilles, stratifiee par classe, graine 2026.
  2. Abstention : plus petit tau tel que la borne superieure de Clopper-Pearson
     (unilaterale, 95 %) du risque accepte soit <= 2 %, que le risque accepte de
     chaque classe vraie soit <= 5 % et que la couverture soit >= 70 % ; replis
     declares, dans l'ordre.
  3. Quantification : plus petit fichier conforme a toutes les tolerances.
Les estimations hors pli reajustent T ET tau sur quatre plis.

Usage (Python Windows, numpy et scipy) :
  python scripts/calibration_S7.py --nom E1_RB_aucune_g42 --exp E1 --regime RB --bras aucune \
         [--p95 S7/annexes/latence_android_S7.json]
Sorties : S7/annexes/calibration_S7.txt, abstention_S7.csv, fiabilite_S7.csv,
          quantification_S7.csv, deploiement_S7.json
"""
import argparse
import csv
import json
import os
import sys

import numpy as np
from scipy.optimize import minimize_scalar
from scipy.stats import beta

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import analyse_S7 as an  # noqa: E402

R, A, CL, Y, GRP, K = an.R, an.A, an.CLASSES, an.Y, an.GRP, an.K
Q, AB, CAL = an.PARAM["quantification"], an.PARAM["abstention"], an.PARAM["calibration"]
VARIANTES = ("fp32", "fp16", "dr8", "int8")


def calibrer(P, T):
    z = np.log(np.maximum(P, 1e-12)) / T
    z = np.exp(z - z.max(1, keepdims=True))
    return z / z.sum(1, keepdims=True)


def nll(P, y):
    return float(-np.log(np.maximum(P[np.arange(len(y)), y], 1e-12)).mean())


def ajuster_T(P, y):
    r = minimize_scalar(lambda u: nll(calibrer(P, np.exp(u)), y), bounds=(np.log(0.05), np.log(10)),
                        method="bounded", options={"xatol": 1e-7})
    return float(np.exp(r.x))


def brier(P, y):
    return float(((P - np.eye(K)[y]) ** 2).sum(1).mean())


def fiabilite(P, y, m=15):
    c, ok = P.max(1), P.argmax(1) == y
    b = np.minimum((c * m).astype(int), m - 1)
    return [(k / m, (k + 1) / m, int((b == k).sum()), float(c[b == k].mean()) if (b == k).any() else None,
             float(ok[b == k].mean()) if (b == k).any() else None) for k in range(m)]


def ece(P, y):
    f = fiabilite(P, y)
    return sum(n * abs(c - a) for _x, _z, n, c, a in f if n) / len(y)


def cp(k, n, q=0.95):
    return 1.0 if n == 0 or k >= n else float(beta.ppf(q, k + 1, n - k))


def plis():
    """5 plis : les groupes de feuilles sont repartis classe par classe (graine 2026)."""
    rng = np.random.default_rng(CAL["validation_croisee"]["graine"])
    classe = {g: int(np.bincount(Y[GRP == g]).argmax()) for g in range(an.NG)}
    pli = np.zeros(an.NG, int)
    for c in range(K):
        gs = np.array([g for g in range(an.NG) if classe[g] == c])
        for i, g in enumerate(rng.permutation(gs)):
            pli[g] = i % CAL["validation_croisee"]["plis"]
    return pli[GRP]


def regle_tau(P, y):
    """Renvoie (tau, nom de la regle appliquee).

    Toute valeur entre la plus petite confiance acceptee et la confiance juste en
    dessous accepte exactement les memes images. On prend le milieu : un seuil egal
    a la confiance d'une image basculerait au moindre ecart numerique. Si toutes les
    images sont acceptees, la borne basse est 1/5 : le maximum de cinq probabilites
    ne peut pas descendre plus bas."""
    c, ok = P.max(1), P.argmax(1) == y
    ordre = np.sort(np.unique(c))
    n = len(y)
    cmin, rg, rc = AB["couverture_min"], AB["risque_global_max"], AB["risque_par_classe_vraie_max"]
    def etat(t):
        a = c >= t
        na, ka = int(a.sum()), int((a & ~ok).sum())
        parc = max((float((a & ~ok & (y == q)).sum()) / max(1, int((a & (y == q)).sum())) for q in range(K)))
        return na / n, ka / max(1, na), cp(ka, na), parc
    E = [(t,) + etat(t) for t in ordre]
    regles = [("regle principale", lambda e: e[3] <= rg and e[4] <= rc),
              (AB["replis_declares"][0], lambda e: e[3] <= rg),
              (AB["replis_declares"][1], lambda e: e[2] <= rg)]
    def milieu(t):
        i = int(np.searchsorted(ordre, t))
        return float(((ordre[i - 1] if i else 1.0 / K) + t) / 2)
    for nom, f in regles:
        for e in E:
            if e[1] >= cmin and f(e):
                return milieu(e[0]), nom
    return milieu(max(e[0] for e in E if e[1] >= cmin)), AB["replis_declares"][2]


def lire_npz(nom, v):
    P = np.load(os.path.join(R, "resultats", "S7", "exports", "%s_%s_val.npz" % (nom, v)))["p"]
    return P.astype(np.float64)


def bilan(P, y, tau):
    """couverture et risque : global, par classe vraie, par classe predite"""
    a, p = P.max(1) >= tau, P.argmax(1)
    f = [("global", "", len(y), int(a.sum()), int((a & (p != y)).sum()))]
    for k in range(K):
        m = y == k
        f.append(("classe vraie", CL[k], int(m.sum()), int((a & m).sum()), int((a & m & (p != y)).sum())))
    for k in range(K):
        m = p == k
        f.append(("classe predite", CL[k], int(m.sum()), int((a & m).sum()), int((a & m & (p != y)).sum())))
    return f


def hors_pli(P, y, pli, avec_T):
    """T et tau ajustes sur quatre plis, appliques au cinquieme."""
    C, acc, taus, Ts = np.zeros_like(P), np.zeros(len(y), bool), [], []
    for f in range(pli.max() + 1):
        tr, te = pli != f, pli == f
        T = ajuster_T(P[tr], y[tr]) if avec_T else 1.0
        C[te] = calibrer(P[te], T)
        t, _r = regle_tau(calibrer(P[tr], T), y[tr])
        acc[te] = C[te].max(1) >= t
        taus.append(t)
        Ts.append(T)
    return C, acc, taus, Ts


def ligne_risque(nom, y, p, a):
    k, n = int((a & (p != y)).sum()), int(a.sum())
    return "   %-26s couverture %5.1f %%  risque accepte %2d/%d = %.2f %%  (borne 95 %% : %.2f %%)" % (
        nom, 100 * a.mean(), k, n, 100.0 * k / max(1, n), 100 * cp(k, n))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--nom", required=True)
    ap.add_argument("--exp", required=True)
    ap.add_argument("--regime", required=True)
    ap.add_argument("--bras", required=True)
    ap.add_argument("--p95", help="S7/annexes/latence_android_S7.json, mesures du telephone")
    ap.add_argument("--sortie", default=os.path.join("S7", "annexes"), help="dossier de sortie (repetition a blanc)")
    a = ap.parse_args()
    D = os.path.join(R, a.sortie)
    os.makedirs(D, exist_ok=True)
    pli = plis()
    L = ["PFA 07 - Jalon S7 - Calibration, abstention, quantification du modele %s" % a.nom, "=" * 78,
         "Validation : 1083 images, 971 groupes. Regles : addendum 1.5, sections 7 a 9.", ""]

    # 1. calibration, fichier fp32 puis cinq graines (Keras)
    P0 = lire_npz(a.nom, "fp32")
    C0, _acc, _t, Ts = hors_pli(P0, Y, pli, True)
    T = ajuster_T(P0, Y)
    adopte = nll(C0, Y) < nll(P0, Y)
    L += ["1. Temperature (fichier fp32)",
          "   T par pli : %s ; T sur toute la validation : %.4f" % (" ".join("%.3f" % t for t in Ts), T),
          "   %-26s %8s %8s %8s" % ("", "NLL", "Brier", "ECE"),
          "   %-26s %8.4f %8.4f %8.4f" % ("brut", nll(P0, Y), brier(P0, Y), ece(P0, Y)),
          "   %-26s %8.4f %8.4f %8.4f" % ("calibre, hors pli", nll(C0, Y), brier(C0, Y), ece(C0, Y)),
          "   -> T %s (critere : la NLL hors pli doit diminuer)" % ("adopte" if adopte else "non adopte, T = 1")]
    with open(os.path.join(D, "fiabilite_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["etat", "de", "a", "effectif", "confiance_moyenne", "exactitude"])
        for etat, P in (("brut", P0), ("calibre hors pli", C0)):
            for x in fiabilite(P, Y):
                w.writerow([etat, "%.4f" % x[0], "%.4f" % x[1], x[2]] + ["" if v is None else "%.4f" % v for v in x[3:]])
    L += ["", "   Cinq graines (sorties Keras) : T sur toute la validation, NLL brute -> hors pli"]
    seeds = {}
    for g in an.GRAINES:
        _p, P = an.predictions(a.exp, a.regime, a.bras, g)
        P = P / P.sum(1, keepdims=True)
        C, acc, _t, _T = hors_pli(P, Y, pli, True)
        seeds[g] = (P.argmax(1), acc)
        L.append("   graine %-5d T %.4f   NLL %.4f -> %.4f   ECE %.4f -> %.4f" % (
            g, ajuster_T(P, Y), nll(P, Y), nll(C, Y), ece(P, Y), ece(C, Y)))

    # 2. abstention, hors pli puis valeur finale, pour chaque variante
    L += ["", "2. Abstention hors pli (T et tau ajustes sur quatre plis)"]
    _C, acc0, taus, _ = hors_pli(P0, Y, pli, adopte)
    L.append(ligne_risque("fichier exporte (graine 42)", Y, P0.argmax(1), acc0))
    for g, (p, acc) in seeds.items():
        L.append(ligne_risque("graine %d" % g, Y, p, acc))
    couv = np.array([acc.mean() for _p, acc in seeds.values()])
    ris = np.array([(acc & (p != Y)).sum() / acc.sum() for p, acc in seeds.values()])
    L.append("   moyenne des cinq graines   couverture %5.1f %%  risque accepte %.2f %%" % (100 * couv.mean(), 100 * ris.mean()))

    # 3. quantification
    tol = Q["tolerances"]
    p95 = {}
    if a.p95:
        j = json.load(open(os.path.join(R, a.p95), encoding="utf-8"))
        p95 = {v: j["%s_%s" % (a.nom, v)]["p95"] for v in VARIANTES if "%s_%s" % (a.nom, v) in j}
        p95["m1"] = {v: j["m1"]["%s_%s" % (a.nom, v)] for v in p95}
    info = {r["variante"]: r for r in csv.DictReader(open(os.path.join(A, "exports_S7_%s.csv" % a.nom), encoding="utf-8"))}
    Tref = T if adopte else 1.0
    Cref = calibrer(P0, Tref)
    tau_ref, regle_ref = regle_tau(Cref, Y)
    f1 = lambda P: float(an.f1_depuis_confusions(np.bincount(Y * K + P.argmax(1), minlength=K * K)))
    L += ["", "3. Quantification, contre fp32 (T %.4f et tau %.4f du fp32)" % (Tref, tau_ref),
          "   %-6s %10s %9s %9s %8s %9s %10s %9s  %s" % ("", "octets", "macro-F1", "perte", "accord", "bascules",
                                                        "P95 (ms)", "x fp32", "conforme")]
    lignes, candidats = [], []
    for v in VARIANTES:
        P = lire_npz(a.nom, v)
        C = calibrer(P, Tref)
        perte, accord = f1(P0) - f1(P), float((P.argmax(1) == P0.argmax(1)).mean())
        basc = float(((C.max(1) >= tau_ref) != (Cref.max(1) >= tau_ref)).mean())
        rel = p95[v] / p95["fp32"] if v in p95 and "fp32" in p95 else None
        hors_tel = perte <= tol["perte_macro_f1_max"] and accord >= tol["accord_decisions_min"] and basc <= tol["bascules_abstention_max"]
        m1 = p95.get("m1", {}).get(v)
        tel = None if rel is None or m1 is None else bool(rel <= tol["p95_relatif_max"] and m1["ok"])
        verdict = "NON" if not hors_tel or tel is False else ("oui" if tel else "PC oui, telephone a mesurer")
        lignes.append([v, info[v]["octets"], "%.6f" % f1(P), "%.6f" % perte, "%.6f" % accord, "%.6f" % basc,
                       "" if v not in p95 else "%.2f" % p95[v], "" if rel is None else "%.3f" % rel, verdict, info[v]["sha256"]])
        L.append("   %-6s %10s %9.4f %+9.4f %7.2f%% %8.2f%% %10s %9s  %s" % (
            v, info[v]["octets"], f1(P), perte, 100 * accord, 100 * basc, lignes[-1][6] or "-", lignes[-1][7] or "-", verdict))
        if hors_tel and tel is not False:
            candidats.append((int(info[v]["octets"]), v, tel))
    aucun = not candidats
    if aucun:                                                          # regle 9 : "sinon FP32", dit tel quel ; le telephone a ete mesure
        L.append("   AUCUN format ne respecte les tolerances : le FP32 est deploye, et c'est declare")
        candidats.append((int(info["fp32"]["octets"]), "fp32", True))
    octets, choix, tel = min(candidats)
    L.append("   -> %s : %s (%d octets)%s" % ("fichier deploye, faute de format conforme" if aucun else "plus petit fichier conforme", choix, octets, "" if tel else
             " ; PROVISOIRE tant que le telephone n'est pas mesure"))
    with open(os.path.join(D, "quantification_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["variante", "octets", "macro_f1_val", "perte", "accord", "bascules", "p95_ms", "p95_relatif", "conforme", "sha256"])
        w.writerows(lignes)

    # 4. ajustement final sur le fichier deploye
    P = lire_npz(a.nom, choix)
    Tf = ajuster_T(P, Y)
    Ch, acch, _x, _z = hors_pli(P, Y, pli, True)
    if nll(Ch, Y) >= nll(P, Y):
        Tf = 1.0
    tau, regle = regle_tau(calibrer(P, Tf), Y)
    _C, acch, taus, _z = hors_pli(P, Y, pli, Tf != 1.0)
    C = calibrer(P, Tf)
    L += ["", "4. Reglage final, sur les sorties du fichier deploye (%s)" % choix,
          "   T = %.6f ; tau = %.6f ; regle : %s" % (Tf, tau, regle),
          "   tau par pli : %s" % " ".join("%.4f" % t for t in taus),
          ligne_risque("ajustement (meme donnees)", Y, P.argmax(1), C.max(1) >= tau),
          ligne_risque("hors pli", Y, P.argmax(1), acch), "",
          "   Hors pli, par classe :"]
    p = P.argmax(1)
    out = []
    for mesure, masque in (("ajustement", C.max(1) >= tau), ("hors pli", acch)):
        for type_, nomc, sel in [("global", "", np.ones(len(Y), bool))] + [("classe vraie", CL[k], Y == k) for k in range(K)] \
                + [("classe predite", CL[k], p == k) for k in range(K)]:
            n, na, ka = int(sel.sum()), int((sel & masque).sum()), int((sel & masque & (p != Y)).sum())
            out.append([mesure, type_, nomc, n, na, ka, "%.4f" % (na / max(1, n)), "%.4f" % (ka / max(1, na)), "%.4f" % cp(ka, na)])
            if mesure == "hors pli" and type_ != "global":
                L.append("   %-15s %-14s couverture %5.1f %%   risque accepte %2d/%-4d = %5.2f %%" % (
                    type_, nomc, 100.0 * na / max(1, n), ka, na, 100.0 * ka / max(1, na)))
    with open(os.path.join(D, "abstention_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["estimation", "type", "classe", "images", "acceptees", "erreurs_acceptees", "couverture", "risque", "borne_sup_95"])
        w.writerows(out)
    conf = C.max(1)
    top2 = np.sort(C, 1)
    marge = top2[:, -1] - top2[:, -2]
    L += ["", "   Stabilite numerique : si toutes les probabilites bougent de moins de eps, une decision",
          "   ne change que si la marge entre les deux premieres classes est <= 2 eps, et une abstention",
          "   que si |confiance - tau| <= eps. Images de validation concernees :"]
    for e in (1e-4, 1e-3, 0.01, 0.02):
        L.append("   eps %-6g  marge <= 2 eps : %3d   |confiance - tau| <= eps : %3d" % (
            e, int((marge <= 2 * e).sum()), int((np.abs(conf - tau) <= e).sum())))
    norm = {"E0": "e0", "E1": "brut", "E2": "brut", "E3": "brut", "E4": "v2"}[a.exp]
    archi = {"E1": "MobileNetV3-Small", "E2": "MobileNetV3-Large"}[a.exp]
    k, n = int((acch & (p != Y)).sum()), int(acch.sum())
    fr = lambda x, d: ("%.*f" % (d, x)).replace(".", ",")
    dep = {"modele": a.nom, "variante": choix, "fichier": "exports/S7/%s_%s.tflite" % (a.nom, choix), "octets": octets,
           "sha256": info[choix]["sha256"], "normalisation": norm, "temperature": round(Tf, 6), "seuil": round(tau, 6),
           "regle_seuil": regle, "macro_f1_validation": round(f1(P), 6), "provisoire": not bool(tel), "aucun_format_conforme": aucun,
           "commande_calibration": "--nom %s --exp %s --regime %s --bras %s%s" % (a.nom, a.exp, a.regime, a.bras, " --p95 " + a.p95.replace(os.sep, "/") if a.p95 else ""),
           "description_app": "Réseau %s, adapté à cinq classes de feuilles de tomate, exécuté sur le téléphone (LiteRT, %s Mo).\n"
           "Sur 1 083 photos de laboratoire de validation, jamais vues à l'entraînement : macro-F1 %s ; l'application répond dans %s %% des cas "
           "et se trompe dans %s %% de ses réponses.\nSur des photos prises au champ, attendez-vous à des résultats plus faibles.\n"
           "Empreinte du modèle : %s." % (archi, fr(octets / 1e6, 1), fr(f1(P), 3), fr(100 * acch.mean(), 0), fr(100.0 * k / n, 1),
                                         info[choix]["sha256"][:16])}
    with open(os.path.join(D, "deploiement_S7.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(dep, f, ensure_ascii=False, indent=1)
        f.write("\n")
    texte = "\n".join(L) + "\n"
    open(os.path.join(D, "calibration_S7.txt"), "w", encoding="utf-8", newline="\n").write(texte)
    print(texte)
    return 0


if __name__ == "__main__":
    sys.exit(main())
