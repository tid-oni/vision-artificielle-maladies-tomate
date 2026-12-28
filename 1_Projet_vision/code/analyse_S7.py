# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Analyse des regimes, des bras et des architectures ; regles de
decision de l'addendum 1.5 (sections 4 a 6), appliquees telles qu'ecrites.

F = macro-F1 de validation ; R = indice de robustesse (moyenne des six moyennes de
famille). Intervalles : bootstrap hierarchique (graines puis groupes de feuilles),
5 000 tirages, graine 2026, memes tirages pour toutes les configurations.
Validation uniquement : aucun jeu de test n'est lu.

Usage (Python Windows ou conteneur ; numpy et scipy) :
  python scripts/analyse_S7.py --etape rejeux | retrospective | regime | bras | architecture
Sorties : S7/annexes/analyse_S7_<etape>.txt, contrastes_S7_<etape>.csv, decisions_S7.json
"""
import argparse
import csv
import hashlib
import json
import os
import re
import sys

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
R = os.path.dirname(ICI)
A = os.path.join(R, "S7", "annexes")
CLASSES = ["alternariose", "cladosporiose", "mildiou", "saine", "septoriose"]
PARAM = json.load(open(os.path.join(A, "protocole_mesures_S7.json"), encoding="utf-8"))
GRAINES = PARAM["graines"]
DELTA = PARAM["marge_pratique_delta"]
B = PARAM["bootstrap"]["tirages"]
FAMILLES = {f: v["niveaux"] for f, v in PARAM["robustesse"]["familles"].items()}
CONTEXTE = PARAM["robustesse"]["sensibilites_non_decisionnelles"]["contexte_telephone"]
K = 5
T975 = 2.7764451051977987      # Student, 4 degres de liberte

_val = list(csv.DictReader(open(os.path.join(R, "livrable3_annexes", "val_S3.csv"),
                                encoding="utf-8-sig")))
IDS = [r["id_image"] for r in _val]
Y = np.array([CLASSES.index(r["classe_harmonisee"]) for r in _val])
_g = {g: i for i, g in enumerate(sorted({r["groupe_id"] for r in _val}))}
GRP = np.array([_g[r["groupe_id"]] for r in _val])
NG = len(_g)
_rng = np.random.default_rng(PARAM["bootstrap"]["graine"])
S1 = _rng.integers(0, len(GRAINES), size=(B, len(GRAINES)))                 # niveau 1
W = _rng.multinomial(NG, np.full(NG, 1.0 / NG), size=B).astype(np.float32)   # niveau 2


def dossier(exp, regime, bras, g):
    if exp == "E0":
        return "resultats/S7/predictions_E0/%s" % regime
    if bras.endswith("_carte"):                       # entraine sur la carte graphique (COMPLEMENT_GPU_S7.md)
        return "resultats/S7_GPU/%s_%s_%s" % (exp, regime, bras[:-len("_carte")])
    if regime == "S5":
        return "resultats/E1E4"
    if regime == "G" and exp == "E1":
        return "resultats/ablation_S6/%s" % bras
    if regime == "G":
        return "resultats/S7/phase1_%s_%s/g%d" % (exp, bras, g)
    return "resultats/S7/%s_%s_%s" % (exp, regime, bras)


def lire_predictions(chemin):
    r = {l["id_image"]: l for l in csv.DictReader(open(os.path.join(R, chemin),
                                                       encoding="utf-8-sig"))}
    if set(r) != set(IDS):
        raise RuntimeError("identifiants inattendus : %s" % chemin)
    P = np.array([[float(r[i]["p_" + c]) for c in CLASSES] for i in IDS])
    p = np.array([CLASSES.index(r[i]["classe_predite"]) for i in IDS])
    return p, P


def predictions(exp, regime, bras, g):
    return lire_predictions("%s/predictions_%s_graine%d.csv" % (dossier(exp, regime, bras, g), exp, g))


def lignee(exp, regime, bras):
    """Reglage fin : la phase 1 dont part chaque graine est-elle terminee, et est-ce bien le fichier present ? Renvoie les ecarts."""
    faux = []
    for g in GRAINES if regime in ("GP", "RB", "RC") else ():
        fiche = os.path.join(R, dossier(exp, regime, bras, g), "config_%s_graine%d.yaml" % (exp, g))
        if not os.path.exists(fiche):
            faux.append("%s graine %d : fiche absente" % (exp, g))
            continue
        t = open(fiche, encoding="utf-8").read()
        src, h = (re.search(m, t).group(1) for m in (r"point_de_controle: (\S+)", r"sha256: ([0-9a-f]{64})"))
        if bras.endswith("_carte"):                   # resultats/S7_GPU etait monte a la place de resultats/S7
            src = src.replace("resultats/S7/", "resultats/S7_GPU/")
        src = os.path.join(R, src)
        if not os.path.exists(os.path.join(os.path.dirname(src), "config_%s_graine%d.yaml" % (exp, g))):
            faux.append("%s graine %d : phase 1 non terminee" % (exp, g))
        elif not os.path.exists(src) or hashlib.sha256(open(src, "rb").read()).hexdigest() != h:
            faux.append("%s graine %d : le fichier de phase 1 n'est pas celui dont part la phase 2" % (exp, g))
    return faux


def coherence(cfgs, L):
    """Le macro-F1 et la courbe de robustesse d'une configuration doivent venir du meme reseau."""
    L.append("   decisions differentes entre predictions d'entrainement et reference des courbes : %s" % (
        ", ".join("%s %d" % (c.nom, c.divergences_reference) for c in cfgs)))
    faux = ["%s : courbe d'un autre reseau (%d decisions differentes)" % (c.nom, c.divergences_reference) for c in cfgs if c.divergences_reference > 5]
    for c in cfgs:
        faux += lignee(*c.nom.split("_", 2))
    if faux:
        raise SystemExit("ARRET, aucune decision ecrite :\n   " + "\n   ".join(faux))


