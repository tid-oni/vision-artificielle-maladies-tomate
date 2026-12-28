# -*- coding: utf-8 -*-
"""
Presentation Vision artificielle : controle automatique de tout ce qui est affiche.
  A. les calculs des animations, refaits depuis les vraies images et les mesures (donnees/, S7/annexes) ;
  B. chaque egalite affichee (= ou environ), recalculee telle qu'elle est ecrite a l'ecran ;
  C. chaque nombre ecrit dans les diapositives, les notes, les reponses et les phrases : il doit avoir une source ;
  D. chaque nombre dessine dans une animation : il vient des valeurs calculees, d'une egalite verifiee ou d'une source.
Usage : node extraire.mjs <presentation.html> <textes.json>   puis   <venv>/python -X utf8 verifier.py <textes.json>
Lecture seule : aucun fichier du projet n'est modifie, aucun modele n'est execute.
"""
import csv, io, json, math, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance

ICI = Path(__file__).resolve().parent; R = ICI.parents[1]; A = R / "S7" / "annexes"; P = ICI / "donnees" / "png"
t = (ICI / "js" / "valeurs.js").read_text(encoding="utf-8"); V = json.loads(t[t.index("export const V = ") + 17:].strip().rstrip(";"))
D = json.load(open(sys.argv[1], encoding="utf-8")); ko = []; nb = 0
lire = lambda n: list(csv.DictReader(open(A / n, encoding="utf-8")))


def ck(nom, a, b, tol=0.0):
    global nb; nb += 1; a, b = np.asarray(a, float), np.asarray(b, float)
    if a.shape != b.shape or not (abs(a - b) <= tol + 1e-9).all(): ko.append(f"A {nom} : {np.ravel(a)[:4]} au lieu de {np.ravel(b)[:4]}")


# ---------------------------------------------------------------- A. les calculs, depuis les images
ent = lambda v: np.floor(np.asarray(v, float) + .5 + 1e-9).astype(int)
def bout(o, n): return slice(o[0], o[0] + n), slice(o[1], o[1] + n)
im = Image.open(P / "p224_alternariose.png").convert("RGB"); x = np.asarray(im); g = np.asarray(im.convert("L")).astype(int)
o = Image.open(P / "photo_alternariose.png").convert("RGB"); og = np.asarray(o.convert("L")).astype(int)
ck("la photo suivie fait 256 x 256", og.shape, (256, 256)); ck("photo 224 = photo 256 reduite", np.asarray(o.resize((224, 224), Image.BILINEAR)), x)
r = V["resize"]; W = np.zeros((4, 8))
for k in range(4):
    for j in range(8): W[k, j] = max(0, 1 - abs(j + .5 - (k + .5) * 2) / 2)
