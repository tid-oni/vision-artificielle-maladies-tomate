# -*- coding: utf-8 -*-
"""
Presentation Vision artificielle : morceaux de pixels, calculs et images des animations.
Entrees : donnees/modele.json et donnees/png/ (preparer_donnees.py), photos de validation, mesures de S7/annexes.
Sorties : js/valeurs.js (toutes les valeurs affichees) et img/*.webp. Rien d'autre n'est modifie.
Usage : <venv>/python -X utf8 Vision_artificielle/sources_presentation/preparer_valeurs.py   (depuis la racine du projet)
"""
import csv, io, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance, ImageStat
from scipy.fft import dctn, idctn

ICI = Path(__file__).resolve().parent
R = ICI.parents[1]
D, P, IMG = ICI / "donnees", ICI / "donnees" / "png", ICI / "img"
sys.path.insert(0, str(R / "scripts"))
import donnees  # noqa: E402

J = json.load(open(D / "modele.json", encoding="utf-8"))
x = np.asarray(Image.open(P / "p224_alternariose.png").convert("RGB"))
im = Image.fromarray(x)
gris = np.asarray(im.convert("L")).astype(int)
V = {}


def webp(im_, nom, q=88, **k):
    im_.save(IMG / (nom + ".webp"), quality=q, method=6, **k)


def ouvrir(nom):
    return Image.open(P / (nom + ".png")).convert("RGB")


# ------------------------------------------------------------------ la photo suivie et les cinq classes
NOMS = {"alternariose": "Alternariose", "cladosporiose": "Cladosporiose", "mildiou": "Mildiou", "saine": "Feuille saine", "septoriose": "Septoriose"}
V["classes"] = [{"cle": c, "nom": NOMS[c]} for c in J["classes"]]
V["photos"] = {}
for c, f in J["photos"].items():
    webp(Image.open(P / f"photo_{c}.png").resize((512, 512), Image.LANCZOS), f"photo_{c}", 88)
    V["photos"][c] = {"classe": f["reponse"]["classe"], "p": f["reponse"]["p"], "confiance": f["reponse"]["confiance"]}
V["temperature"], V["seuil"] = J["temperature"], J["seuil"]

# ------------------------------------------------------------------ redimensionnement (Pillow, bilineaire)
o = np.asarray(Image.open(P / "photo_alternariose.png").convert("L")).astype(np.uint8)       # 256 x 256
r0, c0 = 164, 104
e = o[r0:r0 + 8, c0:c0 + 8]
s = np.asarray(Image.fromarray(e).resize((4, 4), Image.BILINEAR))
h = np.asarray(Image.fromarray(e).resize((4, 8), Image.BILINEAR))
V["resize"] = {"entree": e.tolist(), "horizontal": h.tolist(), "sortie": s.tolist(), "poids": [.125, .375, .375, .125], "origine": [r0, c0],
               "cote_photo": 256, "cote_reseau": 224}

# ------------------------------------------------------------------ normalisation
r1, c1 = 118, 77
n = x[r1:r1 + 4, c1:c1 + 4]
V["norme"] = {"rvb": n.tolist(), "origine": [r1, c1], "sortie": np.round(n / 127.5 - 1, 3).tolist()}

# ------------------------------------------------------------------ convolution : exemple de filtre 3 x 3 (bord vertical), sur le gris
r2, c2 = 103, 115
K = np.array([[-1, 0, 1]] * 3)


def conv(a, k):
    H, W = a.shape
    return np.array([[int((a[i:i + 3, j:j + 3] * k).sum()) for j in range(W - 2)] for i in range(H - 2)])


e = gris[r2:r2 + 6, c2:c2 + 6]
V["conv"] = {"entree": e.tolist(), "noyau": K.tolist(), "sortie": conv(e, K).tolist(), "origine": [r2, c2]}

PAL = np.array([[8, 27, 17], [18, 66, 42], [28, 116, 64], [120, 190, 132], [226, 247, 226], [255, 255, 255]], float)