def sensibilites(choisir, choix, L):
    """Addendum 1.5, section 5 : la regle est relue avec les deux autres indices ; rien ne change, mais une inversion est dite."""
    s = {m: choisir(m) for m in ("R_contexte", "R_pire")}
    L.append("   lectures de sensibilite, sans effet sur le choix : poids telephone -> %s ; pire famille -> %s" % (s["R_contexte"], s["R_pire"]))
    for m, nom in (("R_contexte", "les poids telephone"), ("R_pire", "la pire famille")):
        if s[m] != choix:
            L.append("   A DIRE DANS LE RAPPORT : avec %s, la meme regle aurait retenu %s au lieu de %s." % (nom, s[m], choix))
    return s


def f1_depuis_confusions(m):
    """m : [..., 25] -> macro-F1 [...] ; classe absente et non predite : F1 = 0."""
    m = m.reshape(m.shape[:-1] + (K, K)).astype(np.float64)
    tp = np.einsum("...ii->...i", m)
    den = m.sum(-1) + m.sum(-2)
    return np.mean(np.where(den > 0, 2 * tp / np.where(den > 0, den, 1), 0.0), axis=-1)


def confusions_groupes(p):
    """p : [n] ou [c, n] classes predites -> [NG, c, 25]"""
    p = np.atleast_2d(p)
    M = np.zeros((NG, p.shape[0], K * K), np.float32)
    for c in range(p.shape[0]):
        np.add.at(M[:, c], (GRP, Y * K + p[c]), 1)
    return M


def tirages(p):
    """-> (macro-F1 ponctuels [c], macro-F1 bootstrap par groupes [B, c])"""
    M = confusions_groupes(p)
    c = M.shape[1]
    bt = np.zeros((B, c))
    plat = M.reshape(NG, -1)
    for d in range(0, B, 1000):
        bt[d:d + 1000] = f1_depuis_confusions((W[d:d + 1000] @ plat).reshape(-1, c, K * K))
    return f1_depuis_confusions(M.sum(0)), bt


class Config:
    """Une configuration : F et R par graine, ponctuels et reechantillonnes."""

    def __init__(self, exp, regime, bras, avec_R=True):
        self.nom = "%s_%s_%s" % (exp, regime, bras)
        self.v, self.t = {}, {}
        f = [tirages(predictions(exp, regime, bras, g)[0]) for g in GRAINES]
        self.v["F"] = np.array([x[0][0] for x in f])
        self.t["F"] = np.stack([x[1][:, 0] for x in f], 1)
        self.divergences_reference = None
        if not avec_R:
            return
        fam_v, fam_t, self.niveaux = [], [], []
        self.divergences_reference = 0
        for g in GRAINES:
            z = np.load(os.path.join(R, "resultats", "S7", "perturbations", "val",
                                     "%s_g%d.npz" % (self.nom, g)))
            noms = [str(n) for n in z["conditions"]]
            v, t = tirages(z["pred"])
            self.divergences_reference += int((z["pred"][0] != predictions(exp, regime, bras, g)[0]).sum())
            self.niveaux.append(dict(zip(noms, v)))
            idx = {f: [noms.index("%s_%g" % (f, n)) for n in ns] for f, ns in FAMILLES.items()}
            fam_v.append([v[i].mean() for i in idx.values()])
            fam_t.append(np.stack([t[:, i].mean(1) for i in idx.values()], 1))
        self.fam = np.array(fam_v)                       # [graines, familles]
        ft = np.stack(fam_t, 1)                          # [B, graines, familles]
        poids = np.array([CONTEXTE[f] for f in FAMILLES])
        for nom, fn in (("R", lambda x: x.mean(-1)), ("R_contexte", lambda x: x @ poids),
                        ("R_pire", lambda x: x.min(-1))):
            self.v[nom], self.t[nom] = fn(self.fam), fn(ft)