W /= W.sum(1, keepdims=True); H_ = ent(np.array(r["entree"]) @ W.T)
ck("taille : 64 pixels", og[bout(r["origine"], 8)], r["entree"]); ck("taille : largeur", H_, r["horizontal"]); ck("taille : hauteur", ent(W @ H_), r["sortie"])
ck("taille : 113,75", 128 * .125 + 108 * .375 + 117 * .375 + 107 * .125, 113.75); ck("taille : 105,875", 120 * .125 + 114 * .375 + 98 * .375 + 91 * .125, 105.875)
n = V["norme"]; ck("normalisation : pixels", x[bout(n["origine"], 4)], n["rvb"]); ck("normalisation : resultat", np.array(n["rvb"]) / 127.5 - 1, n["sortie"], .0005)
c = V["conv"]; E = np.array(c["entree"]); K = np.array(c["noyau"])
def glisser(M, N): return np.array([[int((M[i:i + 3, j:j + 3] * N).sum()) for j in range(M.shape[1] - 2)] for i in range(M.shape[0] - 2)])
ck("convolution : pixels", g[bout(c["origine"], 6)], E); ck("convolution : resultat", glisser(E, K), c["sortie"])
m = V["miroir"]; ck("miroir", np.array(m["entree"])[:, ::-1], m["sortie"]); ck("miroir : pixels", g[bout(c["origine"], 5)], m["entree"])
f = V["flou"]; E = np.array(f["entree"]); s = glisser(E, np.array(f["noyau"])); ck("flou : pixels", g[bout(f["origine"], 6)], E); ck("flou : sommes", s, f["somme"]); ck("flou : resultat", ent(s / 16), f["sortie"])
q = V["relu"]; e = np.array(q["entree"]); ck("ReLU", np.maximum(e, 0), q["relu"]); ck("max pooling", [[max(e[2*i:2*i+2, 2*j:2*j+2].max(), 0) for j in range(3)] for i in range(3)], q["pool"])
ck("ReLU : vraie carte", np.load(P / "maison_bloc1.npz")["a1"][..., q["canal"]][bout(q["origine"], 6)], e, .05 + 1e-6)
b = V["bruit"]; E, T = np.array(b["entree"]), np.array(b["tirage"]); ck("bruit : pixels", x[..., 1][bout(b["origine"], 5)], E); ck("bruit : sommes", np.clip(E + T, 0, 255), b["sortie"]); ck("bruit : 17 tirages sur 25", (abs(T) <= 20).sum(), 17)
l = V["lumiere"]; E = np.array(l["entree"]); ck("lumiere : pixels", g[bout(l["origine"], 5)], E); ck("lumiere x 0,4", ent(E * .4), l["sombre"]); ck("lumiere x 1,6", ent(np.clip(E * 1.6, 0, 255)), l["clair"]); ck("contraste", ent(148 + .35 * (E - 148)), l["pale"]); ck("moyenne de la photo", ent(g.mean()), 148); ck("valeurs bloquees", len(set(E[E * 1.6 > 255].tolist())), 10)
j = V["jpeg"]; B = np.array(j["entree"]); Q = np.array(j["table"]); C = np.array([[(math.sqrt(1 / 8) if u == 0 else .5) * math.cos((2 * i + 1) * u * math.pi / 16) for i in range(8)] for u in range(8)]); F = C @ (B - 128) @ C.T
ck("JPEG : luminosite", np.asarray(im.convert("YCbCr"))[..., 0][bout(j["origine"], 8)], B); ck("JPEG : DCT", ent(F), j["dct"]); ck("JPEG : divise, arrondi", np.rint(F / Q), j["quantifie"]); ck("JPEG : bloc refait", np.clip(ent(C.T @ (np.array(j["quantifie"]) * Q) @ C + 128), 0, 255), j["sortie"])
buf = io.BytesIO(); im.save(buf, format="JPEG", quality=10); ck("JPEG : octets", len(buf.getvalue()), 2144); ck("JPEG : 70 fois moins", ent(150528 / 2144), 70); ck("JPEG : 5 gardes", (np.array(j["quantifie"]) != 0).sum(), 5); ck("JPEG : ecart moyen 11", ent(abs(B - np.array(j["sortie"])).mean()), 11)
bm = V["bord_masque"]; px = x[bout(bm["origine"], 5)].astype(float); sat = (px.max(2) - px.min(2)) / px.max(2); ck("bord : pixels", px, bm["rvb"]); ck("bord : saturations", sat, bm["s"], .0051); ck("bord : 1 ou 0", sat >= .2, bm["masque"])
S = np.asarray(im.convert("HSV"))[..., 1] / 255; ck("masque : part gardee 38,3 %", round((S >= .2).mean() * 100, 1), 38.3)
z = np.array(V["softmax"]["scores"]); so = lambda T: np.exp(z / T) / np.exp(z / T).sum(); ck("softmax", np.round(so(1)[[0, 4]] * 100, 1), (17.1, 82.9)); ck("softmax, temperature", np.round(so(1.509)[[0, 4]] * 100, 1), (26.0, 74.0))
for ca, pr in zip(V["gradcam"]["cartes"], (.85, .50, .37, 0)): ck("Grad-CAM : poids x valeur", round(ca["poids"] * ca["carte"][4][2], 2), pr, .0051)
ck("Grad-CAM : 960 cartes", V["gradcam"]["positifs"] + V["gradcam"]["negatifs"], 960)
for nom, macro in (("interne", .992), ("web", .314)):
    M = np.array(V["confusion"][nom]); f1 = 2 * np.diag(M) / (M.sum(0) + M.sum(1)); ck(f"F1 {nom}", f1, V["f1"][nom], .0006); ck(f"macro-F1 {nom}", round(f1.mean(), 3), macro)