def eau(a):
    """0 = eau sombre, 1 = lumiere"""
    t = np.clip(a, 0, 1) * (len(PAL) - 1); i = np.minimum(t.astype(int), len(PAL) - 2); f = (t - i)[..., None]
    return Image.fromarray(np.rint(PAL[i] * (1 - f) + PAL[i + 1] * f).astype(np.uint8))


t = np.zeros((224, 224)); t[1:-1, 1:-1] = np.abs(conv(gris, K))
webp(eau(np.clip(t / np.quantile(t, .992), 0, 1) ** .8).resize((448, 448), Image.LANCZOS), "conv_exemple", 88)

# ------------------------------------------------------------------ ReLU et max pooling : une vraie carte de notre CNN (canal 5)
z = np.load(P / "maison_bloc1.npz")
a1, a2, a3 = z["a1"][..., 5], z["a2"][..., 5], z["a3"][..., 5]
best = []
for i in range(130, 168, 2):
    for j in range(78, 120, 2):
        q = np.round(a1[i:i + 6, j:j + 6], 1) + 0.0
        neg = (q < 0).mean()
        best.append((-abs(neg - .42) * 6 + q.max() + len(np.unique(np.maximum(q, 0).reshape(3, 2, 3, 2).max((1, 3)))) * .12 - (q == 0).mean(), i, j))
_, r3, c3 = max(best)
q = np.round(a1[r3:r3 + 6, c3:c3 + 6].astype(float), 1) + 0.0
rl = np.maximum(q, 0)
V["relu"] = {"entree": q.tolist(), "relu": rl.tolist(), "pool": rl.reshape(3, 2, 3, 2).max((1, 3)).tolist(), "origine": [r3, c3], "canal": 5}
m = np.quantile(np.abs(a1), .995)


def signe(a):
    """negatif = tomate, zero = brume, positif = eau verte"""
    t = np.clip(a / m, -1, 1)[..., None]
    b = np.array([240, 245, 241.]); pos, neg = np.array([20, 104, 54.]), np.array([214, 58, 30.])
    return Image.fromarray(np.rint(np.where(t > 0, b + (pos - b) * t, b + (neg - b) * -t)).astype(np.uint8))


webp(signe(a1).resize((448, 448), Image.LANCZOS), "maison_avant", 90)
webp(eau(a2 / m).resize((448, 448), Image.LANCZOS), "maison_relu", 90)
webp(eau(a3 / m).resize((448, 448), Image.NEAREST), "maison_pool", 92)

# ------------------------------------------------------------------ cartes apprises par le reseau retenu
V["cartes"] = {}
for t, l in ((112, (1, 0, 2)), (56, (0, 3, 4)), (28, (3, 2, 0)), (14, (7, 6, 5)), (7, (1, 5, 6))):
    for k, r in enumerate(l):
        a = np.asarray(Image.open(P / f"carte_{t}_{r}.png").convert("L")).astype(float) / 255
        webp(eau(a).resize((224, 224), Image.LANCZOS if t > 14 else Image.NEAREST), f"carte_{t}_{k}", 88)
    V["cartes"][str(t)] = {"canaux": J["cartes_apprises"][str(t)]["canaux"], "images": [f"carte_{t}_{k}" for k in range(len(l))]}
ker = np.array(J["filtres_appris"]["noyaux"])                                              # 16 x 3 x 3 x 3
mx = np.abs(ker).max((1, 2, 3), keepdims=True)
V["filtres"] = np.rint((ker / mx * .5 + .5) * 255).astype(int).tolist()

# ------------------------------------------------------------------ flou gaussien
r4, c4 = 144, 92
G = np.array([[1, 2, 1], [2, 4, 2], [1, 2, 1]])
e = gris[r4:r4 + 6, c4:c4 + 6]
V["flou"] = {"entree": e.tolist(), "noyau": G.tolist(), "somme": conv(e, G).tolist(), "sortie": np.floor(conv(e, G) / 16 + .5).astype(int).tolist(), "origine": [r4, c4]}

