"""Refait une étiquette Eucerin Sun Oil Control nette à partir de la photo du site (textes recopiés à l'identique).
Usage : python3 -I etiquette-eucerin.py photo-agrandie.jpg belleza.ttf sortie.jpg"""
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, ttf, out = sys.argv[1:4]
K = 2.5; im = Image.open(src).convert('RGB'); X0, Y0, W, H = 45, 700, 570, 1210
k = im.width / 700
big = im.crop([int(v * k) for v in (X0, Y0, X0 + W, Y0 + H)]).resize((int(W * K), int(H * K)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2))
A = np.asarray(big).astype('f4')
S = lambda v: int(round(v * K)); AMB, GRI, VER = (221, 140, 30), (146, 146, 152), (163, 196, 172)
o = Image.new('RGB', big.size, (252, 252, 251)); d = ImageDraw.Draw(o)
y = lambda v: S(v - Y0); x = lambda v: S(v - X0)
def plage(x0, y0, x1, y1, pal, T=900.):   # recolore une zone avec une palette nette
    b = A[y(y0):y(y1), x(x0):x(x1)]; P = np.array(pal, 'f4'); D = ((b[..., None, :] - P) ** 2).sum(-1); D -= D.min(-1, keepdims=True); w = np.exp(-D / T); w /= w.sum(-1, keepdims=True)
    o.paste(Image.fromarray((w @ P).clip(0, 255).astype('u1')), (x(x0), y(y0)))
def ligne(s, cx, base, larg, haut, col):  # texte centré, étiré à la largeur voulue
    f = ImageFont.truetype(ttf, 200); b = f.getbbox(s); t = Image.new('L', (b[2] - b[0] + 8, b[3] - b[1] + 8)); ImageDraw.Draw(t).text((4 - b[0], 4 - b[1]), s, 255, font=f); t = t.resize((S(larg), S(haut)), Image.LANCZOS); o.paste(Image.new('RGB', t.size, col), (x(cx) - t.width // 2, y(base) - t.height), t)
plage(125, 785, 511, 960, [(252, 252, 251), (36, 40, 50), (138, 28, 50)])
d.rectangle((x(500), y(780), x(520), y(818)), fill=(252, 252, 251)); d.ellipse((x(504), y(797), x(521), y(814)), outline=(60, 64, 74), width=S(1.4))
ligne('S U N  P R O T E C T I O N', 328, 999, 276, 21, (40, 42, 50))
sc = np.asarray(big.crop((x(488), y(916), x(600), y(1030))).convert('L')).astype('f4'); al = Image.fromarray(((225 - sc) / 110 * 255).clip(0, 255).astype('u1')); o.paste(Image.new('RGB', al.size, (120, 122, 130)), (x(488), y(916)), al)
d.rectangle((0, y(1197), o.width, y(1472)), fill=AMB); d.rectangle((0, y(1477), o.width, y(1531)), fill=GRI); d.rectangle((0, y(1537), o.width, y(1592)), fill=VER)
cx, cy, r = 329, 1199, 133; d.ellipse((x(cx - r), y(cy - r), x(cx + r), y(cy + r)), fill=(252, 252, 251))
plage(250, 1130, 446, 1246, [(252, 252, 251), AMB])
f = ImageFont.truetype(ttf, S(31)); s = 'TRÈS HAUTE PROTECTION'; adv = [f.getlength(c) + S(2.2) for c in s]; tot = sum(adv); R = S(140); a = -tot / R / 2
for c, w in zip(s, adv):
    m = a + w / 2 / R; g = Image.new('L', (S(60), S(60))); ImageDraw.Draw(g).text((S(30), S(42)), c, 255, font=f, anchor='ms'); g = g.rotate(-math.degrees(m), Image.BICUBIC, center=(S(30), S(42)))
    o.paste(Image.new('RGB', g.size, AMB), (int(x(cx) + R * math.sin(m)) - S(30), int(y(cy) - R * math.cos(m)) - S(42)), g); a += w / R
ligne('SPF  UVB', 297, 1289, 98, 22, AMB); ligne('UVA', 387, 1289, 47, 22, AMB); d.ellipse((x(355), y(1246), x(419), y(1310)), outline=AMB, width=S(2.2))
plage(180, 1340, 482, 1462, [AMB, (255, 253, 240)])
ligne('ADVANCED SPECTRAL TECHNOLOGY', 329, 1517, 518, 25, (44, 46, 56)); ligne('PEAU À IMPERFECTIONS', 329, 1581, 392, 33, (38, 52, 52))
ligne('TOUCHER SEC', 334, 1677, 334, 36, (204, 124, 24)); ligne('SUN GEL-CRÈME', 331, 1742, 372, 45, (34, 38, 46))
ligne('LABORATOIRES DERMATOLOGIQUES EUCERIN', 329, 1834, 544, 23, (132, 28, 48))
o.save(out, quality=95); print(o.size)