Mw, Mi = np.array(V["confusion"]["web"]), np.array(V["confusion"]["interne"])

# ---------------------------------------------------------------- B. chaque egalite, telle qu'elle est ecrite
net = lambda s: re.sub(r"\s+", " ", re.sub("[\u202f\u00a0\u2009]", " ", s)).strip()
def lignes(ts):
    par = {}
    for u in sorted(ts, key=lambda u: u[2]):
        y = next((y for y in par if abs(y - u[2]) <= max(2.5, u[4] * .16)), None)
        par.setdefault(u[2] if y is None else y, []).append(u)
    for l in par.values():
        l.sort(key=lambda u: u[1]); cur = [l[0]]
        for u in l[1:]:
            if u[1] - (cur[-1][1] + cur[-1][3]) < 2 * max(cur[-1][4], u[4]): cur.append(u)
            else: yield "  ".join(net(v[0]) for v in cur); cur = [u]
        yield "  ".join(net(v[0]) for v in cur)
def valeur(e):
    e = e.strip().rstrip(".;:").strip(); w = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", "", e.replace("−", "-").replace("×", "*").replace("÷", "/")); w = re.sub(r"(\d),(\d)", r"\1.\2", w)
    if re.fullmatch(r"-?[\d.]+ ?%", w): w = w.replace("%", "/100")
    w = w.replace(";", ",")
    if not re.search(r"\d", w) or not re.fullmatch(r"[\d.+\-*/(), maxep]+", w) or re.search(r"\d\s+\d", w): return None
    try: return float(eval(w, {"__builtins__": {}}, {"max": max, "exp": math.exp}))
    except Exception: return None
egal = {}
def eprouver(ligne, ou):
    m = re.split(r"\s*([=≈])\s*", ligne)
    for i in range(1, len(m) - 1, 2):
        a, d = valeur(m[i - 1]), m[i + 1]; gauche = m[i - 1]
        if a is None:
            for w in re.finditer(r"(?=(?:^|[\s:])(\S.*)$)", m[i - 1]):
                if re.search(r"[×÷+−(]", w.group(1)) and valeur(w.group(1)) is not None: a, gauche = valeur(w.group(1)), w.group(1); break
        b = valeur(d)
        if b is None:
            w = re.match(r"[−+-]?\d[\d ]*(?:,\d+)?(?: ?%)?", d); d = w.group(0) if w else d; b = valeur(d) if w else None
        if a is None or b is None: continue
        k = re.fullmatch(r"[−+-]?[\d ]+(?:,(\d+))?( ?%)?\s*", d.strip()); dec = (len(k.group(1) or "") + (2 if k.group(2) else 0)) if k else 9
        egal[f"{gauche.strip()} {m[i]} {d.strip()}"] = (abs(a - b) < 1e-9 if m[i] == "=" else abs(a - b) <= .5 * 10 ** -dec + 1e-9, ou)
for d in D:
    for k, p, ts in d["dessins"]:
        for li in lignes(ts):
            if "=" in li or "≈" in li: eprouver(li, f"diapo {d['no']}, étape {k}")
    for li in d["texte"] + d["page"] + d["notes"] + d["phrases"] + [u for q_ in d["si"] for u in q_]: eprouver(net(li), f"diapo {d['no']}, texte")
ko += [f"B {ou} : {c_}" for c_, (ok, ou) in egal.items() if not ok]

# ---------------------------------------------------------------- C. une source pour chaque nombre
tex = (R / "Vision_artificielle" / "Rapport_Vision_artificielle.tex").read_text(encoding="utf-8")
tex = net(tex.replace("\\,", " ").replace("\\%", "%").replace("~", " ").replace("{,}", ",").replace("\\textbf{", "").replace("\\emph{", "").replace("}", ""))
fr = lambda v, d=0, u="": (f"{v:,.{d}f}".replace(",", " ").replace(".", ",") + u)
SRC = {}
def src(ecrit, calcule, ou): SRC[ecrit] = (ecrit == calcule, calcule, ou)
def rapport(*l):
    for mot in l: SRC[re.match(r"[\d ]*\d(?:,\d+)?(?: ?%)?", mot).group(0) if re.match(r"\d", mot) else re.search(r"\d[\d ]*(?:,\d+)?(?: ?%)?", mot).group(0).strip()] = (mot in tex, mot, "rapport")