# ------------------------------------------------------------------ bruit : memes tirages que perturbations_S7.py (graine 2026 + rang 84)
b = np.random.default_rng(2026 + 84).normal(0.0, 20.0, x.shape)
r5, c5 = 146, 94
e, n = x[r5:r5 + 5, c5:c5 + 5, 1].astype(int), b[r5:r5 + 5, c5:c5 + 5, 1]
ni = np.rint(n).astype(int)
V["bruit"] = {"entree": e.tolist(), "tirage": ni.tolist(), "sortie": np.clip(e + ni, 0, 255).tolist(), "sigma": 20, "origine": [r5, c5]}

# ------------------------------------------------------------------ luminosite et contraste
moy = int(ImageStat.Stat(im.convert("L")).mean[0] + .5)
r6, c6 = 134, 186
for r6, c6 in ((134, 186),):
    e = gris[r6:r6 + 5, c6:c6 + 5]
# le bord de la feuille : des pixels sombres et des pixels tres clairs, pour voir la limite 255
r6, c6 = 65, 160
e = gris[r6:r6 + 5, c6:c6 + 5].astype(int)
V["lumiere"] = {"entree": e.tolist(), "origine": [r6, c6], "moyenne": moy, "niveaux": [0.4, 1.6], "contraste": 0.35,
                "sombre": np.rint(np.clip(e * .4, 0, 255)).astype(int).tolist(), "clair": np.rint(np.clip(e * 1.6, 0, 255)).astype(int).tolist(),
                "pale": np.rint(moy + .35 * (e - moy)).astype(int).tolist()}

# ------------------------------------------------------------------ JPEG qualite 10 : un vrai carre de 8 x 8
t = io.BytesIO(); im.save(t, format="JPEG", quality=10)
j = Image.open(io.BytesIO(t.getvalue()))
Q = np.array(j.quantization[0]).reshape(8, 8)                                              # deja dans l'ordre des lignes (Pillow)
Y = np.asarray(im.convert("YCbCr"))[..., 0].astype(float)
Yj = np.asarray(j.convert("YCbCr"))[..., 0].astype(float)
cand = []
for i in range(4, 23):
    for k in range(4, 23):
        B = Y[8 * i:8 * i + 8, 8 * k:8 * k + 8] - 128
        C = dctn(B, norm="ortho"); Z = np.rint(C / Q)
        B2 = np.clip(np.rint(idctn(Z * Q, norm="ortho") + 128), 0, 255)
        nz = int((Z != 0).sum())
        cand.append((abs(nz - 5) * 4 + np.abs(B2 - Yj[8 * i:8 * i + 8, 8 * k:8 * k + 8]).mean() - B.std() * .12, i, k, nz))
_, i, k, nz = min(cand)
B = Y[8 * i:8 * i + 8, 8 * k:8 * k + 8]
C = dctn(B - 128, norm="ortho"); Z = np.rint(C / Q); B2 = np.clip(np.rint(idctn(Z * Q, norm="ortho") + 128), 0, 255)
V["jpeg"] = {"entree": B.astype(int).tolist(), "dct": np.rint(C).astype(int).tolist(), "table": Q.tolist(), "quantifie": (Z + 0.0).astype(int).tolist(),
             "rendu": (Z * Q + 0.0).astype(int).tolist(), "sortie": B2.astype(int).tolist(), "non_nuls": nz, "origine": [8 * i, 8 * k],
             "ecart_moyen_avec_pillow": round(float(np.abs(B2 - Yj[8 * i:8 * i + 8, 8 * k:8 * k + 8]).mean()), 2),
             "octets_10": len(t.getvalue()), "octets_bruts": int(x.size)}

