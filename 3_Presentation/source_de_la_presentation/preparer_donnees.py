# -*- coding: utf-8 -*-
"""
Presentation du module Vision artificielle : vraies valeurs affichees dans les animations.

Tout est calcule sur des photos de VALIDATION (val_S3.csv) avec le modele livre
(E2_RC_aucune_g42, fichier fp16) et le CNN maison (E0, graine 42). Aucun jeu de test
n'est ouvert. Le projet est monte en lecture seule ; les sorties vont dans /sortie.

  docker run --rm -v "<projet>:/projet:ro" -v "<projet>/Vision_artificielle/sources_presentation/donnees:/sortie" \
      pfa07:s5 python /projet/Vision_artificielle/sources_presentation/preparer_donnees.py
"""
import io, json, os, random, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageStat

R, S = "/projet", "/sortie"
sys.path.insert(0, os.path.join(R, "scripts"))
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import donnees                      # noqa: E402
import perturbations_S7 as pert     # noqa: E402
import gradcam_S7                   # noqa: E402
import tensorflow as tf             # noqa: E402
tf.get_logger().setLevel("ERROR")

CL = donnees.CLASSES
D = json.load(open(os.path.join(R, "S7", "annexes", "deploiement_S7.json"), encoding="utf-8"))
T, TAU = float(D["temperature"]), float(D["seuil"])
HEROS = 84
PAR_CLASSE = {"alternariose": 84, "cladosporiose": 575, "mildiou": 228, "saine": 879, "septoriose": 648}
os.makedirs(os.path.join(S, "png"), exist_ok=True)

val = donnees.lire_partition(R, "val_S3.csv")
X = np.stack([donnees.charger_image(donnees.chemin_image(R, i)) for i, _c, _g in val]).astype(np.float32)
y = np.array([donnees.INDEX_CLASSE[c] for _i, c, _g in val])


def png(nom, a):
    Image.fromarray(np.clip(np.rint(a), 0, 255).astype(np.uint8)).save(os.path.join(S, "png", nom + ".png"))


# ---------------------------------------------------------------- le modele livre
it = tf.lite.Interpreter(model_path=os.path.join(R, "exports", "S7", "E2_RC_aucune_g42_fp16.tflite"), num_threads=4)
it.allocate_tensors()
e, s = it.get_input_details()[0], it.get_output_details()[0]


def reponse(x):
    it.set_tensor(e["index"], x[None].astype(np.float32)); it.invoke()
    p = it.get_tensor(s["index"])[0].astype(np.float64)
    z = np.log(np.maximum(p, 1e-12)) / T
    q = np.exp(z - z.max()); q /= q.sum()
    k = int(q.argmax())
    return {"brut": [round(float(v), 6) for v in p], "p": [round(float(v), 6) for v in q],
            "classe": CL[k], "confiance": round(float(q[k]), 6), "accepte": bool(q[k] >= TAU)}


J = {"classes": list(CL), "temperature": T, "seuil": TAU}
P = [reponse(x) for x in X]
pr = np.array([CL.index(r["classe"]) for r in P])
J["validation"] = {"n": len(X), "exactitude": float((pr == y).mean()), "erreurs": int((pr != y).sum())}

# ---------------------------------------------------------------- le modele Keras : scores avant softmax, cartes
m = tf.keras.models.load_model(os.path.join(R, "resultats/S7/E2_RC_aucune/modele_E2_graine42.keras"))
print([(l.name, l.__class__.__name__, l.output.shape) for l in m.layers])
interne = [l for l in m.layers if isinstance(l, tf.keras.Model)]
base = interne[0] if interne else m
J["rescaling"] = [{"nom": l.name, **{k: l.get_config().get(k) for k in ("scale", "offset")}}
                  for l in base.layers if l.__class__.__name__ == "Rescaling"]
J["parametres_retenu"] = int(m.count_params())
dense = [l for l in m.layers if l.__class__.__name__ == "Dense"][-1]
W, b = [v.numpy() for v in dense.weights]
avant = tf.keras.Model(m.inputs, dense.input) if not interne else None


def logits(x):
    z = tf.convert_to_tensor(x[None].astype(np.float32))
    if avant is not None:
        f = avant(z, training=False)
    else:
        f = z
        for l in m.layers[1:]:
            if l is dense:
                break
            f = l(f, training=False) if l.__class__.__name__ in ("Dropout", "Functional") else l(f)
    return (np.asarray(f)[0] @ W + b).astype(np.float64)


def fiche(i):
    z = logits(X[i])
    return {"indice": int(i), "id": val[i][0], "classe": val[i][1], "scores": [round(float(v), 4) for v in z], "reponse": P[i]}


