"""Makes assets/props.png: small dock goods, scaled down to 40% so they suit the toadz.

Usage: python tools/build_props.py <PathAndObjects.png> <game folder>
Art: Zabin, Daneeklu, Jetrel, Hyptosis, Redshrike, Bertram. CC BY-SA 3.0. See CREDITS.md.
"""
import os, site, sys
sys.path.append(site.getusersitepackages())
from PIL import Image, ImageChops, ImageEnhance, ImageFilter
im = Image.open(sys.argv[1]).convert('RGBA')
AREAS = {'cabbages': (384, 220, 416, 266), 'potatoes': (448, 220, 480, 266), 'tomatoes': (480, 220, 512, 266), 'sack': (352, 256, 384, 286),
         'logs': (128, 320, 160, 353), 'grain': (224, 324, 256, 353), 'corn': (256, 324, 288, 353), 'vase': (386, 352, 413, 396),
         'plant': (356, 290, 380, 320), 'roses': (228, 418, 252, 448), 'log': (199, 320, 216, 348)}
SCALE, H = .36, 20
pieces, x = [], 0
for name, area in AREAS.items():
    p = im.crop(area); p = p.crop(p.getbbox()); k = .5 if name in ('plant', 'roses') else SCALE
    p = p.resize((round(p.width * k), round(p.height * k)), Image.Resampling.BOX)
    solid = p.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    q = ImageEnhance.Brightness(p.convert('RGB')).enhance(1.35 if name in ('cabbages', 'potatoes', 'tomatoes', 'logs', 'log') else .92).quantize(8, dither=0).convert('RGBA'); q.putalpha(solid)
    # A black outline, like the toadz have.
    big = Image.new('RGBA', (p.width + 2, p.height + 2)); big.paste(q, (1, 1)); a = big.getchannel('A'); edge = Image.new('L', big.size)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): edge = ImageChops.lighter(edge, ImageChops.offset(a, dx, dy))
    ink = Image.new('RGBA', big.size, (12, 14, 14, 255)); ink.putalpha(edge); ink.alpha_composite(big); pieces.append((name, ink))
out = Image.new('RGBA', (sum(p.width for _, p in pieces), H)); spots = []
for name, p in pieces:
    out.paste(p, (x, 0)); spots.append(f'{name}: [{x}, {p.width}, {p.height}]'); x += p.width
out.save(os.path.join(sys.argv[2], 'assets', 'props.png'), optimize=True); print(', '.join(spots))