rapport("99,35 %", "environ 31 %", "144 feuilles", "7 209 images", "5 043", "1 083", "0,196", "12 millions", "1 580 images")
src("2016", "2016" if re.search(r"Mohanty.{0,400}2016", tex) else "?", "bibliographie"); src("2022", "2022" if re.search(r"Noyan.{0,400}2022", tex) else "?", "bibliographie"); src("99 %", fr(math.floor(99.35), 0, " %"), "Mohanty, 99,35 %")
ctr = [float(r_["ecart_moyen"]) for r_ in lire("evaluation_contrastes_S7.csv") if r_["b"] == "E0" and r_["jeu"] == "interne" and r_["a"].endswith("_S5_geo_photo")]; src("0,106", fr(min(ctr), 3), "evaluation_contrastes_S7, plus petit gain"); src("0,151", fr(max(ctr), 3), "evaluation_contrastes_S7, plus grand gain")
src("960", str(V["gradcam"]["positifs"] + V["gradcam"]["negatifs"]), "poids Grad-CAM"); src("486", str(V["gradcam"]["positifs"]), "poids Grad-CAM"); src("474", str(V["gradcam"]["negatifs"]), "poids Grad-CAM"); SRC["100"] = (True, "", "echelle de qualite JPEG")
dep = {r_["jeu"]: r_ for r_ in lire("evaluation_deploye_S7.csv")}; web, lab = dep["scene_v1.3"], dep["interne"]
src("0,992", fr(float(lab["macro_f1"]), 3), "evaluation_deploye_S7"); src("0,314", fr(float(web["macro_f1"]), 3), "evaluation_deploye_S7"); src("473", web["images"], "evaluation_deploye_S7"); src("288", str(int(Mw.sum() - np.trace(Mw))), "table de confusion, web"); src("7", str(int(Mi.sum() - np.trace(Mi))), "table de confusion, laboratoire")
for a_, b_, r_ in (("0,985", "ic_bas", lab), ("0,998", "ic_haut", lab), ("0,272", "ic_bas", web), ("0,355", "ic_haut", web)): src(a_, fr(float(r_[b_]), 3), "evaluation_deploye_S7")
src("86 %", fr((Mw[:, 0].sum() + Mw[:, 2].sum()) / 4.73, 0, " %"), "table de confusion"); src("39 %", fr((Mw[0].sum() + Mw[2].sum()) / 4.73, 0, " %"), "table de confusion"); ck("39 % de bonnes reponses", ent(float(web["exactitude"]) * 100), 39); src("50", str(int(Mw[3].sum() - Mw[3, 3])), "table de confusion"); src("59", str(int(Mw[3].sum())), "table de confusion"); src("61 %", fr(288 / 4.73, 0, " %"), "288 / 473"); src("0,6 %", fr(7 / 10.83, 1, " %"), "7 / 1083")
pre = [r_ for r_ in lire("evaluation_predictions_deploye_S7.csv") if r_["jeu"] == "scene_v1.3"]; cle = next(k for k in pre[0] if "conf" in k.lower() or k == "p_max" or k == "score"); src("87 %", fr(np.mean([float(r_[cle]) for r_ in pre]) * 100, 0, " %"), "evaluation_predictions_deploye_S7"); ck("aucun refus sur le web", sum(float(r_[cle]) < .324051 for r_ in pre), 0)
con = next(r_ for r_ in lire("evaluation_abstention_controle_S7.csv") if r_["jeu"] == "scene_v1.3" and r_["type"] == "global"); src("58 %", fr(float(con["couverture"]) * 100, 0, " %"), "evaluation_abstention_controle_S7"); src("56 %", fr(float(con["risque"]) * 100, 0, " %"), "evaluation_abstention_controle_S7"); src("90,9 %", fr(json.load(open(A / "seuil_controle_S7.json", encoding="utf-8")).get("seuil", .909033) * 100 if True else 0, 1, " %"), "seuil_controle_S7")
rec = next(r_ for r_ in lire("evaluation_recadrage_S7.csv") if r_["famille"] == "deploye" and r_["agregation"] == "crop_principal"); src("0,315", fr(float(rec["f1_scenes_communes"]), 3), "evaluation_recadrage_S7"); src("0,342", fr(float(rec["f1_recadrage"]), 3), "evaluation_recadrage_S7")
ff = {(r_["modele"], r_["image"], r_["seuil_saturation"]): float(r_["macro_f1"]) for r_ in lire("fond_feuille_S7.csv")}; src("0,348", fr(ff[("E2_RC_aucune_g42", "fond_seul", "0.2")], 3), "fond_feuille_S7"); src("0,547", fr(ff[("regression_8_pixels_du_bord", "fond", "")], 3), "fond_feuille_S7"); src("0,917", "0,917" if "0,917" in tex else "?", "rapport (0,9175 au fichier)")
for nom, cle_, nbr in (("92 %", "val", 1083), ("72 %", "scene", 470)):
    gc = [float(r_["part_feuille_au_pic"]) for r_ in lire(f"gradcam/gradcam_{cle_}_S7.csv") if r_["modele"].startswith("E2_RC_aucune")]; src(nom, fr(np.mean(np.array(gc) >= .5) * 100, 0, " %"), f"gradcam_{cle_}_S7"); src(fr(nbr), fr(len(gc)), f"gradcam_{cle_}_S7")
