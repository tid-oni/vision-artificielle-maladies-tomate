# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Analyse de l'evaluation finale (addenda 1.5, section 11, et 1.6).

Lit uniquement les probabilites ecrites par evaluation_finale_S7.py. Aucun reglage :
T et tau viennent de deploiement_S7.json, geles avant l'ouverture.

Critere principal : macro-F1 du fichier deploye sur TE-scene v1.3 (473 images entieres,
orientation EXIF appliquee), IC a 95 % par reechantillonnage des images.
Tout le reste est secondaire et publie, favorable ou non.

Usage (Python Windows) : python scripts/analyse_finale_S7.py [--repetition]
Sorties (S7/annexes/) : evaluation_finale_S7.txt et evaluation_<nom>_S7.csv, avec <nom> =
  modeles, par_classe, effectifs, configurations, contrastes, recadrage (scene contre
  recadrage, memes scenes), perte_domaine (test interne contre TE-scene), abstention,
  courbe_risque, fiabilite, perturbations, robustesse, erreurs (confusions frequentes,
  erreurs de confiance > 0,9), bascules (decisions changees par la quantification),
  predictions_deploye ; evaluation_confusions_S7.json, evaluation_regles_H_S7.json
"""
import argparse
import collections
import csv
import json
import os
import sys

import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import analyse_S7 as an  # noqa: E402
import calibration_S7 as cal  # noqa: E402

R, A, CL, K, B = an.R, an.A, an.CLASSES, an.K, an.B
GRAINES = an.GRAINES
lire = lambda *p: list(csv.DictReader(open(os.path.join(R, *p), encoding="utf-8-sig")))
q95 = lambda x: (float(np.percentile(x, 2.5)), float(np.percentile(x, 97.5)))


class Jeu:
    """Etiquettes et unites de reechantillonnage d'un jeu ; memes tirages pour tous les modeles."""

    def __init__(self, nom, y, unites, graine=2026):
        self.nom, self.y = nom, np.asarray(y)
        u = {g: i for i, g in enumerate(sorted(set(unites)))}
        self.u, self.n = np.array([u[g] for g in unites]), len(u)
        rng = np.random.default_rng(graine)
        self.W = rng.multinomial(self.n, np.full(self.n, 1.0 / self.n), size=B).astype(np.float32)

    def f1(self, p):
        return float(an.f1_depuis_confusions(np.bincount(self.y * K + p, minlength=K * K)))

    def tirages(self, p):
        M = np.zeros((self.n, K * K), np.float32)
        np.add.at(M, (self.u, self.y * K + p), 1)
        return an.f1_depuis_confusions(self.W @ M)

    def rapport(self, num, den):
        """IC95 de somme(num) / somme(den), unites reechantillonnees ; les tirages sans denominateur sont ecartes."""
        a, b = (self.W @ np.bincount(self.u, weights=np.asarray(v, float), minlength=self.n) for v in (num, den))
        return q95(a[b > 0] / b[b > 0]) if (b > 0).any() else None

    def effectifs(self):
        """[(images, unites independantes)] par classe vraie"""
        return [(int((self.y == k).sum()), len(np.unique(self.u[self.y == k]))) for k in range(K)]


