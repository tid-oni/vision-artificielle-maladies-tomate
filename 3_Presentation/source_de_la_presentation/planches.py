"""Planches des étapes, huit vues par planche avec leur nom : python planches.py <dossier des vues> <dossier des planches>"""
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True); f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 20)
for d in sorted({os.path.basename(p)[:3] for p in glob.glob(src + '/d*_e*.jpg')}):
    v = sorted(glob.glob(f'{src}/{d}_e*.jpg'))
    for n in range(0, len(v), 8):
        lot = v[n:n + 8]; L = 800; H = round(L * 722 / 1188); lig = -(-len(lot) // 2); s = Image.new('RGB', (2 * L + 8, lig * (H + 26)), '#111'); g = ImageDraw.Draw(s)
        for i, p in enumerate(lot):
            x, y = (i % 2) * (L + 8), (i // 2) * (H + 26); b = os.path.basename(p)[:-4].split('_'); g.text((x + 8, y + 2), f'Diapo {int(b[0][1:])}   etape {int(b[1][1:])}   avancement {int(b[2][1:])} %', font=f, fill='#fff'); s.paste(Image.open(p).resize((L, H), Image.LANCZOS), (x, y + 26))
        s.save(f'{dst}/{d}_{n // 8 + 1}.jpg', quality=86)
print(len(glob.glob(dst + '/*.jpg')), 'planches')