def contraste(a, b, m):
    d = a.v[m] - b.v[m]
    t = a.t[m] - b.t[m]
    hier = np.take_along_axis(t, S1, 1).mean(1)
    grp = t.mean(1)
    demi = T975 * d.std(ddof=1) / np.sqrt(len(d))
    pos = int((d > 0).sum())
    n = int((d != 0).sum())
    from math import comb
    k = max(pos, n - pos)
    signe = min(1.0, 2 * sum(comb(n, i) for i in range(k, n + 1)) / 2.0 ** n) if n else 1.0
    q = lambda x: [float(np.percentile(x, 2.5)), float(np.percentile(x, 97.5))]
    return {"contraste": "%s - %s" % (a.nom, b.nom), "indicateur": m, "moyenne": float(d.mean()),
            "graines": [float(x) for x in d], "ic_hierarchique": q(hier), "ic_groupes": q(grp),
            "ic_student": [float(d.mean() - demi), float(d.mean() + demi)],
            "graines_positives": pos, "p_signes": signe}


def ligne(c):
    return ("   %-44s %-10s %+.4f  hier. [%+.4f ; %+.4f]  groupes [%+.4f ; %+.4f]  "
            "Student [%+.4f ; %+.4f]  %d/5" % (
                c["contraste"], c["indicateur"], c["moyenne"], *c["ic_hierarchique"],
                *c["ic_groupes"], *c["ic_student"], c["graines_positives"]))


def tableau(cfgs, L):
    L.append("   %-24s %s %9s %8s" % ("configuration", "".join("%8d" % g for g in GRAINES),
                                      "moyenne", "ec-type"))
    for c in cfgs:
        for m in [k for k in ("F", "R") if k in c.v]:
            L.append("   %-22s %s %s %9.4f %8.4f" % (
                c.nom, m, "".join("%8.4f" % x for x in c.v[m]), c.v[m].mean(), c.v[m].std(ddof=1)))


def familles(cfgs, L):
    L.append("   %-24s %s" % ("macro-F1 moyen", "".join("%12s" % f for f in FAMILLES)))
    for c in cfgs:
        L.append("   %-24s %s" % (c.nom, "".join("%12.4f" % x for x in c.fam.mean(0))))


def valeurs(etape, cfgs):
    """Valeurs par graine, par famille et par niveau : lues par les figures et le rapport."""
    q = lambda x: ["%.6f" % np.percentile(x, 2.5), "%.6f" % np.percentile(x, 97.5)]
    with open(os.path.join(A, "configurations_S7_%s.csv" % etape), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["configuration", "indicateur", "moyenne", "ecart_type", "ic_hier_bas", "ic_hier_haut"]
                   + ["graine_%d" % g for g in GRAINES])
        for c in cfgs:
            for m in c.v:
                h = np.take_along_axis(c.t[m], S1, 1).mean(1)
                w.writerow([c.nom, m, "%.6f" % c.v[m].mean(), "%.6f" % c.v[m].std(ddof=1)] + q(h) + ["%.6f" % x for x in c.v[m]])
            if hasattr(c, "fam"):
                for k, f_ in enumerate(FAMILLES):
                    x = c.fam[:, k]
                    w.writerow([c.nom, "famille_" + f_, "%.6f" % x.mean(), "%.6f" % x.std(ddof=1), "", ""] + ["%.6f" % v for v in x])
    avec = [c for c in cfgs if hasattr(c, "fam")]
    if avec:
        with open(os.path.join(A, "niveaux_S7_%s.csv" % etape), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, lineterminator="\n")
            w.writerow(["configuration", "condition", "moyenne"] + ["graine_%d" % g for g in GRAINES])
            for c in avec:
                for n in c.niveaux[0]:
                    x = np.array([c.niveaux[i][n] for i in range(len(GRAINES))])
                    w.writerow([c.nom, n, "%.6f" % x.mean()] + ["%.6f" % v for v in x])