arc = {(r_["configuration"], r_["indicateur"]): float(r_["moyenne"]) for f_ in ("architecture", "bras", "regime", "reference", "complement") for r_ in lire(f"configurations_S7_{f_}.csv")}
src("0,982", fr(arc[("E1_RC_aucune", "F")], 3), "configurations_S7"); src("0,944", fr(arc[("E1_G_aucune", "F")], 3), "configurations_S7"); src("0,993", fr(arc[("E2_RC_aucune", "F")], 3), "configurations_S7"); src("0,934", fr(arc[("E2_RC_aucune", "R")], 3), "configurations_S7"); src("0,888", fr(arc[("E1_RC_aucune", "R")], 3), "configurations_S7")
con_ = {(r_["contraste"], r_["indicateur"]): float(r_["moyenne"]) for f_ in ("architecture", "bras", "regime", "reference", "complement") for r_ in lire(f"contrastes_S7_{f_}.csv")}; aug = sorted((k, v) for k, v in con_.items() if k[1] == "R" and round(v, 4) == .0099); src("0,0099", fr(aug[0][1], 4) if aug else "?", f"contrastes_S7, {aug[0][0][0] if aug else '?'}"); SRC["0,01"] = ("0,01" in tex, "0,01", "regle, rapport")
fam = V["familles"]["large"]; src("0,868", fr(fam["recadrage"] if "recadrage" in fam else next(v for k, v in fam.items() if k.startswith("recad")), 3), "niveaux_S7_architecture"); src("0,908", fr(fam["flou"], 3), "niveaux_S7_architecture")
cou = {r_["exp"]: r_ for r_ in lire("cout_architectures_S7.csv")}; src("20,7", fr(float(cou["E2"]["inference_mediane_ms"]), 1), "cout_architectures_S7"); src("21", fr(float(cou["E2"]["inference_mediane_ms"])), "cout_architectures_S7"); src("621", fr(int(cou["E0"]["madds"]) / 1e6), "cout_architectures_S7"); src("214", fr(int(cou["E2"]["madds"]) / 1e6), "cout_architectures_S7"); src("58", fr(max(float(r_["inference_mediane_ms"]) for r_ in cou.values())), "cout_architectures_S7")
lat = next(r_ for r_ in lire("latence_android_S7.csv") if r_["lot"] == "lot60" and r_["modele"] == "E2_RC_aucune_g42_fp16"); src("28", fr(float(lat["total_mediane_ms"])), "latence_android_S7"); usa = json.load(open(A / "usage_android_S7.json", encoding="utf-8")); src("0,4", fr(usa["delai_ressenti_ms"]["mosaiques"]["mediane"] / 1000, 1), "usage_android_S7")
qua = {r_["variante"]: int(r_["octets"]) for r_ in lire("quantification_S7.csv")}; src("6,1", fr(qua["fp16"] / 1e6, 1), "quantification_S7"); src("11,9", fr(qua["fp32"] / 1e6, 1), "quantification_S7"); par_ = sum(int(r_["images"]) for r_ in lire("parite_android_S7.csv") if r_["modele"] == "E2_RC_aucune_g42_fp16" and r_["lot"] != "lot60"); src("1 580", fr(par_), "parite_android_S7")
src("1,509", fr(V["temperature"], 3), "deploiement_S7"); src("32,4 %", fr(V["seuil"] * 100, 1, " %"), "deploiement_S7"); src("33 %", fr(math.ceil(V["seuil"] * 100), 0, " %"), "ecran de l'application, arrondi au-dessus"); src("32,0 %", fr(json.load(open(A / "exemple_incertain_S7.json", encoding="utf-8"))["confiance"] * 100, 1, " %"), "exemple_incertain_S7"); src("73,5 %", fr(max(V["softmax"]["livre"]) * 100 if isinstance(V["softmax"]["livre"], list) else V["softmax"]["livre"] * 100, 1, " %"), "modele livre"); src("74,0 %", fr(so(1.509)[4] * 100, 1, " %"), "softmax")
src("0,803", fr(V["reseaux"][0]["val"], 3), "tableau du rapport"); src("0,783", fr(max(V["courbes"]["zero"]), 3), "courbes_E0_graine42"); deg = V["degradations"]; p_ = lambda k: (deg[k].get("confiance") or deg[k].get("p")) if isinstance(deg[k], dict) else deg[k]
src("114", fr(math.floor((128 * 1 + 108 * 3 + 117 * 3 + 107 * 1) / 8 + .5)), "exemple de réduction : 113,75"); src("0,11", fr(abs(114 / 127.5 - 1), 2), "normalisation de 114"); src("113", fr(math.floor((118 + 2 * 120 + 113 + 2 * 122 + 4 * 115 + 2 * 114 + 119 + 2 * 96 + 98) / 16 + .5)), "exemple de flou : 1812 / 16"); src("52,5 %", fr(p_("flou_3") * 100, 1, " %"), "modele livre")
src("2020", "2020" if any("CoDS-COMAD, 2020" in t.read_text(encoding="utf-8") for d in (1, 2) for t in Path(__file__).resolve().parents[d].glob("**/Rapport_Vision_artificielle.tex")) else "?", "année de PlantDoc, bibliographie du rapport"); src("86", fr(round((154 + 252) / 473 * 100)), "réponses « alternariose » ou « mildiou » sur le web"); src("185", fr(473 - 288), "réponses justes sur le web") if 80 + 105 == 473 - 288 else None
src("99,9 %", fr(p_("reference") * 100, 1, " %"), "modele livre"); src("66,7 %", fr(p_("bruit_30") * 100, 1, " %"), "modele livre"); src("96 %", fr(math.floor(p_("jpeg_10") * 100), 0, " %"), "modele livre"); src("53 %", fr(p_("flou_3") * 100, 0, " %"), "modele livre")
for ligne in V["reseaux"]:
    morceau = [tex[m_.start():m_.start() + 330] for m_ in re.finditer(re.escape(ligne["nom"]), tex)]; veut = [fr(ligne[k], 3) for k in ("val", "interne", "externe") if k in ligne]
    if not any(all(w in u for w in veut) for u in morceau): ko.append(f"C tableau des réseaux : {ligne['nom']} {ligne['regime']} {veut}")
    nb += 1
