# -*- coding: utf-8 -*-
"""
PFA 07 - Jalon S7 - Figures du rapport final et du livrable 7, tracees depuis les CSV publies.
Aucun calcul de score ici : une donnee absente fait sauter la figure, avec un message.

Usage : python scripts/figures_S7.py [--seulement regimes,bras] [--annexes S7/annexes]
                                     [--evaluation S7/annexes] [--sortie S7/figures]
Couleurs : une entite garde sa couleur partout (gris = reference). Palette controlee pour les
daltoniens ; l'identite est aussi portee par le texte. Jamais deux echelles sur une figure.
"""
import argparse
import csv
import json
import os
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from matplotlib.colors import LinearSegmentedColormap  # noqa: E402

ICI = os.path.dirname(os.path.abspath(__file__))
R = os.path.dirname(ICI)
BLEU, ORANGE, AQUA, GRIS = "#257de0", "#f47230", "#00b894", "#8a8f98"
ENCRE, ENCRE2, FILET = "#191919", "#666666", "#e3e5e8"
RAMPE = LinearSegmentedColormap.from_list("bleus", ["#f5f9fe", "#cce3fd", "#7db4f2", "#257de0", "#0e3d7e"])
CL = ["alternariose", "cladosporiose", "mildiou", "saine", "septoriose"]
COURT = ["Alternariose", "Cladosporiose", "Mildiou", "Saine", "Septoriose"]
GRAINES = (42, 2025, 2026, 7, 1337)
REG = {"G": "G : dos gelé", "GP": "GP : tête prolongée", "RB": "RB : derniers blocs", "RC": "RC : réseau complet"}
CREG = {"G": GRIS, "GP": AQUA, "RB": BLEU, "RC": ORANGE}
BRAS = {"aucune": "sans augmentation", "geometrique": "géométrique", "geo_photo": "géométrique + photométrique"}
CBRAS = {"aucune": GRIS, "geometrique": BLEU, "geo_photo": ORANGE}
CEXP = {"E0": GRIS, "E1": BLEU, "E2": ORANGE, "E3": AQUA}
ARCH = {"E0": "E0, réseau maison", "E1": "E1, MobileNetV3-Small", "E2": "E2, MobileNetV3-Large", "E3": "E3, EfficientNet-B0", "E4": "E4, MobileNetV2"}
plt.rcParams.update({
    "font.family": ["Calibri", "Segoe UI", "DejaVu Sans"], "font.size": 10, "text.color": ENCRE,
    "axes.edgecolor": FILET, "axes.labelcolor": ENCRE2, "axes.titlesize": 10.5, "axes.titleweight": "bold",
    "axes.titlelocation": "left", "axes.titlecolor": ENCRE, "axes.spines.top": False, "axes.spines.right": False,
    "xtick.color": ENCRE2, "ytick.color": ENCRE2, "xtick.major.size": 0, "ytick.major.size": 0,
    "axes.grid": True, "grid.color": FILET, "grid.linewidth": 0.7, "axes.axisbelow": True,
    "lines.linewidth": 2, "lines.solid_capstyle": "round", "figure.dpi": 100, "savefig.dpi": 200,
    "legend.frameon": False, "legend.fontsize": 9.5, "savefig.bbox": "tight", "savefig.pad_inches": 0.08})
O = None
fr = lambda x, n=3: ("%.*f" % (n, x)).replace(".", ",").replace("-", "−")
virgule = matplotlib.ticker.FuncFormatter(lambda v, _p: ("%g" % round(v, 4)).replace(".", ",").replace("-", "−"))


def lire(dossier, nom):
    ch = os.path.join(R, dossier, nom)
    if not os.path.exists(ch):
        raise FileNotFoundError(os.path.join(dossier, nom))
    return list(csv.DictReader(open(ch, encoding="utf-8")))


def ecrire(fig, nom):
    os.makedirs(os.path.join(R, O.sortie), exist_ok=True)
    fig.savefig(os.path.join(R, O.sortie, nom + ".png"), facecolor="white")
    plt.close(fig)
    print("ecrit : %s.png" % nom)