def ecrire(dossier, nom, entete, lignes):
    with open(os.path.join(dossier, "evaluation_%s_S7.csv" % nom), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(entete)
        w.writerows(lignes)


six = lambda v: ["%.6f" % x for x in v]


def par_classe(y, p):
    m = np.bincount(y * K + p, minlength=K * K).reshape(K, K)
    tp = np.diag(m)
    pr = tp / np.maximum(m.sum(0), 1)
    ra = tp / np.maximum(m.sum(1), 1)
    f = 2 * tp / np.maximum(m.sum(0) + m.sum(1), 1)
    return m, pr, ra, f


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repetition", action="store_true")
    rep = ap.parse_args()
    S = os.path.join(R, "resultats", "S7", "evaluation_repetition" if rep.repetition else "evaluation")
    SORTIE = S if rep.repetition else A
    ref = json.load(open(os.path.join(S, "index.json"), encoding="utf-8"))
    geles = list(csv.DictReader(open(os.path.join(SORTIE, "modeles_geles_S7.csv"), encoding="utf-8")))
    dep = json.load(open(os.path.join(SORTIE, "deploiement_S7.json"), encoding="utf-8"))
    Z = {r["modele"]: np.load(os.path.join(S, r["modele"] + ".npz")) for r in geles}
    ZP = {r["modele"]: np.load(os.path.join(S, r["modele"] + "_perturbe.npz")) for r in geles if r["perturbe"] == "1"}
    idc = lambda c: CL.index(c)

    # --- perimetres
    si = [x[0] for x in ref["scene"]]
    sy = np.array([idc(x[1]) for x in ref["scene"]])
    if rep.repetition:
        v13 = set(si[:473]); v12 = set(si[:476])
        grappe = {i: "G%03d" % (k // 2) for k, i in enumerate(si)}
        sujet = {i: "U%03d" % (k // 2 if k < 26 else k) for k, i in enumerate(si)}
        cles13 = {tuple(x) for x in ref["recadrage"]}
        multiples = [{"photographie": "P%02d" % (k // 2), "id_image": i, "gardee_lecture_unique": str(int(k % 4 == 0)),
                      "etiquettes_contradictoires": str(int(k % 4 > 1))} for k, i in enumerate(si[:12])]
    else:
        multiples = lire("S7", "annexes", "photographies_multiples_te_scene_S7.csv")
        v13 = {r["id_image"] for r in lire("S6", "annexes", "te_scene_v1.3.csv")}
        v12 = {r["id_image"] for r in lire("livrable4_annexes", "te_scene_v1.2.csv")}
        grappe = {r["id_image"]: r["grappe"] for r in lire("S7", "annexes", "grappes_te_scene_v1.3_S7.csv")}
        sujet = {r["id_image"]: r["phash"] for r in lire("livrable3_annexes", "manifest_S3.csv")}
        cles13 = {(r["id_image"], r["classe_harmonisee"], int(r["xmin"]), int(r["ymin"]), int(r["xmax"]), int(r["ymax"]))
                  for r in lire("S6", "annexes", "te_crop_manifeste_v1.3_S6.csv")}
    # images tirees d'une meme photographie : elles rejoignent une seule grappe prudente
    for ph in sorted({r["photographie"] for r in multiples}):
        g_ = sorted({grappe[r["id_image"]] for r in multiples if r["photographie"] == ph})
        grappe = {i: (g_[0] if v in g_ else v) for i, v in grappe.items()}
    retirees = {r["id_image"] for r in multiples if r["gardee_lecture_unique"] == "0"}
    m13 = np.array([i in v13 for i in si])
    m12 = np.array([i in v12 for i in si])
    cr = [(k, tuple(x)) for k, x in enumerate(ref["recadrage"]) if tuple(x) in cles13]
    par_scene = collections.OrderedDict()
    for k, x in cr:
        par_scene.setdefault(x[0], []).append((k, (x[4] - x[2]) * (x[5] - x[3])))
    communes = [i for i in par_scene if i in v13]
    pos = {i: k for k, i in enumerate(si)}
    ci = np.array([pos[i] for i in communes])
    interne = Jeu("test interne", [idc(x[1]) for x in ref["interne"]], [x[2] for x in ref["interne"]])
    jeux = {"interne": interne,
            "scene_v1.3": Jeu("TE-scene v1.3", sy[m13], [i for i, k in zip(si, m13) if k]),
            "scene_v1.2": Jeu("TE-scene v1.2", sy[m12], [i for i, k in zip(si, m12) if k]),
            "scene_v1.0": Jeu("TE-scene v1.0", sy, [sujet[i] for i in si]),
            "scene_communes": Jeu("TE-scene, scenes avec boite", sy[ci], communes),
            "crop_principal": Jeu("TE-crop, plus grande boite", sy[ci], communes),
            "crop_moyenne": Jeu("TE-crop, moyenne des boites", sy[ci], communes)}
    # double lecture promise au livrable S5 (section 9) : sans les images a etiquette ambigue
    ambigues = {r["id_image"] for r in lire("livrable5_annexes", "perimetre_ambigu_S5.csv")}
    net = np.array([x[0] not in ambigues for x in ref["interne"]])
    y_int = interne.y
    f1_net = lambda p: float(an.f1_depuis_confusions(np.bincount(y_int[net] * K + p[net], minlength=K * K)))
    prudent = Jeu("TE-scene v1.3, grappes prudentes", sy[m13], [grappe[i] for i, k in zip(si, m13) if k])

    uniq = np.array([i not in retirees for i, k in zip(si, m13) if k])
    unique = Jeu("TE-scene v1.3, une image par photographie", sy[m13][uniq], [i for i, k in zip(si, m13) if k and i not in retirees])

    def probas(m, jeu):
        z = Z[m]
        if jeu == "interne":
            return z["interne"]
        s = z["scene"]
        if jeu == "scene_v1.3": return s[m13]
        if jeu == "scene_v1.2": return s[m12]
        if jeu == "scene_v1.0": return s
        if jeu == "scene_communes": return s[ci]
        c = z["recadrage"]
        if jeu == "crop_principal":
            return np.stack([c[max(par_scene[i], key=lambda t: (t[1], -t[0]))[0]] for i in communes])
        return np.stack([c[[k for k, _a in par_scene[i]]].mean(0) for i in communes])

    PR = {(r["modele"], j): probas(r["modele"], j) for r in geles for j in jeux}
    F = {k: jeux[k[1]].f1(p.argmax(1)) for k, p in PR.items()}
    BT = {k: jeux[k[1]].tirages(p.argmax(1)) for k, p in PR.items() if k[1] not in ("scene_v1.2", "scene_v1.0")}

    # --- configurations a cinq graines
    conf = collections.OrderedDict()
    for r in geles:
        if r["type"] == "keras":
            conf.setdefault(r["famille"], {})[int(r["graine"])] = r["modele"]
    conf = collections.OrderedDict((c, [g[s] for s in GRAINES]) for c, g in conf.items() if set(g) == set(GRAINES))
    hier = lambda T: np.take_along_axis(T, an.S1, 1).mean(1)
    Hf = lambda c, j: np.stack([BT[(m, j)] for m in conf[c]], 1)
    vf = lambda c, j: np.array([F[(m, j)] for m in conf[c]])

    d = [r["modele"] for r in geles if r["famille"] == "deploye"][0]
    T, tau = dep["temperature"], dep["seuil"]
    sc = json.load(open(os.path.join(SORTIE, "seuil_controle_S7.json"), encoding="utf-8"))
    if sc["sha256"] != dep["sha256"] or sc["temperature"] != T or sc["seuil_livre"] != tau:
        raise SystemExit("REFUS : seuil_controle_S7.json ne correspond pas au fichier deploye")
    tauc = sc["seuil_controle"]
    J3 = jeux["scene_v1.3"]
    p3 = PR[(d, "scene_v1.3")]
    fp = F[(d, "scene_v1.3")]
    ic = q95(BT[(d, "scene_v1.3")])
    icp = q95(prudent.tirages(p3.argmax(1)))
    L = ["PFA 07 - Jalon S7 - Evaluation finale%s" % (" - REPETITION SUR VALIDATION, SANS VALEUR" if rep.repetition else ""), "=" * 78,
         "Modele deploye : %s (%s) ; T = %.6f, tau = %.6f, geles avant l'ouverture." % (dep["modele"], dep["variante"], T, tau), "",
         "1. CRITERE PRINCIPAL",
         "   macro-F1 du fichier deploye sur TE-scene v1.3 (%d images) : %.4f   IC95 [%.4f ; %.4f]" % (len(J3.y), fp, *ic),
         "   exactitude %.4f ; IC95 par grappes prudentes (%d unites) [%.4f ; %.4f], pour le macro-F1" % (
             float((p3.argmax(1) == J3.y).mean()), prudent.n, *icp), ""]
    n_contra = len({r["photographie"] for r in multiples if r["etiquettes_contradictoires"] == "1"})
    L += ["   Une seule image par photographie, sans les %d photographies a etiquettes contradictoires (%d images retirees) :" % (n_contra, len(retirees)),
          "   macro-F1 %.4f   IC95 [%.4f ; %.4f]   (lecture de sensibilite, declaree avant l'ouverture)" % (
              unique.f1(p3.argmax(1)[uniq]), *q95(unique.tirages(p3.argmax(1)[uniq]))), ""]
    # sensibilite EXIF
    zb = Z[d]["scene_brute"]
    if len(zb):
        ib = [pos[x[0]] for x in ref["scene_brute"]]
        s = Z[d]["scene"].copy()
        s[ib] = zb
        L += ["   Sans orientation EXIF (%d images concernees dans v1.0) : macro-F1 v1.3 %.4f" % (len(ib), J3.f1(s[m13].argmax(1))), ""]

    # 2. fichier deploye, tous les jeux ; graines et images ne sont jamais melangees sans le dire
    L += ["2. Fichier deploye, tous les jeux", "   %-32s %7s %9s  %-18s %10s" % ("", "unites", "macro-F1", "IC95", "exactitude")]
    for j, J in jeux.items():
        p = PR[(d, j)].argmax(1)
        b = q95(BT[(d, j)]) if (d, j) in BT else q95(J.tirages(p))
        L.append("   %-32s %7d %9.4f  [%.4f ; %.4f] %10.4f" % (J.nom, J.n, F[(d, j)], *b, (p == J.y).mean()))
    pi = PR[(d, "interne")].argmax(1)
    L += ["", "   Images et, entre parentheses, unites independantes reechantillonnees, par classe vraie :"]
    eff = []
    for j, J in list(jeux.items()) + [("scene_v1.3_prudent", prudent)]:
        e = J.effectifs()
        eff += [[j, CL[k], e[k][0], e[k][1]] for k in range(K)] + [[j, "total", len(J.y), J.n]]
        L.append("   %-32s %s" % (J.nom[:32], "  ".join("%s %d (%d)" % (CL[k][:7], *e[k]) for k in range(K))))
    ecrire(SORTIE, "effectifs", ["jeu", "classe", "images", "unites"], eff)
    L += ["", "   test interne sans les %d images a etiquette ambigue (perimetre fixe en S5) : %.4f (%+.4f)" % (
        int((~net).sum()), f1_net(pi), f1_net(pi) - F[(d, "interne")]),
        "   Rappel : TE-scene v1.0 contient trois paires d'images identiques a etiquettes contradictoires ;",
        "   trois erreurs au moins y sont inevitables. Elles sont retirees de v1.2 et v1.3."]
    CF = {}
    with open(os.path.join(SORTIE, "evaluation_par_classe_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["modele", "jeu", "classe", "support", "precision", "rappel", "f1"])
        for r in geles:
            for j in jeux:
                m, pr, ra, f1 = par_classe(jeux[j].y, PR[(r["modele"], j)].argmax(1))
                CF["%s|%s" % (r["modele"], j)] = m.tolist()
                for k in range(K):
                    w.writerow([r["modele"], j, CL[k], int(m[k].sum()), "%.6f" % pr[k], "%.6f" % ra[k], "%.6f" % f1[k]])
    json.dump(CF, open(os.path.join(SORTIE, "evaluation_confusions_S7.json"), "w", encoding="utf-8"))
    for j in ("interne", "scene_v1.3"):
        m, pr, ra, f1 = par_classe(jeux[j].y, PR[(d, j)].argmax(1))
        L += ["", "   %s, par classe%19s %9s %7s %7s   confusion (lignes : vraie)" % (jeux[j].nom, "precision", "rappel", "F1", "n")]
        for k in range(K):
            L.append("   %-22s %17.3f %9.3f %7.3f %7d   %s" % (CL[k], pr[k], ra[k], f1[k], m[k].sum(), " ".join("%4d" % v for v in m[k])))

    # 3. toutes les configurations
    L += ["", "3. Configurations a cinq graines : macro-F1 moyen, ecart-type, IC95 hierarchique",
          "   %-24s %-34s %-34s %s" % ("", "test interne", "TE-scene v1.3", "470 scenes communes : entiere / TE-crop (a) / (b)")]
    with open(os.path.join(SORTIE, "evaluation_modeles_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["famille", "modele", "graine", "type"] + ["f1_" + j for j in jeux] + ["exactitude_interne", "exactitude_scene_v1.3"])
        for r in geles:
            w.writerow([r["famille"], r["modele"], r["graine"], r["type"]] + ["%.6f" % F[(r["modele"], j)] for j in jeux]
                       + ["%.6f" % (PR[(r["modele"], j)].argmax(1) == jeux[j].y).mean() for j in ("interne", "scene_v1.3")])
    with open(os.path.join(SORTIE, "evaluation_configurations_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["famille", "jeu", "moyenne", "ecart_type_graines", "ic_groupes_bas", "ic_groupes_haut",
                    "ic_hier_bas", "ic_hier_haut", "moyenne_sans_ambigues"] + ["graine_%d" % g for g in GRAINES])
        for c in conf:
            for j in ("interne", "scene_v1.3", "scene_communes", "crop_principal", "crop_moyenne"):
                v, h = vf(c, j), Hf(c, j)
                amb = "%.6f" % np.mean([f1_net(PR[(m, "interne")].argmax(1)) for m in conf[c]]) if j == "interne" else ""
                w.writerow([c, j, "%.6f" % v.mean(), "%.6f" % v.std(ddof=1)] + ["%.6f" % x for x in q95(h.mean(1)) + q95(hier(h))]
                           + [amb] + ["%.6f" % x for x in v])
    for c in conf:
        t = "   %-24s" % c
        for j in ("interne", "scene_v1.3"):
            t += " %.4f +/- %.4f [%.4f;%.4f]" % (vf(c, j).mean(), vf(c, j).std(ddof=1), *q95(hier(Hf(c, j))))
        L.append(t + "   %.4f / %.4f / %.4f" % tuple(vf(c, j).mean() for j in ("scene_communes", "crop_principal", "crop_moyenne")))

    # 4. contrastes declares
    def contraste(a, b, j):
        x = vf(a, j) - vf(b, j)
        t = Hf(a, j) - Hf(b, j)
        return x, q95(hier(t)), q95(t.mean(1))
    reg, bras = [(r["regime"], r["bras"]) for r in geles if r["famille"] == "deploye"][0]
    fam = lambda e, r, b_: "%s_%s_%s" % (e, r, b_)
    paires = [("E1_S5_geo_photo", "E0"), ("E2_S5_geo_photo", "E0"), ("E3_S5_geo_photo", "E0"), ("E4_S5_geo_photo", "E0"),
              (fam("E1", reg, bras), "E0"), ("E2_S5_geo_photo", "E1_S5_geo_photo"), ("E2_S5_geo_photo", "E3_S5_geo_photo"),
              ("E1_G_aucune", "E1_G_geo_photo"), ("E1_G_geometrique", "E1_G_geo_photo"),
              ("E1_GP_aucune", "E1_G_aucune"), ("E1_RB_aucune", "E1_G_aucune"), ("E1_RC_aucune", "E1_G_aucune"),
              ("E1_RB_aucune", "E1_GP_aucune"), ("E1_RC_aucune", "E1_GP_aucune"), ("E1_RC_aucune", "E1_RB_aucune"),
              (fam("E1", reg, "geometrique"), fam("E1", reg, "aucune")), (fam("E1", reg, "geo_photo"), fam("E1", reg, "aucune")),
              (fam("E2", reg, bras), fam("E1", reg, bras)), (fam("E1", reg, bras), fam("E3", reg, bras)), (fam("E2", reg, bras), fam("E3", reg, bras))]
    K_ = lambda e: fam(e, reg, bras + "_carte")                       # serie de la carte graphique (COMPLEMENT_GPU_S7.md)
    paires += [(K_("E1"), K_("E3")), (K_("E2"), K_("E3")), (K_("E2"), K_("E1")), (K_("E1"), fam("E1", reg, bras)), (K_("E2"), fam("E2", reg, bras))]
    paires = [p for i, p in enumerate(paires) if p[0] in conf and p[1] in conf and p[0] != p[1] and p not in paires[:i] and p[::-1] not in paires[:i]]
    L += ["", "4. Ecarts apparies entre configurations (moyenne des cinq graines, IC95 hierarchique)",
          "   %-46s %-34s %-34s" % ("", "test interne", "TE-scene v1.3")]
    with open(os.path.join(SORTIE, "evaluation_contrastes_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["a", "b", "jeu", "ecart_moyen", "ic_hier_bas", "ic_hier_haut", "ic_groupes_bas", "ic_groupes_haut",
                    "graines_positives"] + ["graine_%d" % g for g in GRAINES])
        for a_, b_ in paires:
            t = "   %-46s" % ("%s - %s" % (a_, b_))
            for j in ("interne", "scene_v1.3", "scene_communes", "crop_principal", "crop_moyenne"):
                x, h, g_ = contraste(a_, b_, j)
                w.writerow([a_, b_, j] + ["%.6f" % v for v in (x.mean(),) + h + g_] + [int((x > 0).sum())] + ["%.6f" % v for v in x])
                if j in ("interne", "scene_v1.3"):
                    t += " %+.4f [%+.4f ; %+.4f] %d/5 " % (x.mean(), *h, (x > 0).sum())
            L.append(t)

    # 5. scene entiere contre recadrage : memes scenes, memes tirages (addendum 1.2, section 4)
    L += ["", "5. Recadrage moins scene entiere, sur les memes %d scenes (memes tirages)" % len(communes)]
    rc = []
    for c in ["deploye"] + list(conf):
        for j in ("crop_principal", "crop_moyenne"):
            if c == "deploye":
                x = np.array([F[(d, j)] - F[(d, "scene_communes")]])
                g_, h = q95(BT[(d, j)] - BT[(d, "scene_communes")]), None
                a0, a1 = F[(d, "scene_communes")], F[(d, j)]
            else:
                x, t = vf(c, j) - vf(c, "scene_communes"), Hf(c, j) - Hf(c, "scene_communes")
                g_, h, a0, a1 = q95(t.mean(1)), q95(hier(t)), vf(c, "scene_communes").mean(), vf(c, j).mean()
            rc.append([c, j] + six((a0, a1, x.mean()) + g_) + (six(h) if h else ["", ""]) + [int((x > 0).sum()), len(x)])
            L.append("   %-24s %-28s %.4f -> %.4f   %+.4f  IC95 %s[%+.4f ; %+.4f]  %d/%d" % (
                c, jeux[j].nom[9:], a0, a1, x.mean(), "" if h is None else "hier. ", *(h or g_), (x > 0).sum(), len(x)))
    ecrire(SORTIE, "recadrage", ["famille", "agregation", "f1_scenes_communes", "f1_recadrage", "ecart", "ic_groupes_bas", "ic_groupes_haut",
                                 "ic_hier_bas", "ic_hier_haut", "graines_positives", "graines"], rc)

    # 6. perte entre les deux domaines : jeux differents, donc tirages independants (decalage d'un tirage)
    L += ["", "6. Perte entre le test interne et TE-scene v1.3 (tirages independants)"]
    pd_ = []
    for c in ["deploye"] + list(conf):
        if c == "deploye":
            x, h = np.array([F[(d, "interne")] - F[(d, "scene_v1.3")]]), None
            g_, a0, a1 = q95(BT[(d, "interne")] - np.roll(BT[(d, "scene_v1.3")], 1)), F[(d, "interne")], F[(d, "scene_v1.3")]
        else:
            x = vf(c, "interne") - vf(c, "scene_v1.3")
            t = Hf(c, "interne") - np.roll(Hf(c, "scene_v1.3"), 1, axis=0)
            g_, h, a0, a1 = q95(t.mean(1)), q95(hier(t)), vf(c, "interne").mean(), vf(c, "scene_v1.3").mean()
        pd_.append([c] + six((a0, a1, x.mean()) + g_) + (six(h) if h else ["", ""]))
        L.append("   %-24s %.4f -> %.4f   perte %.4f  IC95 %s[%.4f ; %.4f]" % (c, a0, a1, x.mean(), "" if h is None else "hier. ", *(h or g_)))
    ecrire(SORTIE, "perte_domaine", ["famille", "f1_interne", "f1_scene_v1.3", "perte", "ic_groupes_bas", "ic_groupes_haut", "ic_hier_bas", "ic_hier_haut"], pd_)

    # 7. calibration et abstention du fichier deploye, T et tau geles
    L += ["", "7. Abstention du fichier deploye, T et tau geles (aucun ajustement sur les tests)",
          "   Entre crochets : IC95 par reechantillonnage des unites (feuilles, scenes). Quand il y a zero ou tres peu",
          "   d'erreurs, cet intervalle est trop etroit : lire alors la borne superieure exacte (Clopper-Pearson)."]
    ab, abc, courbe, fia = [], [], [], []
    for j in ("interne", "scene_v1.3", "crop_principal"):
        J = jeux[j]
        P = PR[(d, j)].astype(np.float64)
        C = cal.calibrer(P, T)
        c_, p = C.max(1), C.argmax(1)
        ok = p == J.y
        L.append("   %-28s NLL %.4f, ECE %.4f (brut : %.4f, %.4f)" % (J.nom, cal.nll(C, J.y), cal.ece(C, J.y), cal.nll(P, J.y), cal.ece(P, J.y)))
        groupes = [("global", "", np.ones(len(p), bool))] + [("classe vraie", CL[k], J.y == k) for k in range(K)] + [("classe predite", CL[k], p == k) for k in range(K)]
        for seuil, ab_, (typ, nom, sel) in [(tau, ab, x) for x in groupes] + [(tauc, abc, x) for x in groupes[:1 + K]]:
            if seuil is tauc and typ == "global":
                L.append("      Seuil de controle %.6f, seuil_controle_S7.json (lecture descriptive : l'application garde tau)" % tauc)
            acc = sel & (c_ >= seuil)
            n, na, ka = int(sel.sum()), int(acc.sum()), int((acc & ~ok).sum())
            rb = 1 - float(ok[sel].mean()) if n else None            # classe jamais predite : aucune reponse a juger
            ic_c, ic_r = J.rapport(acc, sel), J.rapport(acc & ~ok, acc)
            ab_.append([j, typ, nom, n, na, ka, "%.6f" % (na / max(1, n)), "" if na == 0 else "%.6f" % (ka / na), "" if na == 0 else "%.6f" % cal.cp(ka, na), "" if rb is None else "%.6f" % rb]
                      + (["%.6f" % v for v in ic_c] if ic_c else ["", ""]) + (["%.6f" % v for v in ic_r] if ic_r else ["", ""]))
            L.append("      %-15s %-14s couverture %5.1f %% (%3d/%3d) %-15s risque accepte %s  erreur sans abstention %s" % (
                typ, nom, 100.0 * na / max(1, n), na, n, "[%.1f ; %.1f]" % tuple(100 * v for v in ic_c) if ic_c else "",
                "indefini" if na == 0 else "%5.1f %% (%d/%d) [%.1f ; %.1f], borne %.1f %%" % (
                    100.0 * ka / na, ka, na, *(100 * v for v in ic_r), 100 * cal.cp(ka, na)), "indefinie (classe jamais predite)" if rb is None else "%5.1f %%" % (100 * rb)))
        for etat, Q_ in (("brut", P), ("calibre", C)):
            fia += [[j, etat, "%.4f" % a_, "%.4f" % b_, m_, "" if c0 is None else "%.4f" % c0, "" if e0 is None else "%.4f" % e0]
                    for a_, b_, m_, c0, e0 in cal.fiabilite(Q_, J.y)]
        am = (J.y == idc("alternariose")) & (p == idc("mildiou"))
        L.append("      alternarioses predites mildiou : %d, dont %d encore acceptees au-dessus de tau (les autres sont ecartees, pas corrigees)" % (
            int(am.sum()), int((am & (c_ >= tau)).sum())))
        fort = int(((c_ > 0.9) & ~ok).sum())
        L.append("      erreurs de confiance superieure a 0,9 : %d sur %d erreurs" % (fort, int((~ok).sum())))
        o = np.argsort(-c_, kind="stable")
        err = np.cumsum(~ok[o])
        for i in range(len(o)):
            courbe.append([j, "%.6f" % ((i + 1) / len(o)), "%.6f" % (err[i] / (i + 1)), "%.6f" % c_[o[i]]])
    for nom, table in (("abstention", ab), ("abstention_controle", abc)):
        ecrire(SORTIE, nom, ["jeu", "type", "classe", "images", "acceptees", "erreurs_acceptees", "couverture", "risque", "borne_sup_95",
                             "erreur_sans_abstention", "couverture_ic_bas", "couverture_ic_haut", "risque_ic_bas", "risque_ic_haut"], table)
    ecrire(SORTIE, "courbe_risque", ["jeu", "couverture", "risque", "seuil"], courbe)
    ecrire(SORTIE, "fiabilite", ["jeu", "etat", "de", "a", "effectif", "confiance_moyenne", "exactitude"], fia)

    # 8. perturbations du test interne : scores par niveau, indice R (memes definitions que sur la validation)
    pp, lp, RV, RT = {}, [], {}, {}
    for r in geles:
        if r["modele"] not in ZP:
            continue
        z = ZP[r["modele"]]
        noms = [str(x) for x in z["conditions"]]
        if (z["pred"][0] != PR[(r["modele"], "interne")].argmax(1)).any():
            L.append("   ATTENTION : la condition de reference de %s differe de l'evaluation directe" % r["modele"])
        pp[r["modele"]] = {n: interne.f1(z["pred"][i]) for i, n in enumerate(noms)}
        lp += [[r["famille"], r["modele"], r["graine"], n, "%.6f" % v, "%.6f" % (v - pp[r["modele"]]["reference"])] for n, v in pp[r["modele"]].items()]
        t = np.stack([interne.tirages(z["pred"][i]) for i in range(len(noms))], 1)
        idx = [[noms.index("%s_%g" % (f_, n)) for n in ns] for f_, ns in an.FAMILLES.items()]
        RV[r["modele"]] = np.array([np.mean([pp[r["modele"]][noms[i]] for i in ix]) for ix in idx])
        RT[r["modele"]] = np.stack([t[:, ix].mean(1) for ix in idx], 1).mean(1)
    ecrire(SORTIE, "perturbations", ["famille", "modele", "graine", "condition", "macro_f1", "delta"], lp)
    L += ["", "8. Test interne degrade : indice R (moyenne des six familles), IC95 hierarchique",
          "   %-24s %-30s %s" % ("", "R", "".join("%12s" % f_ for f_ in an.FAMILLES))]
    lr, crob = [], [c for c in conf if all(m in RV for m in conf[c])]
    for c in crob:
        v, t = np.array([RV[m].mean() for m in conf[c]]), np.stack([RT[m] for m in conf[c]], 1)
        fm = np.mean([RV[m] for m in conf[c]], 0)
        lr.append([c, "R"] + six((v.mean(), v.std(ddof=1)) + q95(hier(t))) + six(v))
        lr += [[c, "famille_" + f_, "%.6f" % fm[k], "%.6f" % np.std([RV[m][k] for m in conf[c]], ddof=1), "", ""] + six([RV[m][k] for m in conf[c]]) for k, f_ in enumerate(an.FAMILLES)]
        L.append("   %-24s %.4f [%.4f ; %.4f]       %s" % (c, v.mean(), *q95(hier(t)), "".join("%12.4f" % x for x in fm)))
    if d in RV:
        lr.append(["deploye", "R", "%.6f" % RV[d].mean(), ""] + six(q95(RT[d])) + [""] * len(GRAINES))
        L.append("   %-24s %.4f [%.4f ; %.4f]       %s" % ("deploye (graine 42)", RV[d].mean(), *q95(RT[d]), "".join("%12.4f" % x for x in RV[d])))
    ecrire(SORTIE, "robustesse", ["famille", "indicateur", "moyenne", "ecart_type", "ic_hier_bas", "ic_hier_haut"] + ["graine_%d" % g for g in GRAINES], lr)
    lk = []
    for a_, b_ in paires:
        if a_ in crob and b_ in crob:
            x = np.array([RV[m].mean() - RV[n].mean() for m, n in zip(conf[a_], conf[b_])])
            t = np.stack([RT[m] - RT[n] for m, n in zip(conf[a_], conf[b_])], 1)
            lk.append([a_, b_, "interne_R"] + six((x.mean(),) + q95(hier(t)) + q95(t.mean(1))) + [int((x > 0).sum())] + six(x))
            L.append("   R : %-46s %+.4f [%+.4f ; %+.4f] %d/5" % ("%s - %s" % (a_, b_), x.mean(), *q95(hier(t)), (x > 0).sum()))
    with open(os.path.join(SORTIE, "evaluation_contrastes_S7.csv"), "a", newline="", encoding="utf-8") as f:
        csv.writer(f, lineterminator="\n").writerows(lk)
    S2 = ["flou_1", "flou_2", "flou_3", "luminosite_0.6", "luminosite_0.8", "luminosite_1.2", "luminosite_1.4", "contraste_0.5",
          "contraste_0.75", "contraste_1.25", "contraste_1.5", "jpeg_75", "jpeg_50", "jpeg_30", "bruit_5", "bruit_10", "bruit_20"]

    # 9. regles H1 a H5 du livrable S2, section 6.1, telles qu'ecrites
    H = {}
    H["H1"] = {}
    for c in ("E1_S5_geo_photo", "E2_S5_geo_photo", "E3_S5_geo_photo", "E4_S5_geo_photo"):
        if c in conf and "E0" in conf:
            x = vf(c, "interne") - vf("E0", "interne")
            H["H1"][c] = {"gain_moyen": float(x.mean()), "par_graine": x.tolist(), "retenue": bool(x.mean() >= 0.02 and (x > 0).all())}
    H["H2"] = {}
    for rg in dict.fromkeys(("G", reg)):
        a0 = fam("E1", rg, "aucune")
        for b_ in ("geometrique", "geo_photo"):
            a1 = fam("E1", rg, b_)
            if a0 in conf and a1 in conf and all(m in pp for m in conf[a0] + conf[a1]):
                delta = lambda c, n: np.mean([pp[m][n] - pp[m]["reference"] for m in conf[c]])
                mieux = [n for n in S2 if delta(a1, n) > delta(a0, n)]
                deg = float(vf(a1, "interne").mean() - vf(a0, "interne").mean())
                ext = float(vf(a1, "scene_v1.3").mean() - vf(a0, "scene_v1.3").mean())
                H["H2"]["%s contre %s" % (a1, a0)] = {"niveaux_ou_la_perte_diminue": mieux, "ecart_test_interne": deg, "ecart_TE_scene": ext,
                                                     "retenue": bool(len(mieux) >= 2 and deg >= -0.01)}
    var = {r["variante"]: r["modele"] for r in geles if r["type"] == "tflite" and r["variante"] and r["base"] == dep["modele"]}
    qt = {r["variante"]: r for r in csv.DictReader(open(os.path.join(SORTIE, "quantification_S7.csv"), encoding="utf-8"))}
    H["H4"] = {}
    for v in ("fp16", "dr8", "int8"):
        if v in var and "fp32" in var:
            perte = F[(var["fp32"], "interne")] - F[(var[v], "interne")]
            red = 1 - int(qt[v]["octets"]) / int(qt["fp32"]["octets"])
            H["H4"][v] = {"perte_test_interne": float(perte), "perte_TE_scene": float(F[(var["fp32"], "scene_v1.3")] - F[(var[v], "scene_v1.3")]),
                          "reduction_taille": float(red), "retenue": bool(perte <= 0.01 and red >= 0.5)}
    H["H5"] = {}
    for j in ("interne", "scene_v1.3"):
        J = jeux[j]
        C = cal.calibrer(PR[(d, j)].astype(np.float64), T)
        o = np.argsort(-C.max(1), kind="stable")
        ok = C.argmax(1) == J.y
        n80 = int(np.ceil(0.8 * len(o)))
        r80, r100 = float(1 - ok[o[:n80]].mean()), float(1 - ok.mean())
        H["H5"][j] = {"risque_a_80": r80, "erreur_sans_abstention": r100, "retenue": bool(r80 < r100)}
    carte = all(K_(e) in conf for e in ("E1", "E2", "E3"))            # complement E3 s'il a ete gele (carte graphique d'abord), sinon dos geles
    h3 = [K_(e) if carte else fam(e, reg, bras) for e in ("E1", "E2", "E3")]
    fin = all(c in conf for c in h3)
    cout = {r["exp"]: r for r in lire("S7", "annexes", "cout_architectures_S7.csv")}
    H["H3"] = {"macro_f1": {c: {j: float(vf(c, j).mean()) for j in ("interne", "scene_v1.3")} for c in (h3 if fin else ["E%d_S5_geo_photo" % i for i in (1, 2, 3)]) if c in conf},
               "apres_reglage_fin": bool(fin and reg != "G"),
               "note": "dominance jugee dans le rapport avec la taille et la latence mesurees ; "
                       + ("configuration retenue, trois architectures entrainees sur la carte graphique (COMPLEMENT_GPU_S7.md)" if carte else
                          "configuration retenue, trois architectures (COMPLEMENT_E3_S7.md)" if fin else "dos geles, seule condition commune aux deux familles")}
    # dominance (S2) : qualite meilleure ou egale a 1 point pres sur LES DEUX jeux, et strictement meilleur en taille ou en P95
    M3, H["H3"]["dominance"] = H["H3"]["macro_f1"], {}
    par_exp = {c[:2]: c for c in M3}
    for x, y in (("E1", "E3"), ("E2", "E3")):
        if x in par_exp and y in par_exp:
            ec = {j: M3[par_exp[x]][j] - M3[par_exp[y]][j] for j in ("interne", "scene_v1.3")}
            leger = lambda u, v: int(cout[u]["octets_fp32"]) < int(cout[v]["octets_fp32"]) or float(cout[u]["total_p95_ms"]) < float(cout[v]["total_p95_ms"])
            v = "%s domine %s" % (x, y) if min(ec.values()) >= -0.01 and leger(x, y) else (
                "%s domine %s" % (y, x) if max(ec.values()) <= 0.01 and leger(y, x) else "aucune dominance : compromis a discuter")
            H["H3"]["dominance"]["%s contre %s" % (x, y)] = {"ecarts": ec, "octets": [int(cout[x]["octets_fp32"]), int(cout[y]["octets_fp32"])],
                                                            "p95_ms": [float(cout[x]["total_p95_ms"]), float(cout[y]["total_p95_ms"])], "verdict": v}
    json.dump(H, open(os.path.join(SORTIE, "evaluation_regles_H_S7.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    L += ["", "9. Regles du livrable S2 (section 6.1), telles qu'ecrites"]
    for c, v in H["H1"].items():
        L.append("   H1  %-18s gain moyen sur E0 %+.4f, par graine %s -> %s" % (c, v["gain_moyen"], " ".join("%+.3f" % x for x in v["par_graine"]), "retenue" if v["retenue"] else "NON retenue"))
    for c, v in H["H2"].items():
        L.append("   H2  %s : perte reduite a %d niveaux sur 17, test interne %+.4f, TE-scene %+.4f -> %s" % (c, len(v["niveaux_ou_la_perte_diminue"]), v["ecart_test_interne"], v["ecart_TE_scene"], "retenue" if v["retenue"] else "NON retenue"))
    L.append("   H3  reseaux compares : %s" % H["H3"]["note"].split(" ; ", 1)[1])
    for c, v in H["H3"]["macro_f1"].items():
        L.append("   H3  %-18s test interne %.4f, TE-scene %.4f" % (c, v["interne"], v["scene_v1.3"]))
    for c, v in H["H3"]["dominance"].items():
        L.append("   H3  %s : ecart %+.4f en interne, %+.4f sur TE-scene -> %s" % (c, v["ecarts"]["interne"], v["ecarts"]["scene_v1.3"], v["verdict"]))
    for c, v in H["H4"].items():
        L.append("   H4  %-5s perte test interne %+.4f, TE-scene %+.4f, taille -%.0f %% -> %s" % (c, v["perte_test_interne"], v["perte_TE_scene"], 100 * v["reduction_taille"], "retenue" if v["retenue"] else "NON retenue"))
    for c, v in H["H5"].items():
        L.append("   H5  %-11s risque a 80 %% de couverture %.4f, erreur sans abstention %.4f -> %s" % (c, v["risque_a_80"], v["erreur_sans_abstention"], "retenue" if v["retenue"] else "NON retenue"))

    # 10. analyse des erreurs demandee par le livrable S2, section 7.2 ; probabilites brutes, T n'existe que pour le fichier deploye
    er, resume = [], {}
    for r in geles:
        for j in ("interne", "scene_v1.3", "crop_principal"):
            P, y = PR[(r["modele"], j)], jeux[j].y
            p = P.argmax(1)
            ko = p != y
            top = collections.Counter((CL[a_], CL[b_]) for a_, b_ in zip(y[ko], p[ko])).most_common(3)
            fort = int((ko & (P.max(1) > 0.9)).sum())
            er.append([r["famille"], r["modele"], r["graine"], j, len(y), int(ko.sum()), fort] + ["%s > %s : %d" % (a_, b_, n) for (a_, b_), n in top] + [""] * (3 - len(top)))
            if r["type"] == "keras":
                u = resume.setdefault((r["famille"], j), [0, 0, collections.Counter()])
                u[0] += int(ko.sum()); u[1] += fort
                u[2].update((CL[a_], CL[b_]) for a_, b_ in zip(y[ko], p[ko]))
    ecrire(SORTIE, "erreurs", ["famille", "modele", "graine", "jeu", "images", "erreurs", "erreurs_confiance_sup_0.9", "confusion_1", "confusion_2", "confusion_3"], er)
    L += ["", "10. Erreurs, cinq graines cumulees (probabilites brutes) : erreurs, dont confiance > 0,9 ; confusion la plus frequente"]
    for (c, j), (e_, f_, cc) in resume.items():
        if j != "crop_principal":
            (a_, b_), n = cc.most_common(1)[0] if cc else (("-", "-"), 0)
            L.append("   %-24s %-14s %5d erreurs, dont %4d ; %s prise pour %s (%d)" % (c, jeux[j].nom, e_, f_, a_, b_, n))
    bs = []
    for v, m in var.items():
        if v == "fp32" or "fp32" not in var:
            continue
        for j, ids in (("interne", [x[0] for x in ref["interne"]]), ("scene_v1.3", [i for i, k in zip(si, m13) if k])):
            a_, b_ = PR[(var["fp32"], j)].argmax(1), PR[(m, j)].argmax(1)
            bs += [[v, j, ids[i], CL[jeux[j].y[i]], CL[a_[i]], CL[b_[i]]] for i in np.flatnonzero(a_ != b_)]
            L.append("   quantification %-5s %-14s %d decisions changees sur %d (%d corrigees, %d perdues)" % (
                v, jeux[j].nom, int((a_ != b_).sum()), len(a_), int(((a_ != b_) & (b_ == jeux[j].y)).sum()), int(((a_ != b_) & (a_ == jeux[j].y)).sum())))
    ecrire(SORTIE, "bascules", ["variante", "jeu", "id_image", "classe_vraie", "predite_fp32", "predite_variante"], bs)

    # predictions du fichier deploye, une ligne par image
    with open(os.path.join(SORTIE, "evaluation_predictions_deploye_S7.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["jeu", "id_image", "classe_vraie", "classe_predite", "confiance_calibree", "acceptee"] + ["p_" + c for c in CL])
        for j, ids in (("interne", [x[0] for x in ref["interne"]]), ("scene_v1.3", [i for i, k in zip(si, m13) if k])):
            P = PR[(d, j)].astype(np.float64)
            C = cal.calibrer(P, T)
            for i, ident in enumerate(ids):
                w.writerow([j, ident, CL[jeux[j].y[i]], CL[int(C[i].argmax())], "%.6f" % C[i].max(), int(C[i].max() >= tau)] + ["%.9g" % x for x in P[i]])
    texte = "\n".join(L) + "\n"
    open(os.path.join(SORTIE, "evaluation_finale_S7.txt"), "w", encoding="utf-8", newline="\n").write(texte)
    print(texte)
    return 0


if __name__ == "__main__":
    sys.exit(main())