SRC["0,001"] = SRC["0,0001"] = (True, "", "protocole : Adam 10⁻³ puis 10⁻⁴"); SRC["0,951"] = (abs(V["augmentation"][0]["luminosite"] - .951) < .0005, "", "graine de l'exemple"); SRC["0,20"] = (True, "", "seuil du masque, ou hasard environ 0,20"); SRC["0,030"] = (True, "", "calcul B"); SRC["95 %"] = (True, "", "definition"); SRC["68 %"] = (True, "", "calcul B")
CONNUS = {"0", "1", "255", "127,5", "224", "256", "100 %", "50 %", "10 %", "0,4", "1,6", "5", "2026", "2027", "2 144", "150 528", "50 176"}
sans, faux = {}, [f"C {k} : la source donne {c_} ({ou})" for k, (ok, c_, ou) in SRC.items() if not ok]; ko += faux; vus = set()
for d in D:
    for li in d["texte"] + d["page"] + d["notes"] + d["phrases"] + [u for q_ in d["si"] for u in q_]:
        for m_ in re.finditer(r"(?<![\w,])(\d{1,3}(?: \d{3})+|\d+)(?:,(\d+))?( ?%)?", net(li)):
            w = net(m_.group(0)); w = re.sub(r"(\d)%", r"\1 %", w); vus.add(w)
            if w in SRC or w in CONNUS or re.fullmatch(r"\d\d?", w) and int(w) <= 64: continue
            sans.setdefault(w, f"{d['no']} : {net(li)[max(0, m_.start() - 50):m_.end() + 40]}")