def points(etape, noms, etiquettes, couleurs, fichier):
    """F et R : graines, moyenne et IC95 hierarchique, une ligne par configuration"""
    L = {(r["configuration"], r["indicateur"]): r for r in lire(O.annexes, "configurations_S7_%s.csv" % etape)}
    fig, axes = plt.subplots(1, 2, figsize=(7.2, 0.52 * len(noms) + 1.0), sharey=True)
    for ax, m, titre in zip(axes, ("F", "R"), ("F : macro-F1 sans perturbation", "R : indice de robustesse")):
        for k, n in enumerate(noms):
            r = L[(n, m)]
            v = [float(r["graine_%d" % g]) for g in GRAINES]
            y = len(noms) - 1 - k
            ax.plot([float(r["ic_hier_bas"]), float(r["ic_hier_haut"])], [y, y], color=couleurs[k], lw=2, zorder=2)
            ax.scatter(v, [y - 0.24] * 5, s=20, facecolor="white", edgecolor=couleurs[k], lw=1.1, zorder=3)
            ax.scatter([float(r["moyenne"])], [y], s=70, color=couleurs[k], edgecolor="white", lw=1.4, zorder=4)
            ax.annotate(fr(float(r["moyenne"])), (float(r["moyenne"]), y), xytext=(0, 7), textcoords="offset points",
                        ha="center", fontsize=9, color=ENCRE)
        ax.set_title(titre)
        ax.set_yticks(range(len(noms)))
        ax.set_yticklabels(etiquettes[::-1], color=ENCRE)
        ax.set_ylim(-0.55, len(noms) - 0.4)
        ax.grid(axis="y", visible=False)
        ax.xaxis.set_major_formatter(virgule)
        ax.xaxis.set_major_locator(matplotlib.ticker.MaxNLocator(5))
    fig.tight_layout(w_pad=2)
    ecrire(fig, fichier)


FAM = [("flou", "Flou (rayon)", False), ("bruit", "Bruit (écart-type)", False), ("jpeg", "JPEG (qualité)", True),
       ("recadrage", "Recadrage (part du côté)", True), ("luminosite", "Luminosité (facteur)", None), ("contraste", "Contraste (facteur)", None)]


def courbes(etape, noms, etiquettes, couleurs, fichier):
    """Six familles ; macro-F1 moyen des cinq graines a chaque niveau"""
    V = {(r["configuration"], r["condition"]): float(r["moyenne"]) for r in lire(O.annexes, "niveaux_S7_%s.csv" % etape)}
    fig, axes = plt.subplots(2, 3, figsize=(7.2, 4.3), sharey=True)
    for ax, (f, titre, decroit) in zip(axes.flat, FAM):
        niv = sorted({float(c.split("_")[1]) for _n, c in V if c.startswith(f + "_")}, reverse=bool(decroit))
        if decroit is None:                                   # facteur : 1 = image d'origine, au milieu
            x = sorted(niv + [1.0])
            cond = ["reference" if v == 1.0 else "%s_%g" % (f, v) for v in x]
            lab = ["%g" % v for v in x]
        else:
            cond = ["reference"] + ["%s_%g" % (f, v) for v in niv]
            lab = ["origine"] + ["%g" % v for v in niv]
        for n, c in zip(noms, couleurs):
            ax.plot(range(len(cond)), [V[(n, q)] for q in cond], color=c, marker="o", ms=5, mec="white", mew=0.8,
                    zorder=2 if c == GRIS else 3)
        if decroit is None:
            ax.axvline(lab.index("1"), color=ENCRE2, lw=1, ls=(0, (4, 3)), zorder=1)
        ax.set_xticks(range(len(cond)))
        ax.set_xticklabels([t.replace(".", ",") for t in lab], fontsize=8.5)
        ax.set_title(titre)
        ax.grid(axis="x", visible=False)
        ax.yaxis.set_major_formatter(virgule)
    for ax in axes[:, 0]:
        ax.set_ylabel("macro-F1")
    h = [plt.Line2D([], [], color=c, marker="o", ms=6, mec="white") for c in couleurs]
    fig.legend(h, etiquettes, loc="upper center", ncol=len(noms), bbox_to_anchor=(0.5, 1.045), handlelength=1.6, columnspacing=1.6)
    fig.tight_layout(h_pad=1.4, w_pad=1.0)
    ecrire(fig, fichier)


def decisions():
    return json.load(open(os.path.join(R, O.annexes, "decisions_S7.json"), encoding="utf-8"))


def f_regimes():
    n = ["E1_%s_aucune" % r for r in REG]
    points("regime", n, list(REG.values()), list(CREG.values()), "fig_regimes_S7")
    courbes("regime", n, list(REG.values()), list(CREG.values()), "fig_courbes_regimes_S7")