def sortie(etape, L, contrastes, decision=None, cfgs=()):
    texte = "\n".join(L) + "\n"
    print(texte)
    if cfgs:
        valeurs(etape, list(cfgs))
    with open(os.path.join(A, "analyse_S7_%s.txt" % etape), "w", encoding="utf-8", newline="\n") as f:
        f.write(texte)
    if contrastes:
        with open(os.path.join(A, "contrastes_S7_%s.csv" % etape), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, lineterminator="\n")
            w.writerow(["contraste", "indicateur", "moyenne"] + ["graine_%d" % g for g in GRAINES]
                       + ["ic_hier_bas", "ic_hier_haut", "ic_groupes_bas", "ic_groupes_haut",
                          "ic_student_bas", "ic_student_haut", "graines_positives", "p_signes"])
            for c in contrastes:
                w.writerow([c["contraste"], c["indicateur"], "%.6f" % c["moyenne"]]
                           + ["%.6f" % x for x in c["graines"] + c["ic_hierarchique"]
                              + c["ic_groupes"] + c["ic_student"]]
                           + [c["graines_positives"], "%.4f" % c["p_signes"]])
    if decision is not None:
        ch = os.path.join(A, "decisions_S7.json")
        d = json.load(open(ch, encoding="utf-8")) if os.path.exists(ch) else {}
        d[etape] = decision
        with open(ch, "w", encoding="utf-8", newline="\n") as f:
            json.dump(d, f, ensure_ascii=False, indent=1)
            f.write("\n")


def lire_decision(etape):
    return json.load(open(os.path.join(A, "decisions_S7.json"), encoding="utf-8"))[etape]


def entete(titre):
    return ["PFA 07 - Jalon S7 - %s" % titre, "=" * 78,
            "Validation seule (1083 images, %d groupes) ; bootstrap hierarchique, %d tirages." % (NG, B),
            "Regles : addendum 1.5 ; marge pratique %.2f ; intervalles a 95 %%." % DELTA, ""]


def controle_S6(cfgs, L):
    """Aux sept niveaux communs, on doit retrouver robustesse_S6.csv."""
    corr = {"reference": "reference", "luminosite_basse": "luminosite_0.6",
            "luminosite_haute": "luminosite_1.4", "contraste_reduit": "contraste_0.5",
            "flou": "flou_2", "bruit": "bruit_15", "jpeg": "jpeg_20", "recadrage": "recadrage_0.75"}
    par = {c.nom: c for c in cfgs}
    n, pire = 0, 0.0
    for r in csv.DictReader(open(os.path.join(R, "S6", "annexes", "robustesse_S6.csv"), encoding="utf-8")):
        c = par.get("E1_G_%s" % r["configuration"])
        if c is None:
            continue
        v = c.niveaux[GRAINES.index(int(r["graine"]))][corr[r["perturbation"]]]
        pire = max(pire, abs(v - float(r["macro_f1"])))
        n += 1
    if n:
        L.append("   controle : %d valeurs communes avec robustesse_S6.csv, ecart maximal %.1e" % (n, pire))


def etape_regime():
    c = {r: Config("E1", r, "aucune") for r in ("G", "GP", "RB", "RC")}
    L = entete("Regime d'apprentissage (E1, sans augmentation)")
    L.append("1. Resultats par graine")
    tableau(c.values(), L)
    L += ["", "2. Robustesse par famille (moyenne des niveaux et des graines)"]
    familles(c.values(), L)
    controle_S6(c.values(), L)
    coherence(c.values(), L)
    paires = [("GP", "G"), ("RB", "G"), ("RC", "G"), ("RB", "GP"), ("RC", "GP"), ("RC", "RB")]
    k = {(a, b, m): contraste(c[a], c[b], m) for a, b in paires for m in ("F", "R", "R_contexte", "R_pire")}
    L += ["", "3. Contrastes"] + [ligne(x) for x in k.values()]
    bas = lambda a, b, m: k[(a, b, m)]["ic_hierarchique"][0]
    attrib = {x: bas(x, "GP", "F") > 0 for x in ("RB", "RC")}

    def appliquer(m):
        utile = {x: bas(x, "G", "F") > 0 and bas(x, "G", m) > -DELTA for x in ("GP", "RB", "RC")}
        q = {x: utile[x] and attrib[x] for x in ("RB", "RC")}
        if q["RB"] and q["RC"]:
            return "RC" if bas("RC", "RB", "F") > 0 and bas("RC", "RB", m) > -DELTA else "RB", utile
        if q["RB"] or q["RC"]:
            return "RB" if q["RB"] else "RC", utile
        return "GP" if utile["GP"] else "G", utile
    choix, utile = appliquer("R")
    L += ["", "4. Regle 1 de l'addendum 1.5, section 6",
          "   utile (F > G et R non inferieur) : %s" % utile,
          "   attribuable au degel (F > GP)    : %s" % attrib,
          "   -> regime retenu : %s" % choix]
    sens = sensibilites(lambda m: appliquer(m)[0], choix, L)
    sortie("regime", L, list(k.values()), {"choix": choix, "utile": utile, "attribuable": attrib, "sensibilite": sens}, c.values())


