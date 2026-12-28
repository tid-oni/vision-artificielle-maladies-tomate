"""Planche contact : python planche.py sortie.jpg colonnes largeur image1 image2 …"""
import sys
from PIL import Image
sortie, col, l = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ims = [Image.open(p) for p in sys.argv[4:]]
h = round(l * ims[0].height / ims[0].width); lignes = -(-len(ims) // col); f = Image.new('RGB', (col * l + (col - 1) * 8, lignes * h + (lignes - 1) * 8), '#000')
for i, im in enumerate(ims): f.paste(im.resize((l, h), Image.LANCZOS), ((i % col) * (l + 8), (i // col) * (h + 8)))
f.save(sortie, quality=86); print(sortie, f.size)