def f_apprentissage():
    """Courbes d'apprentissage des vingt modeles E1 sans augmentation : une ligne par graine, rond = epoque gardee"""
    doss = {"G": "resultats/ablation_S6/aucune", **{g: "resultats/S7/E1_%s_aucune" % g for g in ("GP", "RB", "RC")}}
    fig, axes = plt.subplots(2, 4, figsize=(7.2, 3.9), sharey="row")
    for j, (g, dos) in enumerate(doss.items()):
        for gr in GRAINES:
            L = lire(dos, "courbes_E1_graine%d.csv" % gr)
            e = [int(r["epoque"]) for r in L]
            f = [float(r["macro_f1_val"]) for r in L]
            m = int(np.argmax(f))
            axes[0, j].plot(e, f, color=BLEU, lw=1.1, alpha=0.75)
            axes[0, j].scatter([e[m]], [f[m]], s=26, color=BLEU, edgecolor="white", lw=0.8, zorder=4)
            axes[1, j].plot(e, [float(r["perte"]) for r in L], color=GRIS, lw=1.1, alpha=0.85)
            axes[1, j].plot(e, [float(r["perte_val"]) for r in L], color=ORANGE, lw=1.1, alpha=0.85)
        axes[0, j].set_title(REG[g].replace(" : ", "\n"), fontsize=9.5)
        for a in axes[:, j]:
            a.xaxis.set_major_locator(matplotlib.ticker.MaxNLocator(4, integer=True))
            a.yaxis.set_major_formatter(virgule)
        axes[1, j].set_xlabel("époque")
    axes[0, 0].set_ylabel("macro-F1, validation")
    axes[1, 0].set_ylabel("perte (échelle log)")
    axes[1, 0].set_yscale("log")
    axes[1, 0].yaxis.set_major_formatter(virgule)
    axes[1, 0].yaxis.set_minor_formatter(matplotlib.ticker.NullFormatter())
    h = [plt.Line2D([], [], color=c, lw=2) for c in (GRIS, ORANGE)]
    fig.legend(h, ["perte d'apprentissage", "perte de validation"], loc="lower center", ncol=2, bbox_to_anchor=(0.5, -0.045), handlelength=1.6)
    fig.tight_layout(h_pad=1.0, w_pad=0.6)
    ecrire(fig, "fig_apprentissage_S7")


def f_bras():
    g = decisions()["regime"]["choix"]
    n = ["E1_%s_%s" % (g, b) for b in BRAS]
    points("bras", n, list(BRAS.values()), list(CBRAS.values()), "fig_bras_S7")
    courbes("bras", n, list(BRAS.values()), list(CBRAS.values()), "fig_courbes_bras_S7")


def f_architecture():
    d = decisions()
    n = ["%s_%s_%s" % (e, d["regime"]["choix"], d["bras"]["choix"]) for e in ("E1", "E2")]
    points("architecture", n, [ARCH["E1"], ARCH["E2"]], [CEXP["E1"], CEXP["E2"]], "fig_architecture_S7")
    courbes("architecture", n, [ARCH["E1"], ARCH["E2"]], [CEXP["E1"], CEXP["E2"]], "fig_courbes_architecture_S7")


def f_campagne():
    """Campagne S5 : cinq graines par architecture, dos gele"""
    L = [r for r in lire(O.annexes, "configurations_S7_retrospective.csv") if "_S5_" in r["configuration"]]
    e0 = lire(O.annexes, "references_E0_S7.csv") if os.path.exists(os.path.join(R, O.annexes, "references_E0_S7.csv")) else []
    ref = os.path.join(R, O.annexes, "configurations_S7_reference.csv")
    b0 = next((r for r in lire(O.annexes, "configurations_S7_reference.csv") if r["configuration"].startswith("E0")), None) if os.path.exists(ref) else None
    lignes = [("E0", [float(r["macro_f1"]) for r in e0 if r["serie"] == "F4"], *((float(b0["ic_hier_bas"]), float(b0["ic_hier_haut"])) if b0 else (None, None)))] if e0 else []
    lignes += [(r["configuration"][:2], [float(r["graine_%d" % g]) for g in GRAINES], float(r["ic_hier_bas"]), float(r["ic_hier_haut"])) for r in L]
    fig, ax = plt.subplots(figsize=(6.4, 0.5 * len(lignes) + 0.7))
    for k, (e, v, b, h) in enumerate(lignes):
        y, c = len(lignes) - 1 - k, GRIS if e == "E0" else BLEU
        if b is not None:
            ax.plot([b, h], [y, y], color=c, lw=2)
        ax.scatter(v, [y - 0.24] * len(v), s=20, facecolor="white", edgecolor=c, lw=1.1, zorder=3)
        ax.scatter([np.mean(v)], [y], s=70, color=c, edgecolor="white", lw=1.4, zorder=4)
        ax.annotate(fr(np.mean(v)), (np.mean(v), y), xytext=(0, 7), textcoords="offset points", ha="center", fontsize=9)
    ax.set_yticks(range(len(lignes)))
    ax.set_yticklabels([ARCH[l[0]] for l in lignes][::-1], color=ENCRE)
    ax.set_ylim(-0.55, len(lignes) - 0.4)
    ax.grid(axis="y", visible=False)
    ax.xaxis.set_major_formatter(virgule)
    ax.set_xlabel("macro-F1 de validation")
    ecrire(fig, "fig_architectures_geles_S7")