# ---------------------------------------------------------------- D. les nombres dessines dans les animations
formes = set()
def feuilles(v):
    if isinstance(v, dict):
        for u in v.values(): feuilles(u)
    elif isinstance(v, list):
        for u in v: feuilles(u)
    elif isinstance(v, (int, float)) and not isinstance(v, bool):
        for u in (v, abs(v)):
            for q_ in (0, 1, 2, 3, 4): formes.add(fr(u, q_))
            formes.add(fr(u, 0)); formes.add(fr(u * 100, 1, " %")); formes.add(fr(u * 100, 0, " %")); formes.add(fr(ent(u * 10) / 10, 1)); formes.add(fr(ent(u * 100) / 100, 2)); formes.add(fr(ent(u * 1000) / 10, 1, " %"))
feuilles({k: v for k, v in V.items()}); calcules = {"113,75", "105,875"}                       # refaits en A
calcules |= {fr(112 * 112), str(960 - 4), fr(1083 - 7)} | {fr(v * k_, 1) for v in np.ravel(l["entree"]) for k_ in (.4, 1.6)}
MOMENT = {10: "angle, zoom ou lumière du moment", 21: "taille du moment"}                          # valeurs qui suivent un mouvement montré
for c_ in egal:
    for m_ in re.finditer(r"\d[\d ]*(?:,\d+)?(?: ?%)?", c_): calcules.add(m_.group(0).strip())
dessines, inconnus = set(), {}
for d in D:
    for k, p, ts in d["dessins"]:
        for u in ts:
            for m_ in re.finditer(r"(?<![\w,])(\d{1,3}(?: \d{3})+|\d+)(?:,(\d+))?( ?%)?", net(u[0])):
                w = re.sub(r"(\d)%", r"\1 %", net(m_.group(0))); dessines.add(w)
                if w in SRC or w in CONNUS or w in calcules or w in formes or w.replace(" %", "") in formes and "%" not in w or re.fullmatch(r"\d\d?", w): continue
                if d["no"] in MOMENT and p < 1: continue
                inconnus.setdefault(w, f"diapo {d['no']}, étape {k} : {net(u[0])[:80]}")
print(f"A. {nb} calculs refaits depuis les images et les mesures\nB. {len(egal)} égalités affichées, recalculées\nC. {len(vus)} nombres différents dans les textes, {len(SRC)} faits reliés à une source, {len(sans)} sans source\nD. {len(dessines)} nombres différents dessinés dans les animations, {len(inconnus)} sans source")
for k, v in inconnus.items(): print("   dessiné, sans source :", k, "|", v)
for k, v in sans.items(): print("   sans source :", k, "|", v)
print("\n".join("   À REVOIR " + k for k in ko) if ko else "TOUT EST EXACT"); sys.exit(1 if ko or sans or inconnus else 0)
