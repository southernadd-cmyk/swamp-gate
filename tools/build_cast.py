"""Makes the story portraits in assets/cast from the CrypToadz characters (CC0).

Usage: python tools/build_cast.py <folder with TOADZ_n.gif> <game folder>
Uses the first frame of each picture and clears its flat background.
"""
import os, site, sys
sys.path.append(site.getusersitepackages())
from PIL import Image
CAST = {'henchman': 318, 'colonel': 466, 'adventurer': 1943, 'king': 3661, 'hero': 4035, 'tilly': 4911}
for name, i in CAST.items():
    im = Image.open(os.path.join(sys.argv[1], f'TOADZ_{i}.gif')).convert('RGBA')
    bg = im.getpixel((2, 2)); im.putdata([(0, 0, 0, 0) if p == bg else p for p in im.getdata()])
    # Redrawn at 96 pixels across, with few colours and hard edges, to match the toadz.
    im = im.resize((96, 96), Image.Resampling.BOX)
    solid = im.getchannel('A').point(lambda v: 255 if v > 120 else 0)
    im = im.convert('RGB').quantize(64, method=Image.Quantize.MEDIANCUT, dither=0).convert('RGBA'); im.putalpha(solid)
    path = os.path.join(sys.argv[2], 'assets', 'cast', name + '.png'); im.save(path, optimize=True); print(name, os.path.getsize(path))