def f_fiabilite():
    L = lire(O.calibration, "fiabilite_S7.csv")
    fig, axes = plt.subplots(2, 2, figsize=(6.4, 3.9), sharex=True, gridspec_kw={"height_ratios": [3.2, 1]})
    for j, (etat, titre) in enumerate((("brut", "Avant calibration"), ("calibre hors pli", "Après calibration, hors pli"))):
        v = [r for r in L if r["etat"] == etat and r["exactitude"]]
        w = [r for r in v if int(r["effectif"]) >= 10]
        x, y = [float(r["confiance_moyenne"]) for r in w], [float(r["exactitude"]) for r in w]
        ax, bas = axes[0, j], axes[1, j]
        ax.plot([0.2, 1], [0.2, 1], color=ENCRE2, lw=1.2, ls=(0, (4, 3)))
        if j == 0:
            ax.annotate("confiance = exactitude", (0.42, 0.42), xytext=(4, -13), textcoords="offset points", fontsize=8.5, color=ENCRE2, rotation=0)
        ax.plot(x, y, color=BLEU, marker="o", ms=7, mec="white", mew=1)
        ax.set_title(titre)
        ax.set_ylim(0.15, 1.04)
        bas.bar([(float(r["de"]) + float(r["a"])) / 2 for r in v], [int(r["effectif"]) for r in v],
                width=[0.86 * (float(r["a"]) - float(r["de"])) for r in v], color=BLEU)
        bas.set_xlabel("confiance annoncée")
        bas.set_xlim(0.2, 1.01)
        bas.grid(axis="x", visible=False)
        for a in (ax, bas):
            a.xaxis.set_major_formatter(virgule)
            a.yaxis.set_major_formatter(virgule)
    axes[0, 0].set_ylabel("exactitude observée")
    axes[1, 0].set_ylabel("images")
    for l in (0, 1):
        h = max(axes[l, 0].get_ylim()[1], axes[l, 1].get_ylim()[1])
        for j in (0, 1):
            axes[l, j].set_ylim(axes[l, j].get_ylim()[0], h)
        axes[l, 1].set_yticklabels([])
    fig.tight_layout(h_pad=0.6, w_pad=1.4)
    ecrire(fig, "fig_fiabilite_S7")


JEU = {"interne": ("Test interne (PlantVillage)", BLEU), "scene_v1.3": ("Test externe (TE-scène, PlantDoc)", ORANGE)}


def f_fiabilite_tests():
    """livrable S2, section 7.3 : courbes separees pour le test interne et le test externe, avant et apres calibration"""
    L = lire(O.evaluation, "evaluation_fiabilite_S7.csv")
    fig, axes = plt.subplots(2, 2, figsize=(6.4, 3.9), sharex=True, gridspec_kw={"height_ratios": [3.2, 1]})
    for k, (j, (titre, _c)) in enumerate(JEU.items()):
        ax, bas = axes[0, k], axes[1, k]
        ax.plot([0.2, 1], [0.2, 1], color=ENCRE2, lw=1.2, ls=(0, (4, 3)))
        for etat, c, lib in (("brut", GRIS, "avant calibration"), ("calibre", BLEU, "après calibration")):
            v = [r for r in L if r["jeu"] == j and r["etat"] == etat and r["exactitude"]]
            w = [r for r in v if int(r["effectif"]) >= 10]                 # sous dix images, une exactitude ne veut rien dire
            ax.plot([float(r["confiance_moyenne"]) for r in w], [float(r["exactitude"]) for r in w], color=c, marker="o", ms=6.5, mec="white", mew=1, label=lib)
            if etat == "calibre":
                bas.bar([(float(r["de"]) + float(r["a"])) / 2 for r in v], [int(r["effectif"]) for r in v], width=[0.86 * (float(r["a"]) - float(r["de"])) for r in v], color=c)
        ax.set_title(titre)
        ax.set_ylim(-0.03, 1.04)
        bas.set_xlabel("confiance annoncée")
        bas.set_xlim(0.2, 1.01)
        bas.grid(axis="x", visible=False)
        for a in (ax, bas):
            a.xaxis.set_major_formatter(virgule)
            a.yaxis.set_major_formatter(virgule)
    axes[0, 0].set_ylabel("exactitude observée")
    axes[1, 0].set_ylabel("images")
    axes[0, 1].set_yticklabels([])
    fig.tight_layout(h_pad=0.6, w_pad=1.4)
    fig.legend(*axes[0, 0].get_legend_handles_labels(), loc="lower center", bbox_to_anchor=(0.52, 0.985), ncol=2)
    ecrire(fig, "fig_fiabilite_tests_S7")