def etape_bras():
    reg = lire_decision("regime")["choix"]
    bras = PARAM["bras"]
    c = {b: Config("E1", reg, b) for b in bras}
    L = entete("Bras d'augmentation (E1, regime %s)" % reg)
    L.append("1. Resultats par graine")
    tableau(c.values(), L)
    L += ["", "2. Robustesse par famille"]
    familles(c.values(), L)
    coherence(c.values(), L)
    paires = [("geometrique", "aucune"), ("geo_photo", "aucune"), ("geo_photo", "geometrique")]
    k = {(a, b, m): contraste(c[a], c[b], m) for a, b in paires for m in ("F", "R", "R_contexte", "R_pire")}
    L += ["", "3. Contrastes"] + [ligne(x) for x in k.values()]
    gmin = PARAM["regle_bras"]["gain_R_min"]

    def appliquer(m):
        q = {b: k[(b, "aucune", m)]["moyenne"] >= gmin and k[(b, "aucune", m)]["ic_hierarchique"][0] > 0
             and k[(b, "aucune", "F")]["ic_hierarchique"][0] > -DELTA for b in ("geometrique", "geo_photo")}
        cand = [b for b in q if q[b]]
        return max(cand, key=lambda b: c[b].v[m].mean()) if cand else "aucune", q
    choix, q = appliquer("R")
    L += ["", "4. Regle 2 de l'addendum 1.5, section 6",
          "   bras qualifies (gain R >= %.2f, borne > 0, F non inferieur) : %s" % (gmin, q),
          "   -> bras retenu : %s" % choix]
    sens = sensibilites(lambda m: appliquer(m)[0], choix, L)
    tete = {m: max(bras, key=lambda b: c[b].v[m].mean()) for m in ("F", "R", "R_contexte", "R_pire")}
    L.append("   meilleure moyenne selon l'indicateur, sans condition : %s" % tete)
    # memes courbes pour le regime G, a titre descriptif (modeles S6)
    g, kg = {}, []
    if reg != "G":
        g = {b: Config("E1", "G", b) for b in bras}
        L += ["", "5. Rappel descriptif : dos gele, modeles S6 aux memes niveaux"]
        tableau(g.values(), L)
        familles(g.values(), L)
        controle_S6(g.values(), L)
        kg = [contraste(g[a], g[b], m) for a, b in paires for m in ("F", "R")]
        L += [ligne(x) for x in kg]
    sortie("bras", L, list(k.values()) + kg, {"choix": choix, "qualifies": q, "sensibilite": sens, "meilleures_moyennes": tete, "regime": reg},
           list(c.values()) + list(g.values()))