J["photos"] = {c: fiche(i) for c, i in PAR_CLASSE.items()}
for c, i in PAR_CLASSE.items():
    Image.open(donnees.chemin_image(R, val[i][0])).convert("RGB").save(os.path.join(S, "png", "photo_%s.png" % c))
    png("p224_%s" % c, X[i])

# photos ou le modele hesite, reponse juste
hes = sorted([i for i in range(len(X)) if pr[i] == y[i] and 0.5 < P[i]["confiance"] < 0.8], key=lambda i: P[i]["confiance"])
J["hesitations"] = [fiche(i) for i in hes[:14]]
for i in hes[:14]:
    png("hesite_%d" % i, X[i])

# ---------------------------------------------------------------- la photo suivie, abimee
x0 = X[HEROS]
J["degradations"] = {}
for nom, niv in pert.CONDITIONS:
    z = pert.perturber(nom, niv, x0, HEROS)
    c = pert.nom_condition(nom, niv)
    J["degradations"][c] = reponse(z)
    png("deg_%s" % c, z)
im0 = Image.fromarray(x0.astype(np.uint8))
J["contraste_moyenne"] = int(ImageStat.Stat(im0.convert("L")).mean[0] + 0.5)
# les autres familles de photos, aux niveaux les plus forts
J["degradations_classes"] = {}
for c, i in PAR_CLASSE.items():
    J["degradations_classes"][c] = {pert.nom_condition(f, n): reponse(pert.perturber(f, n, X[i], i)) for f, n in pert.CONDITIONS}

# exemple refuse (validation, JPEG 10)
ex = json.load(open(os.path.join(R, "S7", "annexes", "exemple_incertain_S7.json"), encoding="utf-8"))
J["exemple_incertain_source"] = ex
k = [i for i, (a, _c, _g) in enumerate(val) if a == ex["id_image"]] if "id_image" in ex else []
if k:
    zz = pert.perturber("jpeg", 10, X[k[0]], k[0])
    J["exemple_incertain"] = {"indice": k[0], "id": val[k[0]][0], "classe": val[k[0]][1], "reponse": reponse(zz), "avant": P[k[0]],
                              "scores": [round(float(v), 4) for v in logits(zz)]}
    png("incertain_avant", X[k[0]]); png("incertain", zz)

# ---------------------------------------------------------------- augmentation : memes tirages que donnees.augmenter
J["augmentation"] = []
for g in range(1, 13):
    a = random.Random(g)
    f, ang, zo = a.random() < 0.5, a.uniform(-15.0, 15.0), a.uniform(0.9, 1.1)
    lu = a.uniform(0.9, 1.1)
    v = donnees.augmenter(x0, random.Random(g))
    J["augmentation"].append({"graine": g, "miroir": bool(f), "angle": round(ang, 2), "zoom": round(zo, 4), "luminosite": round(lu, 4),
                              "reponse": reponse(v)})
    png("aug_%d" % g, v)

# ---------------------------------------------------------------- masque de saturation
hsv = np.asarray(im0.convert("HSV"))[..., 1]
mk = hsv.astype(np.float32) / 255 >= 0.20
J["masque"] = {"part_feuille": round(float(mk.mean()), 4), "feuille": reponse(np.where(mk[..., None], x0, 127.0)),
               "fond": reponse(np.where(mk[..., None], 127.0, x0)), "entiere": P[HEROS]}
png("masque", np.repeat((mk * 255)[..., None], 3, 2)); png("feuille_seule", np.where(mk[..., None], x0, 127.0))
png("fond_seul", np.where(mk[..., None], 127.0, x0)); png("saturation", np.repeat(hsv[..., None], 3, 2))

# ---------------------------------------------------------------- Grad-CAM : grille 7 x 7, cartes et poids
couche = [l for l in m.layers if len(l.output.shape) == 4][-1]
if isinstance(couche, tf.keras.Model):
    suite = m.layers[m.layers.index(couche) + 1:]

    def gm(x):
        f_ = z_ = couche(x, training=False)
        for l_ in suite:
            z_ = l_(z_, training=False) if isinstance(l_, tf.keras.layers.Dropout) else l_(z_)
        return f_, z_
else:
    g_ = tf.keras.Model(m.inputs, [couche.output, m.output])
    gm = lambda x: g_(x, training=False)          # noqa: E731


def gradcam(x):
    with tf.GradientTape() as tape:
        f, out = gm(tf.convert_to_tensor(x[None].astype(np.float32)))
        sc = tf.reduce_max(out, axis=1)
    g = tape.gradient(sc, f)
    w = tf.reduce_mean(g, axis=(1, 2)).numpy()[0]
    f = f.numpy()[0]
    return f, w, (f * w).sum(-1), out.numpy()[0]