def f_risque():
    L = lire(O.evaluation, "evaluation_courbe_risque_S7.csv")
    A, K = ({r["jeu"]: r for r in lire(O.evaluation, n) if r["type"] == "global"} for n in ("evaluation_abstention_S7.csv", "evaluation_abstention_controle_S7.csv"))
    fig, ax = plt.subplots(figsize=(7.4, 3.6))
    leg = []
    for j, (nom, c) in JEU.items():
        v = [(float(r["couverture"]), float(r["risque"])) for r in L if r["jeu"] == j]
        n = len(v)
        v = [p for k, p in enumerate(v) if k >= 9]                  # sous dix reponses, le rapport n'a pas de sens
        ax.plot([100 * p[0] for p in v], [100 * p[1] for p in v], color=c)
        for q, a in enumerate((A[j], K[j])):                         # plein : seuil livre ; cercle vide : seuil de controle
            if not a["risque"]:                                      # aucune reponse : pas de point
                continue
            ax.scatter([100 * float(a["couverture"])], [100 * float(a["risque"])], s=80, color="white" if q else c, edgecolor=c if q else "white", lw=1.8 if q else 1.6, zorder=5 + (not q), clip_on=False)
        # les valeurs dans la legende, au-dessus du graphique : aucune etiquette ne peut couvrir une courbe
        noms = ["● seuil livré", "○ seuil de contrôle"]
        val = [(100 * float(a["couverture"]), "%s %% d'erreurs" % fr(100 * float(a["risque"]), 1) if a["risque"] else "aucune") for a in (A[j], K[j])]
        leg.append(plt.Line2D([], [], color=c, lw=2.2, label=nom + "".join("\n%s : %s %% de réponses, %s" % (t, fr(p, 0), e) for t, (p, e) in zip(noms, val))))
    ax.legend(handles=leg, loc="lower left", bbox_to_anchor=(-0.02, 1.0), ncol=2, frameon=False, fontsize=8.6, handlelength=1.3, columnspacing=1.2, labelspacing=0.2)
    ax.set_xlabel("part des images qui reçoivent une réponse (%)")
    ax.set_ylabel("erreurs parmi les réponses (%)")
    ax.set_xlim(0, 102)
    ax.set_ylim(bottom=0)
    ecrire(fig, "fig_risque_couverture_S7")


def f_confusions():
    D = json.load(open(os.path.join(R, O.evaluation, "evaluation_confusions_S7.json"), encoding="utf-8"))
    d = [k.split("|")[0] for k in D if k.startswith("deploye")]
    nom = d[0]
    fig, axes = plt.subplots(1, 2, figsize=(7.2, 3.5), sharey=True)
    for ax, (j, t) in zip(axes, (("interne", "Test interne"), ("scene_v1.3", "Test externe (TE-scène v1.3)"))):
        M = np.array(D["%s|%s" % (nom, j)], float)
        P = M / np.maximum(1, M.sum(1, keepdims=True))
        ax.imshow(P, cmap=RAMPE, vmin=0, vmax=1, aspect="auto")
        for a in range(5):
            for b in range(5):
                ax.text(b, a, "%d" % M[a, b], ha="center", va="center", fontsize=9.5, color="white" if P[a, b] > 0.55 else ENCRE)
        ax.set_xticks(range(5)); ax.set_yticks(range(5))
        ax.set_xticklabels(COURT, rotation=32, ha="right"); ax.set_yticklabels(COURT)
        ax.set_xticks(np.arange(-.5, 5), minor=True); ax.set_yticks(np.arange(-.5, 5), minor=True)
        ax.grid(False); ax.grid(which="minor", color="white", lw=2); ax.tick_params(which="minor", length=0)
        for s in ax.spines.values():
            s.set_visible(False)
        ax.set_title(t)
        ax.set_xlabel("classe prédite")
    axes[0].set_ylabel("classe vraie")
    fig.tight_layout(w_pad=1.5)
    ecrire(fig, "fig_confusions_S7")


def nom_famille(f):
    if f == "E0":
        return ARCH["E0"]
    e, r, b = f.split("_", 2)
    return "%s, %s, %s" % (e, "S5 (gelé)" if r == "S5" else r, BRAS[b])