def etape_architecture():
    reg, bras = lire_decision("regime")["choix"], lire_decision("bras")["choix"]
    c = {e: Config(e, reg, bras) for e in ("E1", "E2")}
    L = entete("Architecture principale (regime %s, bras %s)" % (reg, bras))
    L.append("1. Resultats par graine")
    tableau(c.values(), L)
    L += ["", "2. Robustesse par famille"]
    familles(c.values(), L)
    coherence(c.values(), L)
    k = {m: contraste(c["E1"], c["E2"], m) for m in ("F", "R", "R_contexte", "R_pire")}
    L += ["", "3. Contrastes"] + [ligne(x) for x in k.values()]
    ni = {m: k[m]["ic_hierarchique"][0] > -DELTA for m in ("F", "R")}
    lat, pmax = os.path.join(A, "latence_android_S7.json"), PARAM["regle_architecture"]["p95_max_ms"]
    p95 = json.load(open(lat, encoding="utf-8")).get("E2_%s_%s_g42_fp32" % (reg, bras), {}).get("p95") if os.path.exists(lat) else None

    def appliquer(m):
        if k["F"]["ic_hierarchique"][0] > -DELTA and k[m]["ic_hierarchique"][0] > -DELTA:
            return "E1"
        return "E1" if p95 is not None and p95 > pmax else "E2"
    choix = appliquer("R")
    L += ["", "4. Regle 3 de l'addendum 1.5, section 6",
          "   E1 non inferieure a E2 (borne > -%.2f) : %s" % (DELTA, ni),
          "   -> architecture principale : %s%s" % (choix, "" if all(ni.values()) else
             " sous reserve d'un P95 de bout en bout <= %d ms sur le Galaxy A17" % pmax if p95 is None else
             " (P95 de bout en bout d'E2 mesure sur le Galaxy A17 : %.1f ms, limite %d)" % (p95, pmax) if choix == "E2" else
             ", faute d'un P95 d'E2 sous %d ms (mesure : %.1f ms) ; PERTE DECLAREE : F %+.4f, R %+.4f" % (pmax, p95, k["F"]["moyenne"], k["R"]["moyenne"]))]
    sens = sensibilites(appliquer, choix, L)
    # E2 a dos gele : sa ligne sert au tableau d'ablation du rapport si E2 est retenue (score seul, pas de courbe)
    gele = [Config("E2", "G", bras, avec_R=False)] if all(os.path.exists(os.path.join(
        R, dossier("E2", "G", bras, g), "predictions_E2_graine%d.csv" % g)) for g in GRAINES) else []
    sortie("architecture", L, list(k.values()), {"choix": choix, "non_inferieure": ni, "sensibilite": sens, "p95_E2_ms": p95,
                                                 "regime": reg, "bras": bras}, list(c.values()) + gele)


def etape_complement():
    """E1, E2 et E3 entraines sur la carte graphique, configuration retenue (COMPLEMENT_GPU_S7.md). Si cette serie n'est pas
    complete : E3 seul, sur processeur (COMPLEMENT_E3_S7.md). Descriptif dans les deux cas : aucune decision ecrite."""
    reg, bras = lire_decision("regime")["choix"], lire_decision("bras")["choix"]
    fini = [os.path.exists(os.path.join(R, dossier(e, reg, bras + "_carte", g), "predictions_%s_graine%d.csv" % (e, g))) for e in ("E1", "E2", "E3") for g in GRAINES]
    if all(fini):
        return complement_carte(reg, bras)
    print("serie de la carte graphique : %d entrainements termines sur %d ; lecture d'E3 sur processeur" % (sum(fini), len(fini)))
    avec_R = all(os.path.exists(os.path.join(R, "resultats", "S7", "perturbations", "val", "E3_%s_%s_g%d.npz" % (reg, bras, g))) for g in GRAINES)
    c = {e: Config(e, reg, bras, avec_R=avec_R) for e in ("E1", "E2", "E3")}
    L = entete("Complement descriptif : EfficientNet-B0 (regime %s, bras %s) ; aucune decision" % (reg, bras))
    L.append("1. Resultats par graine")
    tableau(c.values(), L)
    if avec_R:
        L += ["", "2. Robustesse par famille"]
        familles(c.values(), L)
    k = [contraste(c[a], c["E3"], m) for a in ("E1", "E2") for m in (("F", "R") if avec_R else ("F",))]
    L += ["", "3. Contrastes"] + [ligne(x) for x in k]
    L += [H3_PLUS_TARD]
    sortie("complement", L, k, cfgs=[c["E3"]])


H3_PLUS_TARD = "   H3 (livrable S2) sera jugee sur le test interne et sur TE-scene ; ceci n'en est que la lecture de validation."