J["gradcam"] = {}
for c, i in PAR_CLASSE.items():
    f, w, somme, out = gradcam(X[i])
    cam = np.maximum(somme, 0)
    con = (f * w).sum((0, 1))
    o = np.argsort(-con)
    ref = gradcam_S7.cartes(tf, m, X[i][None])[1][0]
    cam224 = tf.image.resize(cam[None, ..., None], (224, 224), method="bilinear").numpy()[0, ..., 0]
    J["gradcam"][c] = {"couche": couche.name, "forme": list(f.shape), "ecart_avec_le_script": float(np.abs(cam224 - ref).max()),
                       "grille": [[round(float(v / cam.max()), 4) for v in l] for l in cam], "max": float(cam.max()),
                       "somme": [[float("%.4g" % v) for v in l] for l in somme],
                       "poids_positifs": int((w > 0).sum()), "poids_negatifs": int((w < 0).sum()),
                       "cartes": [{"k": int(k_), "poids": float("%.4g" % w[k_]), "contribution": float("%.4g" % con[k_]),
                                   "carte": [[round(float(v), 3) for v in l] for l in f[..., k_]]} for k_ in list(o[:4]) + list(o[-2:])],
                       "probabilite": float(out.max())}
    np.save(os.path.join(S, "png", "cam_%s.npy" % c), cam224)

# ---------------------------------------------------------------- cartes apprises, du bord au motif
noms = [l.name for l in base.layers]
sorties, vus = [], set()
for l in base.layers:
    sh = l.output.shape
    if len(sh) == 4 and l.__class__.__name__ in ("Activation", "Add", "ReLU") or l.name in ("activation",):
        sorties.append(l)
par_taille = {}
for l in sorties:
    par_taille[int(l.output.shape[1])] = l
print({k: v.name for k, v in par_taille.items()})
ext = tf.keras.Model(base.inputs, [l.output for l in par_taille.values()])
J["cartes_apprises"] = {}
for (t, l), a in zip(par_taille.items(), ext(tf.convert_to_tensor(x0[None]), training=False)):
    a = a.numpy()[0]
    # canaux les plus "vivants" : ecart type spatial rapporte au maximum
    sc = a.std((0, 1))
    o = np.argsort(-sc)[:8]
    J["cartes_apprises"][str(t)] = {"couche": l.name, "canaux": int(a.shape[-1]), "choisis": [int(v) for v in o]}
    for r, k_ in enumerate(o):
        c_ = a[..., k_]; lo, hi = np.quantile(c_, .01), np.quantile(c_, .995)
        png("carte_%d_%d" % (t, r), np.clip((c_ - lo) / max(hi - lo, 1e-9), 0, 1) * 255)
pc = [l for l in base.layers if l.__class__.__name__ == "Conv2D"][0]
k0 = pc.kernel.numpy()
J["filtres_appris"] = {"couche": pc.name, "forme": list(k0.shape), "pas": list(pc.strides), "noyaux": [[[[round(float(v), 4) for v in k0[i, j, :, n]] for j in range(3)] for i in range(3)] for n in range(k0.shape[-1])]}

# ---------------------------------------------------------------- le CNN maison : convolution, ReLU, max pooling
e0 = tf.keras.models.load_model(os.path.join(R, "resultats/S6_determinisme/E0_F4_a/modele_E0_graine42.keras"))
print([(l.name, l.__class__.__name__, l.output.shape) for l in e0.layers])
J["parametres_maison"] = int(e0.count_params())
cv = [l for l in e0.layers if l.__class__.__name__ == "Conv2D"][0]
i0 = e0.layers.index(cv)
ch = e0.layers[i0:i0 + 4]
J["maison"] = {"couches": [(l.name, l.__class__.__name__, [int(v) for v in l.output.shape[1:]]) for l in e0.layers if len(l.output.shape) > 1]}
xm = donnees.normaliser(x0, "cnn_maison").astype(np.float32)
ex0 = tf.keras.Model(e0.inputs, [l.output for l in ch])
acts = [a.numpy()[0] for a in ex0(tf.convert_to_tensor(xm[None]), training=False)]
for l, a in zip(ch, acts):
    print(l.name, a.shape, a.min(), a.max())
np.savez_compressed(os.path.join(S, "png", "maison_bloc1.npz"), **{"a%d" % i: a for i, a in enumerate(acts)}, kernel=cv.kernel.numpy(),
                    noms=np.array([l.name for l in ch]), entree=xm)
np.savez_compressed(os.path.join(S, "png", "heros.npz"), x224=x0, hsv=hsv, masque=mk)
json.dump(J, open(os.path.join(S, "modele.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("fini", J["validation"], J["rescaling"], J["parametres_retenu"], J["parametres_maison"])
