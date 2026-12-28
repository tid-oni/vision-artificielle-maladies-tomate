"""Presentation Vision artificielle : les images du decor, en format large (16:9).

Memes calculs que outils/android/app_rosee/outils/preparer_eau.py (application Rosee), avec un autre cadrage.
Entrees : outils/android/_images_rosee/brut/ (images d'illustration creees avec Higgsfield)
Sorties : img/ et js/mots.js de ce dossier. L'application n'est pas touchee.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ICI = Path(__file__).resolve().parent
BRUT = ICI.parents[1] / "outils" / "android" / "_images_rosee" / "brut"
IMG = ICI / "img"
POLICE = str(ICI / "polices" / "InstrumentSans-Bold.ttf")
LUM = np.array([.2126, .7152, .0722], np.float32)


def ecrire(a, nom, **k):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(IMG / nom, method=6, **k)


def verdir(a):
    l = a * a
    g = l[..., 1]
    s = np.dstack([l[..., 0] * .60 + g * .015, g * .97, l[..., 2] * .92 + g * .070])
    y = (s * LUM).sum(2, keepdims=True)
    return np.sqrt(np.clip(y + (s - y) * .94, 0, 1))


def serres():
    haut = np.linspace(1, 0, 1080, dtype=np.float32)[:, None, None]
    for nom, source, gain, contraste, ciel, sat in (("aube", "aube_1.png", .98, 1.05, .20, 1.12), ("jour", "fond_3.png", 1.08, 1.02, .12, 1.06), ("dore", "dore_1.png", .98, 1.07, .20, 1.02), ("nuit", "nuit_1.png", 1.0, 1.02, .12, 1.10)):
        im = Image.open(BRUT / source).convert("RGB")
        im = im.crop((0, 215, 1536, 215 + 864)).resize((1920, 1080), Image.LANCZOS)
        l = (np.asarray(im).astype(np.float32) / 255) ** 2
        y = (l * LUM).sum(2, keepdims=True)
        t = np.power(np.clip((y + (l - y) * sat) * gain, 0, 1), contraste) * (1 - ciel * haut ** 2.4)
        ecrire(np.sqrt(np.clip(t, 0, 1)), f"serre_{nom}.webp", quality=80)


def limbe():
    im = Image.open(BRUT / "macro_3.png").convert("RGB").transpose(Image.ROTATE_270)      # la nervure principale devient horizontale
    ecrire(verdir(np.asarray(im.resize((1920, 1080), Image.LANCZOS)).astype(np.float32) / 255), "limbe.webp", quality=84)
    g = np.asarray(im.convert("L").resize((1280, 720), Image.LANCZOS)).astype(np.float32) / 255
    n = g / (ndimage.gaussian_filter(g, 30) + .06)
    fin = ndimage.gaussian_filter(n, .9) - ndimage.gaussian_filter(n, 7)
    large = ndimage.gaussian_filter(n, 7) - ndimage.gaussian_filter(n, 30)
    h = ndimage.gaussian_filter(-fin + large * 1.1, .7)
    gx, gy = ndimage.sobel(h, axis=1), ndimage.sobel(h, axis=0)
    k = 1 / np.quantile(np.hypot(gx, gy), .985)
    ecrire(np.dstack([np.clip(-gx * k, -1, 1) * .5 + .5, np.clip(-gy * k, -1, 1) * .5 + .5, np.clip(h * 1.4 + .5, 0, 1)]), "relief_limbe.webp", quality=84)


def arrondir(m, r):
    return ndimage.distance_transform_edt(ndimage.distance_transform_edt(m) <= r) <= r


def mot(texte, L=1240):
    """Chaque trait devient un ruban d'eau (voir l'application)."""
    pol = ImageFont.truetype(POLICE, 400)
    x0, y0, x1, y1 = pol.getbbox(texte)
    marge = 46
    pol = ImageFont.truetype(POLICE, round(400 * (L - 2 * marge) / (x1 - x0)))
    x0, y0, x1, y1 = pol.getbbox(texte)
    H = y1 - y0 + 2 * marge
    im = Image.new("L", (L, H), 0)
    ImageDraw.Draw(im).text((marge - x0, marge - y0), texte, fill=255, font=pol)
    brut = np.asarray(im).astype(np.float32) / 255
    m = arrondir(ndimage.gaussian_filter(brut, 8) > .40, 21)
    d = ndimage.distance_transform_edt(m)
    dehors = ndimage.distance_transform_edt(~m)
    crete = (d >= ndimage.maximum_filter(d, 5)) & (d > 9)
    ys, xs = np.where(crete)
    demi = float(np.median(d[crete])) * .96
    q = np.where(m, 1 - np.minimum(d, demi) / demi, 1 + dehors / demi)
    q = np.clip(ndimage.gaussian_filter(q, 3.2), 0, 1 / .6)
    s = np.clip(ndimage.gaussian_filter(.6 * q, 1.6), 0, 1)
    f = (1 - s * s) ** 3
    gx, gy = np.gradient(f, axis=1), np.gradient(f, axis=0)
    pente = float(np.quantile(np.hypot(gx, gy)[m], .998))
    nom = "mot_" + texte.lower()
    ecrire(np.dstack([1 - s, np.clip(gx / pente, -1, 1) * .5 + .5, np.clip(gy / pente, -1, 1) * .5 + .5]), nom + ".webp", lossless=True, quality=100)
    pts, libres = [], sorted(zip(ys, xs), key=lambda p: -d[p])
    np.random.default_rng(7).shuffle(libres)
    for y, x in libres:
        if all((y - b) ** 2 + (x - a) ** 2 > (demi * 1.7) ** 2 for a, b, _ in pts):
            pts.append((x, y, d[y, x]))
    pts.sort()
    print(nom, L, H, "demi-trait", round(demi, 1), "perles", len(pts))
    return f"  {texte.lower()}: {{ image: '{nom}', texte: '{texte}', rapport: {H / L:.4f}, marge: {marge / L:.4f}, demi: {demi / L:.5f}, pente: {pente * L:.3f}, perles: [" + ", ".join(f"[{x / L:.3f}, {y / L:.3f}, {r / L:.4f}]" for x, y, r in pts) + "] },\n"


serres()
limbe()
(ICI / "js" / "mots.js").write_text("// Écrit par preparer_images.py : les mots en eau. Tout est en parts de la largeur du mot.\nexport const MOTS = {\n" + mot("Vision") + mot("Merci") + "};\n", encoding="utf-8")