def complement_carte(reg, bras):
    b = bras + "_carte"
    faux = [x for e in ("E1", "E2", "E3") for x in lignee(e, reg, b)]
    if faux:
        raise SystemExit("ARRET, serie de la carte graphique :\n   " + "\n   ".join(faux))
    c = {e: Config(e, reg, b, avec_R=False) for e in ("E1", "E2", "E3")}
    p = {e: Config(e, reg, bras, avec_R=False) for e in ("E1", "E2")}
    L = entete("Complement descriptif sur carte graphique : E1, E2, E3 (%s, %s) ; aucune decision" % (reg, bras))
    L.append("1. Resultats par graine, entrainements sur la carte graphique")
    tableau(c.values(), L)
    L += ["", "2. Memes configurations entrainees sur processeur (rappel : ce sont elles qui ont servi aux decisions)"]
    tableau(p.values(), L)
    k = [contraste(c[a], c["E3"], "F") for a in ("E1", "E2")]
    L += ["", "3. Contre EfficientNet-B0, tous entraines sur la carte"] + [ligne(x) for x in k] + [H3_PLUS_TARD]
    ec = [contraste(x["E2"], x["E1"], "F") for x in (c, p)]
    L += ["", "4. Ecart E2 - E1 dans les deux environnements"] + [ligne(x) for x in ec]
    L.append("   meme sens : %s" % ("oui" if ec[0]["moyenne"] * ec[1]["moyenne"] > 0 else "NON"))
    mat = [contraste(c[e], p[e], "F") for e in ("E1", "E2")]
    L += ["", "5. Effet du materiel : carte - processeur, a graines egales"] + [ligne(x) for x in mat]
    M = []
    for e in ("E1", "E2"):
        for g, a, d in zip(GRAINES, c[e].v["F"], p[e].v["F"]):
            (qa, Pa), (qb, Pb) = predictions(e, reg, b, g), predictions(e, reg, bras, g)
            M.append([e, g, "%.6f" % d, "%.6f" % a, int((qa != qb).sum()), "%.6f" % np.abs(Pa - Pb).max()])
            L.append("   %s graine %-5d processeur %.4f, carte %.4f ; %3d decisions differentes sur %d ; ecart maximal de probabilite %.3f" % (
                e, g, d, a, M[-1][4], len(qa), np.abs(Pa - Pb).max()))
    with open(os.path.join(A, "materiel_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["experience", "graine", "macro_f1_processeur", "macro_f1_carte", "decisions_differentes", "ecart_max_probabilite"])
        w.writerows(M)
    sortie("complement", L, k + ec + mat, cfgs=c.values())


def etape_retrospective():
    L = entete("Analyse hierarchique retrospective des resultats S5 et S6 (descriptive)")
    e = {x: Config(x, "S5", "geo_photo", avec_R=False) for x in ("E1", "E2", "E3", "E4")}
    L.append("1. Campagne S5 (dos gele, geo+photo)")
    tableau(e.values(), L)
    k = [contraste(e[a], e[b], "F") for a, b in (("E2", "E1"), ("E2", "E3"), ("E2", "E4"),
                                                 ("E3", "E1"), ("E4", "E1"))]
    L += [""] + [ligne(x) for x in k]
    b = {x: Config("E1", "G", x, avec_R=False) for x in PARAM["bras"]}
    L += ["", "2. Ablation S6 (E1, dos gele, F4)"]
    tableau(b.values(), L)
    k2 = [contraste(b[x], b[y], "F") for x, y in (("aucune", "geo_photo"), ("aucune", "geometrique"),
                                                  ("geometrique", "geo_photo"))]
    L += [""] + [ligne(x) for x in k2]
    L += ["", "   Moyenne E3 non arrondie : %.6f (S6 publiait 0,9370 ; la moyenne des valeurs arrondies"
          % e["E3"].v["F"].mean(), "   donne 0,93706, d'ou les 0,9371 releves par l'expertise)."]
    sortie("retrospective", L, k + k2, cfgs=list(e.values()) + list(b.values()))


def etape_reference():
    """E0 en F4 (cinq graines), son evolution d'une configuration a l'autre, et le gain du transfert."""
    L = entete("Reseau de reference E0 et gain du transfert (descriptif ; aucune decision)")
    f1 = lambda x: float(f1_depuis_confusions(np.bincount(Y * K + x[0], minlength=K * K)))
    P = {(s, g): lire_predictions("resultats/S7/predictions_E0/%s/predictions_E0_graine%d.csv" % (s, g))
         for s, gs in (("S3", (42, 2025, 2026)), ("S5", GRAINES), ("F4", GRAINES)) for g in gs}
    L += ["1. E0 : meme code, memes graines, trois environnements (macro-F1 de validation)",
          "   %-34s %s %9s %8s" % ("", "".join("%8d" % g for g in GRAINES), "moyenne", "ec-type")]
    lignes = []
    for s, nom in (("S3", "S3, Windows, fils libres"), ("S5", "S5, Docker, fils libres"), ("F4", "F4, Docker, fils fixes")):
        v = {g: f1(P[(s, g)]) for g in GRAINES if (s, g) in P}
        L.append("   %-34s %s %9.4f %8.4f" % (nom, "".join("%8.4f" % v[g] if g in v else "%8s" % "-" for g in GRAINES),
                                              np.mean(list(v.values())), np.std(list(v.values()), ddof=1)))
        for g in v:
            n, e = comparer(P[(s, g)], P[("F4", g)])
            lignes.append([s, g, "%.6f" % v[g], n, "%.2e" % e])
    L += ["", "   Decisions differentes de F4, sur 1083 : " + " ; ".join(
        "%s : %s" % (s, ", ".join("%d" % l[3] for l in lignes if l[0] == s)) for s in ("S3", "S5"))]
    with open(os.path.join(A, "references_E0_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["serie", "graine", "macro_f1", "decisions_differentes_de_F4", "ecart_max_probabilite"])
        w.writerows(lignes)
    e0 = Config("E0", "F4", "geo_photo", avec_R=False)
    c = [Config(x, "S5", "geo_photo", avec_R=False) for x in ("E1", "E2", "E3", "E4")]
    k = [contraste(x, e0, "F") for x in c]
    L += ["", "2. Gain du transfert, memes graines, memes augmentations (dos gele contre E0)"] + [ligne(x) for x in k]
    L += ["   H1 (livrable S2) sera jugee sur le test interne ; ceci n'en est que la lecture de validation."]
    sortie("reference", L, k, cfgs=[e0] + c)


def comparer(a, b):
    (p, P), (q, Q) = a, b
    return int((p != q).sum()), float(np.abs(P - Q).max())


def etape_rejeux():
    L = ["PFA 07 - Jalon S7 - Rejeux de la phase 1 en configuration F4", "=" * 78,
         "Critere (addendum 1.5, section 2) : 0 decision differente et probabilites",
         "identiques a 6 decimales sur les 1083 images de validation.", "",
         "1. E1, sans augmentation : S7 contre S6 (F4 contre F4, cinq graines)"]
    lignes, conf = [], True
    for g in GRAINES:
        n, e = comparer(lire_predictions("resultats/S7/phase1_E1_aucune/g%d/predictions_E1_graine%d.csv" % (g, g)),
                        predictions("E1", "G", "aucune", g))
        ok = n == 0 and e < 5e-7
        conf &= ok
        lignes.append(["E1", "aucune", g, "F4 (S6)", n, "%.2e" % e, "identique" if ok else "ecart"])
        L.append("   graine %-5d decisions differentes %4d   ecart max %.2e   %s"
                 % (g, n, e, "IDENTIQUE" if ok else "ECART"))
    L += ["   -> %s" % ("rejeu identique sur les cinq graines" if conf else "ecarts publies ci-dessus"), "",
          "2. E2, E3, E4, graine 42, geo+photo : F4 contre la campagne S5 (configuration libre)"]
    for exp in ("E2", "E3", "E4"):
        ch = "resultats/S7/rejeu_S5_F4/%s_g42/predictions_%s_graine42.csv" % (exp, exp)
        if not os.path.exists(os.path.join(R, ch)):
            L.append("   %s : [A EXECUTER]" % exp)
            continue
        a, b = lire_predictions(ch), predictions(exp, "S5", "geo_photo", 42)
        n, e = comparer(a, b)
        fa, fb = (f1_depuis_confusions(np.bincount(Y * K + x[0], minlength=K * K)) for x in (a, b))
        lignes.append([exp, "geo_photo", 42, "campagne S5", n, "%.2e" % e, "%.6f contre %.6f" % (fa, fb)])
        L.append("   %s   decisions differentes %4d   ecart max %.2e   macro-F1 F4 %.4f, S5 %.4f"
                 % (exp, n, e, fa, fb))
    L += ["", "3. Modele final, reentraine en entier dans un dossier neuf (F4 contre F4)"]
    d = os.path.join("resultats", "S7", "rejeu_phase2")
    faits = sorted(os.listdir(os.path.join(R, d))) if os.path.isdir(os.path.join(R, d)) else []
    for c in faits:
        exp, reg, bras = c.split("_", 2)
        ch = "%s/%s/predictions_%s_graine42.csv" % (d.replace(os.sep, "/"), c, exp)
        if not os.path.exists(os.path.join(R, ch)):
            continue
        n, e = comparer(lire_predictions(ch), predictions(exp, reg, bras, 42))
        ok = n == 0 and e < 5e-7
        lignes.append([exp, bras, 42, "entrainement d'origine (%s)" % reg, n, "%.2e" % e, "identique" if ok else "ecart"])
        L.append("   %-24s graine 42   decisions differentes %4d   ecart max %.2e   %s" % (c, n, e, "IDENTIQUE" if ok else "ECART"))
    if not faits:
        L.append("   [A EXECUTER]")
    sortie("rejeux", L, None)
    with open(os.path.join(A, "rejeux_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["experience", "bras", "graine", "compare_a", "decisions_differentes",
                    "ecart_max_probabilite", "resultat"])
        w.writerows(lignes)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--etape", required=True,
                    choices=["rejeux", "reference", "retrospective", "regime", "bras", "architecture", "complement"])
    e = ap.parse_args().etape
    sys.exit(globals()["etape_" + e]())