# ------------------------------------------------------------------ recadrage
V["recadrage"] = {"niveaux": [{"garde": v, "cote": int(round(224 * v)), "bord": (224 - int(round(224 * v))) // 2} for v in (.9, .75, .6, .5)]}

# ------------------------------------------------------------------ la photo suivie, abimee : vraies reponses du modele livre
V["degradations"] = {k: {"classe": v["classe"], "confiance": v["confiance"]} for k, v in J["degradations"].items()}
for k in J["degradations"]:
    q_ = 96 if "bruit" in k else 92
    webp(ouvrir("deg_" + k), "deg_" + k.replace(".", "_"), q_)

# ------------------------------------------------------------------ augmentation
choix = [1, 2, 4, 5, 8, 11]
V["augmentation"] = [{k: v for k, v in a.items() if k != "reponse"} for a in J["augmentation"] if a["graine"] in choix]
for g in choix:
    webp(ouvrir(f"aug_{g}"), f"aug_{g}", 88)
e = gris[r2:r2 + 5, c2:c2 + 5]
V["miroir"] = {"entree": e.tolist(), "sortie": e[:, ::-1].tolist()}

# ------------------------------------------------------------------ masque de saturation
mk = J["masque"]
V["masque"] = {"part": mk["part_feuille"], **{k: {"classe": mk[k]["classe"], "confiance": mk[k]["confiance"]} for k in ("entiere", "feuille", "fond")}}
for a_, b_ in (("feuille_seule", 88), ("fond_seul", 88)):
    webp(ouvrir(a_), a_, b_)
hsv = np.asarray(im.convert("HSV"))[..., 1]
webp(eau(hsv / 255 * 1.6), "saturation", 90)
webp(Image.fromarray(np.where((hsv / 255 >= .20)[..., None], np.array([185, 236, 195], np.uint8), np.array([14, 40, 27], np.uint8)).astype(np.uint8)), "masque", 92)
ex = []
for nom, (r, c) in {"feuille": (60, 84), "fond": (30, 200), "tache": (151, 101)}.items():
    v = x[r, c].astype(int); M_, m_ = int(v.max()), int(v.min())
    ex.append({"nom": nom, "rvb": v.tolist(), "max": M_, "min": m_, "s": round((M_ - m_) / M_, 3), "origine": [r, c]})
V["saturation"] = ex
# le bord de la feuille : cinq lignes de vrais pixels, leur saturation, puis 1 (feuille) ou 0 (fond)
r8, c8 = 172, 126
v = x[r8:r8 + 5, c8:c8 + 5].astype(int); s_ = (v.max(2) - v.min(2)) / v.max(2)
assert ((s_ >= .20) == (hsv[r8:r8 + 5, c8:c8 + 5] / 255 >= .20)).all() and (np.abs(s_ - .20) > .008).all()
V["bord_masque"] = {"rvb": v.tolist(), "s": np.round(s_, 2).tolist(), "masque": (s_ >= .20).astype(int).tolist(), "origine": [r8, c8]}

# ------------------------------------------------------------------ softmax : une photo ou le modele hesite (validation, bien classee)
f = [h for h in J["hesitations"] if h["indice"] == 753][0]
zz = np.round(np.array(f["scores"]), 2)


def softmax(v):
    e_ = np.exp(v - v.max()); return e_ / e_.sum()


V["softmax"] = {"scores": zz.tolist(), "sans": np.round(softmax(zz), 4).tolist(), "avec": np.round(softmax(zz / round(J["temperature"], 3)), 4).tolist(),
                "exp_sans": np.exp(zz).tolist(), "exp_avec": np.exp(zz / round(J["temperature"], 3)).tolist(), "classe": f["classe"], "livre": f["reponse"]["p"]}
webp(Image.open(donnees.chemin_image(str(R), f["id"])).convert("RGB").resize((512, 512), Image.LANCZOS), "photo_hesite", 88)
exi = json.load(open(R / "S7" / "annexes" / "exemple_incertain_S7.json", encoding="utf-8"))
V["refus"] = {"classe": exi["classe"], "confiance": exi["confiance"], "vraie": exi["classe_vraie"]}
webp(Image.open(R / "S7" / "annexes" / "exemple_incertain_S7.jpg").convert("RGB").resize((448, 448), Image.LANCZOS), "photo_incertaine", 90)

# ------------------------------------------------------------------ Grad-CAM
V["gradcam"] = {}
for c, g in J["gradcam"].items():
    V["gradcam"][c] = {"grille": g["grille"]}
g = J["gradcam"]["alternariose"]
ech = max(abs(k["poids"]) for k in g["cartes"])
quatre = g["cartes"][:3] + g["cartes"][-1:]
haut = max(np.max(k["carte"]) for k in quatre)                                             # une seule echelle pour les quatre cartes : les produits restent comparables
V["gradcam"]["cartes"] = [{"k": k["k"], "poids": round(k["poids"] / ech, 2), "carte": np.round(np.array(k["carte"]) / haut, 2).tolist()} for k in quatre]
V["gradcam"]["positifs"], V["gradcam"]["negatifs"] = g["poids_positifs"], g["poids_negatifs"]
gr = np.array(g["grille"]); i, k = np.unravel_index(gr.argmax(), gr.shape)
V["gradcam"]["pic"] = [int(i), int(k)]

# ------------------------------------------------------------------ vignettes de validation (cinq classes, quatre photos chacune)
val = donnees.lire_partition(str(R), "val_S3.csv")
S = Image.new("RGB", (5 * 128, 4 * 128))
rng = np.random.default_rng(11)
for a, c in enumerate(J["classes"]):
    ids = [i for i, (_n, cl, _g) in enumerate(val) if cl == c]
    for b_, i in enumerate(rng.choice(ids, 4, replace=False)):
        S.paste(Image.open(donnees.chemin_image(str(R), val[i][0])).convert("RGB").resize((128, 128), Image.LANCZOS), (a * 128, b_ * 128))
webp(S, "vignettes", 84)
# trois feuilles, trois photos differentes de chacune (memes groupes de feuilles que le partage)
for lettre, groupe, n_ in (("a", "H05250", 256), ("b", "H01055", 192), ("c", "H05820", 192)):
    ids = [i for i, (_n, _c, g_) in enumerate(val) if g_ == groupe]
    assert len(ids) >= 3, (groupe, ids)
    for b_, i in enumerate(ids[:3]):
        webp(Image.open(donnees.chemin_image(str(R), val[i][0])).convert("RGB").resize((n_, n_), Image.LANCZOS), f"feuille_{lettre}{b_}", 86)

# ------------------------------------------------------------------ mesures deja publiees dans le rapport (lues dans S7/annexes)
def lire(nom):
    return list(csv.DictReader(open(R / "S7" / "annexes" / nom, encoding="utf-8")))


rob = {}
for r in lire("niveaux_S7_architecture.csv"):
    if r["configuration"] in ("E1_RC_aucune", "E2_RC_aucune"):
        rob.setdefault({"E1_RC_aucune": "small", "E2_RC_aucune": "large"}[r["configuration"]], {})[r["condition"]] = round(float(r["moyenne"]), 4)
V["robustesse"] = rob
fam = {}
for r in lire("configurations_S7_architecture.csv"):
    if r["configuration"] in ("E1_RC_aucune", "E2_RC_aucune") and (r["indicateur"].startswith("famille_") or r["indicateur"] in ("R", "F")):
        fam.setdefault({"E1_RC_aucune": "small", "E2_RC_aucune": "large"}[r["configuration"]], {})[r["indicateur"].replace("famille_", "")] = round(float(r["moyenne"]), 4)
V["familles"] = fam
c_ = lambda p, col: [round(float(r[col]), 4) for r in csv.DictReader(open(R / p, encoding="utf-8"))]  # noqa: E731
V["courbes"] = {"gele": c_("resultats/S7/phase1_E2_aucune/g42/courbes_E2_graine42.csv", "macro_f1_val"),
                "fin": c_("resultats/S7/E2_RC_aucune/courbes_E2_graine42.csv", "macro_f1_val"),
                "zero": c_("resultats/S6_determinisme/E0_F4_a/courbes_E0_graine42.csv", "macro_f1_val")}
V["parametres"] = {"retenu": J["parametres_retenu"], "maison": J["parametres_maison"]}
V["reseaux"] = [
    {"nom": "CNN maison", "regime": "depuis zéro", "val": .803, "interne": .803, "externe": .200, "mo": 1.0, "ms": 43.2},
    {"nom": "MobileNetV2", "regime": "gelé", "val": .910, "interne": .909, "externe": .243, "mo": 8.9, "ms": 24.9},
    {"nom": "MobileNetV3-Small", "regime": "gelé", "val": .908, "interne": .927, "externe": .230, "mo": 3.8, "ms": 6.3},
    {"nom": "EfficientNet-B0", "regime": "gelé", "val": .937, "interne": .939, "externe": .255, "mo": 16.1, "ms": 58.3},
    {"nom": "MobileNetV3-Large", "regime": "gelé", "val": .950, "interne": .954, "externe": .240, "mo": 11.9, "ms": 20.7},
    {"nom": "MobileNetV3-Small", "regime": "réglage fin", "val": .982, "interne": .986, "externe": .287, "mo": 3.8, "ms": 6.3},
    {"nom": "MobileNetV3-Large", "regime": "réglage fin", "val": .993, "interne": .993, "externe": .337, "mo": 11.9, "ms": 20.7}]
V["confusion"] = {"interne": [[149, 1, 1, 0, 0], [1, 140, 0, 0, 0], [0, 0, 289, 0, 0], [0, 0, 0, 241, 0], [3, 1, 0, 0, 257]],
                  "web": [[48, 0, 25, 0, 7], [13, 1, 70, 0, 3], [11, 1, 92, 1, 0], [7, 1, 35, 9, 7], [75, 2, 30, 0, 35]]}
V["f1"] = {"interne": [.9803, .9894, .9983, 1.0, .9923], "web": [.4103, .0217, .5154, .2609, .3608]}
V["effectifs"] = {"alternariose": [697, 152, 151, 1000, 80], "cladosporiose": [667, 144, 141, 952, 87], "mildiou": [1325, 287, 289, 1901, 105],
                  "saine": [1108, 236, 241, 1585, 59], "septoriose": [1246, 264, 261, 1771, 142]}

# ------------------------------------------------------------------ captures de l'application remise, logo
for n_ in ("ecran_reponse", "ecran_incertain", "logo_emsi"):
    i_ = Image.open(R / "Vision_artificielle" / "figures" / (n_ + ".png"))
    print(n_, i_.size, i_.mode)
    i_ = i_.convert("RGBA") if "logo" in n_ else i_.convert("RGB")
    if i_.width > 760:
        i_ = i_.resize((760, round(i_.height * 760 / i_.width)), Image.LANCZOS)
    webp(i_, n_, 88)

(ICI / "js" / "valeurs.js").write_text("// Écrit par preparer_valeurs.py : toutes les valeurs affichées viennent de vraies photos de validation et des mesures du projet.\nexport const V = "
                                      + json.dumps(V, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
np.set_printoptions(linewidth=200)
for k in ("resize", "norme", "conv", "relu", "flou", "bruit", "lumiere", "miroir"):
    print(k, {a: (np.array(b_).tolist() if a != "rvb" else np.array(b_).tolist()) for a, b_ in V[k].items()})
print("jpeg", {k: v for k, v in V["jpeg"].items()})
print("softmax", V["softmax"], V["refus"]); print("sat", V["saturation"]); print("cam", V["gradcam"]["pic"], V["gradcam"]["cartes"][0]["poids"], [c["poids"] for c in V["gradcam"]["cartes"]])
print("fam", V["familles"]); print("octets img", sum(f.stat().st_size for f in IMG.glob("*.webp")) / 1e6)