def f_interne_externe():
    L = [r for r in lire(O.evaluation, "evaluation_configurations_S7.csv") if r["jeu"] in JEU]
    fam = [f for f in dict.fromkeys(r["famille"] for r in L) if not f.endswith("_carte")]      # la serie de la carte graphique ne se compare qu'a elle-meme
    V = {(r["famille"], r["jeu"]): r for r in L}
    d = ("E1_S5_geo_photo", "E1_G_geo_photo")                            # meme configuration, entrainee en S5 puis en S6 : memes reponses, une seule ligne
    if all(x in fam for x in d) and all(V[(d[0], j)]["moyenne"] == V[(d[1], j)]["moyenne"] for j in JEU):
        fam.remove(d[0])
    fam.sort(key=lambda f: float(V[(f, "scene_v1.3")]["moyenne"]))
    fig, ax = plt.subplots(figsize=(7.0, 0.33 * len(fam) + 1.3))
    n = [int(r["support"]) for r in lire(O.evaluation, "evaluation_par_classe_S7.csv") if r["modele"] == "deploye" and r["jeu"] == "scene_v1.3"]
    if len(n) == 5:                                                      # macro-F1 attendu si chaque reponse est tiree au hasard parmi cinq
        h = sum(2 * 0.2 * (x / sum(n)) / (0.2 + x / sum(n)) for x in n) / 5
        ax.axvline(h, color="#6b7280", lw=1.1, ls=(0, (4, 3)), zorder=0)
        ax.annotate("réponses au hasard : %s" % fr(h, 2), (h, -0.72), xytext=(5, 0), textcoords="offset points", ha="left", va="center", fontsize=8.8, color="#5b6068")
    for y, f in enumerate(fam):
        a, b = V[(f, "interne")], V[(f, "scene_v1.3")]
        ax.plot([float(b["moyenne"]), float(a["moyenne"])], [y, y], color="#cfd3d8", lw=1.6, zorder=1)
        for r, c in ((a, BLEU), (b, ORANGE)):
            ax.plot([float(r["ic_hier_bas"]), float(r["ic_hier_haut"])], [y, y], color=c, lw=2, zorder=2)
            ax.scatter([float(r["moyenne"])], [y], s=62, color=c, edgecolor="white", lw=1.4, zorder=3)
        ax.annotate(fr(float(b["moyenne"])), (float(b["ic_hier_bas"]), y), xytext=(-5, 0), textcoords="offset points", ha="right", va="center", fontsize=8.8,
                    bbox=dict(boxstyle="square,pad=0.1", fc="white", ec="none"))
        ax.annotate(fr(float(a["moyenne"])), (float(a["ic_hier_haut"]), y), xytext=(5, 0), textcoords="offset points", ha="left", va="center", fontsize=8.8)
    ax.set_yticks(range(len(fam)))
    ax.set_yticklabels([nom_famille(f) for f in fam], color=ENCRE)
    ax.set_xlim(0, 1.04)
    ax.set_ylim(-1.05 if len(n) == 5 else -0.6, len(fam) - 0.4)
    ax.grid(axis="y", visible=False)
    ax.xaxis.set_major_formatter(virgule)
    ax.set_xlabel("macro-F1, moyenne des cinq graines et intervalle à 95 %")
    h = [plt.Line2D([], [], color=c, marker="o", ms=7, mec="white") for c in (ORANGE, BLEU)]
    ax.legend(h, [JEU["scene_v1.3"][0], JEU["interne"][0]], loc="lower center", bbox_to_anchor=(0.42, 1.0), ncol=2)
    ecrire(fig, "fig_interne_externe_S7")


def f_feuille():
    L = lire(O.annexes, "fond_feuille_S7.csv")
    m = O.modele_feuille or [r["modele"] for r in L if r["image"] == "image_entiere"][-1]
    v = lambda im, s="": next(float(r["macro_f1"]) for r in L if r["modele"] == m and r["image"] == im and r["seuil_saturation"] == s)
    b = [("Image entière", v("image_entiere"), GRIS), ("Feuille seule, fond effacé", v("feuille_seule", "0.2"), BLEU),
         ("Fond seul, feuille effacée", v("fond_seul", "0.2"), BLEU),
         ("Témoin : même masque, mal placé", v("fond_seul_masque_decale", "0.2"), GRIS),
         ("Huit pixels du bord, autre modèle", float(L[0]["macro_f1"]), BLEU), ("Toujours la classe majoritaire", float(L[1]["macro_f1"]), GRIS)]
    fig, ax = plt.subplots(figsize=(6.4, 2.4))
    ax.barh(range(len(b))[::-1], [x[1] for x in b], color=[x[2] for x in b], height=0.56)
    for k, x in enumerate(b):
        ax.annotate(fr(x[1]), (x[1], len(b) - 1 - k), xytext=(5, 0), textcoords="offset points", va="center", fontsize=9.5)
    ax.set_yticks(range(len(b))[::-1])
    ax.set_yticklabels([x[0] for x in b], color=ENCRE)
    ax.set_xlim(0, 1.05)
    ax.grid(axis="y", visible=False)
    ax.xaxis.set_major_formatter(virgule)
    ax.set_xlabel("macro-F1 de validation")
    ecrire(fig, "fig_feuille_fond_S7")


def f_latence():
    L = [r for r in lire(O.annexes, "latence_android_S7.csv") if r["lot"] == "lot60"]
    exact = json.load(open(os.path.join(O.annexes, "latence_android_S7.json"), encoding="utf-8"))       # un seul arrondi
    s = [("lecture et redimensionnement", ("decodage", "redimensionnement", "normalisation"), AQUA), ("inférence", ("inference",), BLEU), ("décision", ("decision",), ORANGE)]
    s[2] = ("décision (%s ms au plus)" % fr(max(float(r["decision_mediane_ms"]) for r in L), 2),) + s[2][1:]        # trop courte pour se voir
    fig, ax = plt.subplots(figsize=(6.6, 0.42 * len(L) + 1.0))
    for y, r in enumerate(reversed(L)):
        g = 0.0
        for _n, c, coul in s:
            w = sum(float(r["%s_mediane_ms" % q]) for q in c)
            ax.barh([y], [w], left=[g], color=coul, height=0.52, edgecolor="white", lw=1.4)
            g += w
        e = exact.get(r["modele"], {"mediane": r["total_mediane_ms"], "p95": r["total_p95_ms"]})
        ax.annotate("%s ms (P95 : %s)" % (fr(float(e["mediane"]), 1), fr(float(e["p95"]), 1)), (g, y), xytext=(5, 0), textcoords="offset points", va="center", fontsize=9)
    ax.set_yticks(range(len(L)))
    nom = lambda p: "%s, fichier de S6" % p[1] if p[0] == "S6" else "%s, %s, %s" % (p[0], p[1], p[-1].upper())        # E2_RC_aucune_g42_fp16 -> E2, RC, FP16
    ax.set_yticklabels([nom(r["modele"].split("_")) for r in reversed(L)], color=ENCRE)
    ax.set_xlim(0, 1.35 * max(float(r["total_mediane_ms"]) for r in L))
    ax.grid(axis="y", visible=False)
    ax.set_xlabel("médiane par image, en millisecondes")
    ax.legend([plt.Rectangle((0, 0), 1, 1, color=x[2]) for x in s], [x[0] for x in s], loc="lower center", bbox_to_anchor=(0.4, 1.0), ncol=3)
    ecrire(fig, "fig_latence_S7")


def f_endurance():
    L = lire(O.annexes, "endurance_android_S7.csv")
    S = list(dict.fromkeys(r["seance"] for r in L))
    fig, axes = plt.subplots(1, 2, figsize=(7.2, 2.7))
    for s, c in zip(S, (BLEU, ORANGE, AQUA, GRIS)):
        v = [r for r in L if r["seance"] == s]
        x = [int(r["minute"]) for r in v]
        axes[0].plot(x, [float(r["total_p95_ms"]) for r in v], color=c, marker="o", ms=5, mec="white")
        axes[1].plot(x, [float(r["temperature_batterie_c"]) for r in v], color=c, marker="o", ms=5, mec="white")
    axes[0].set_title("P95 par image et par minute (ms)")
    axes[1].set_title("Température de la batterie (°C)")
    axes[0].set_ylim(0, 1.15 * max(float(r["total_p95_ms"]) for r in L))
    axes[1].margins(y=0.08)
    source = {r["seance"]: r.get("source", "") for r in L}
    # deux seances sur les memes images donnent la meme duree a une fraction de milliseconde pres : on le dit, sinon la premiere courbe semble absente
    p = {s: [float(r["total_p95_ms"]) for r in L if r["seance"] == s] for s in S}
    # valeur ecrite sur la figure : P95 de la seance entiere, la meme que dans le texte (la moyenne des minutes differe d'une milliseconde)
    with open(os.path.join(O.annexes, "endurance_android_S7.json"), encoding="utf-8") as g:
        entiere = {str(x["seance"]): x["p95_seance_ms"] for x in json.load(g)["seances"]}
    lot = [s for s in S if source[s] == "lot"]
    if len(lot) == 2 and max(abs(a - b) for a, b in zip(p[lot[0]], p[lot[1]])) < 5:
        axes[0].annotate("séances %s et %s : %s ms, courbes superposées" % (lot[0], lot[1], fr(sum(p[lot[0]] + p[lot[1]]) / 20, 0)), (1, p[lot[0]][0]), (0, 8), textcoords="offset points", color=ENCRE, fontsize=8.5)
    for s in S:
        if source[s] == "camera":
            axes[0].annotate("séance %s : %s ms, sans la prise de vue" % (s, fr(entiere[s], 0)), (1, p[s][0]), (0, -16), textcoords="offset points", color=ENCRE, fontsize=8.5)
    for a in axes:
        a.set_xlabel("minute de la séance")
        a.yaxis.set_major_formatter(virgule)
    fig.legend([plt.Line2D([], [], color=c, marker="o", mec="white") for _s, c in zip(S, (BLEU, ORANGE, AQUA, GRIS))], ["séance %s%s" % (s, " (appareil photo)" if source[s] == "camera" else "") for s in S],
               loc="upper center", ncol=len(S), bbox_to_anchor=(0.5, 1.07))
    fig.tight_layout(w_pad=2)
    ecrire(fig, "fig_endurance_S7")


def f_exemples():
    """Une image de validation, au niveau moyen et au niveau le plus fort de chaque famille"""
    sys.path.insert(0, ICI)
    from PIL import Image
    import donnees
    import perturbations_S7 as pt
    val = donnees.lire_partition(R, "val_S3.csv")
    k = next(i for i, r in enumerate(val) if "septoriose" in r)
    x = np.asarray(Image.open(donnees.chemin_image(R, val[k][0])).convert("RGB").resize((224, 224), Image.BILINEAR), dtype=np.float32)
    fig, axes = plt.subplots(2, 6, figsize=(7.2, 3.0))
    niv = {"flou": (1, 3), "bruit": (10, 30), "jpeg": (50, 10), "recadrage": (0.75, 0.5), "luminosite": (0.8, 0.4), "contraste": (0.75, 0.35)}
    for c, (f, titre, _d) in enumerate(FAM):
        for l in (0, 1):
            ax = axes[l, c]
            ax.imshow(pt.perturber(f, niv[f][l], x, k).astype(np.uint8))
            ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
            for s in ax.spines.values():
                s.set_visible(False)
            if l == 0:
                ax.set_title(titre.split(" (")[0], fontsize=9.5)
            ax.set_xlabel(("%g" % niv[f][l]).replace(".", ","), fontsize=8.8, labelpad=2)
    fig.tight_layout(h_pad=1.3, w_pad=0.4)
    ecrire(fig, "fig_exemples_perturbations_S7")


def f_gradcam():
    """Cinq reponses justes, cinq erreurs tres sures, cinq cartes hors de la feuille : tirage au hasard de gradcam_S7.py"""
    ch = os.path.join(R, "resultats", "S7", "gradcam_val", "selection.npz")
    if not os.path.exists(ch):
        raise FileNotFoundError(ch)
    z = np.load(ch)
    G = [(g, t) for g, t in (("correctes", "Réponses justes"), ("erreurs_confiantes", "Erreurs, confiance > 0,9"), ("carte_hors_feuille", "Carte surtout hors\nde la feuille")) if (z["groupe"] == g).any()]
    fig, axes = plt.subplots(len(G), 5, figsize=(7.2, 1.72 * len(G)), squeeze=False)
    nom = dict(zip(CL, COURT))
    for l, (g, t) in enumerate(G):
        idx = np.flatnonzero(z["groupe"] == g)
        for c in range(5):
            ax = axes[l, c]
            ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
            for s in ax.spines.values():
                s.set_visible(False)
            if c == 0:
                ax.set_ylabel(t, fontsize=9.5, color=ENCRE, fontweight="bold")
            if c >= len(idx):
                continue
            i = idx[c]
            ax.imshow(z["images"][i].astype(float).mean(-1), cmap="gray", vmin=0, vmax=255)
            m = z["cartes"][i].astype(float)
            q = np.zeros(m.shape + (4,)); q[..., :3] = matplotlib.colors.to_rgb(ORANGE); q[..., 3] = 0.85 * m / (m.max() + 1e-12)
            ax.imshow(q)
            v, p, s = nom[str(z["vraie"][i])], nom[str(z["predite"][i])], fr(float(z["confiance"][i]), 2)
            ax.set_xlabel("%s\n%s" % (v, s) if v == p else "%s\n→ %s, %s" % (v, p.lower(), s), fontsize=8.2, labelpad=2)
    fig.tight_layout(h_pad=0.8, w_pad=0.4)
    ecrire(fig, "fig_gradcam_S7")


FIGURES = {k[2:]: v for k, v in list(globals().items()) if k.startswith("f_")}


def main():
    global O
    ap = argparse.ArgumentParser()
    ap.add_argument("--seulement", default="")
    ap.add_argument("--annexes", default="S7/annexes")
    ap.add_argument("--calibration", default="S7/annexes")
    ap.add_argument("--evaluation", default="S7/annexes")
    ap.add_argument("--sortie", default="S7/figures")
    ap.add_argument("--modele-feuille", default="")
    O = ap.parse_args()
    manque = 0
    for n in [x for x in O.seulement.split(",") if x] or FIGURES:
        try:
            FIGURES[n]()
        except (FileNotFoundError, KeyError, StopIteration, IndexError) as e:
            manque += 1
            print("saute  : %-18s donnee absente : %s" % (n, e))
    return 1 if manque else 0


if __name__ == "__main__":
    sys.exit(main())
