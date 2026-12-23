"""Builds assets/toadz.png (one sprite sheet) and js/toadz.js (their visible features).

Usage: python tools/build_toadz.py <folder with TOADZ_n.png and TOADZ_n.json> <game folder>
Source: github.com/wattsyart/cryptoadz-chained, assets/ (CC0). See CREDITS.md.

Only toadz whose features can be seen clearly at 36 x 36 pixels are used, and only flat
backgrounds, which are cut out here.
"""
import json, os, random, site, sys
sys.path.append(site.getusersitepackages())
from collections import Counter, defaultdict
from PIL import Image

SRC, GAME = sys.argv[1:3]
S, COLS = 36, 20

HATS = {'Backward Cap': 'cap', 'Fun Cap': 'cap', 'Periwinkle Cap': 'cap', 'Plaid Cap': 'cap', 'Rusty Cap': 'cap',
        'Dark Tall Hat': 'tall hat', 'Orange Tall Hat': 'tall hat', 'Tophat': 'tall hat', 'Fez': 'fez',
        'Floppy Hat': 'floppy hat', 'Short Feathered Hat': 'feathered hat',
        'Grey Knit Hat': 'woolly hat', 'Orange Knit Hat': 'woolly hat', 'Teal Knit Hat': 'woolly hat',
        'Red Gnome': 'pointed hat', 'Teal Gnome': 'pointed hat', 'Wizard': 'pointed hat'}
HAIR = {'Wild Black': 'wild black hair', 'Wild Orange': 'wild orange hair', 'Wild White': 'wild white hair',
        'Swept Orange': 'orange hair', 'Swept Purple': 'purple hair', 'Swept Teal': 'teal hair',
        'Aqua Sidepart': 'green hair', 'Swampy Sidepart': 'olive hair', 'Bowlcut': 'brown hair',
        'Rainbow Mohawk': 'a rainbow mohawk', 'Aqua Mohawk': 'a green mohawk'}
GLASSES = {'3D', 'Cool Shades', 'Nerd', 'Nounish Blue', 'Nounish Red', 'Round Shades', 'Red & Black Goggles',
           'Thick Round', 'Thick Square', 'White & Red Goggles'}
EYES_UNCLEAR = {'Judgment', 'Gold Specs', 'Nice Shades', 'Violet Goggles', 'Black & Blue Goggles', 'Bandit', 'Butthole', 'Patch',
                # Large eyes that could be mistaken for glasses.
                'Awake', 'Dilated', 'Anime', 'Gremplin', 'Creep', 'Croaked', 'Big Crazy Red', 'Big Crazy Orange', 'Glowing Blue'}
FLIES = {'One Fly': 1, 'Two Flies': 2, 'Three Flies': 3, 'Four Flies': 4}
HOODS = {'Force Hoodie', 'Grey Hoodie', 'Slime Hoodie', 'Mysterious Hoodie'}
EXTRAS_OK = {None, 'Watch', 'Earring', 'Blush'}
BODY = {'Normal': 'green', 'Toadbot': 'grey', 'Undead': 'dark green', 'Blue Cat': 'pale blue', 'Ape': 'brown',
        'Hypnotic': 'brown and gold', 'Albino': 'white', 'Gargoyle': 'dark grey', 'Pasty': 'white', 'Sleepy': 'dark teal',
        'Gummy Slime': 'lime green', 'Only Socks': 'pink', 'Alien': 'mint green', 'Gremplin Green': 'green spotted',
        'Lasagna': 'orange striped', 'Gorilla': 'purple', 'Gremplin Blue': 'teal', 'Dog': 'golden', 'Gummy Blue': 'blue',
        'Gummy Peach': 'peach', 'Booger': 'green', 'Gummy Raspberry': 'raspberry', 'Berry': 'lilac',
        'Chimp': 'tan', 'Bones': 'white', 'Gummy Tropical': 'turquoise', 'Creep': 'white striped',
        'Angry': 'red and orange', 'Blood Bones': 'red', 'Toadenza': 'patchwork'}
FLAT = {'95', 'Blanket', 'Bruise', 'Bubblegum', 'Damp', 'Dark', 'Greige', 'Greyteal', 'Middlegrey', 'Salmon', 'Violet'}


def load():
    out = {}
    for i in range(1, 6970):
        png = os.path.join(SRC, f'TOADZ_{i}.png')
        if not os.path.exists(png): continue
        a = {t['trait_type']: t['value'] for t in json.load(open(png[:-3] + 'json', encoding='utf8'))['attributes']}
        if 'Custom' in a or a.get('Background') not in FLAT: continue
        out[i] = (a, Image.open(png).convert('RGB'))
    return out


def features(a):
    head, eyes, acc, clothes = a.get('Head'), a.get('Eyes'), a.get('Accessory I'), a.get('Clothes')
    if head and head not in HATS and head not in HAIR: return None
    if eyes in EYES_UNCLEAR or a.get('Accessory II') not in EXTRAS_OK or a['Body'] not in BODY: return None
    if acc and acc not in FLIES and acc not in HOODS: return None
    hood = acc in HOODS or clothes in HOODS
    if hood and head: return None
    return {'colour': BODY[a['Body']], 'kind': {'Toadbot': 'robot', 'Bones': 'skeleton', 'Blood Bones': 'skeleton'}.get(a['Body'], 'toad'),
            'hat': HATS.get(head), 'hair': HAIR.get(head), 'glasses': eyes in GLASSES, 'flies': FLIES.get(acc, 0), 'hood': hood}


def cut(im):
    """Clear the flat background. None if a patch of its colour is enclosed by the toad."""
    px, bg = im.load(), im.getpixel((0, 0))
    seen, todo = set(), [(x, y) for x in range(S) for y in range(S) if (x in (0, S-1) or y == 0) and px[x, y] == bg]
    while todo:
        p = todo.pop()
        if p in seen: continue
        seen.add(p); x, y = p
        todo += [(u, v) for u, v in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)) if 0 <= u < S and 0 <= v < S and px[u, v] == bg and (u, v) not in seen]
    if sum(px[x, y] == bg for x in range(S) for y in range(S)) != len(seen): return None
    out = im.convert('RGBA')
    for p in seen: out.putpixel(p, (0, 0, 0, 0))
    return out


def main():
    all_ = load()
    # Colours that belong to a trait: if a toad's background is one of them, part of it would vanish.
    seen, with_colour = Counter(), defaultdict(Counter)
    for a, im in all_.values():
        bg = im.getpixel((0, 0)); cols = {c for _, c in im.getcolors(1296)} - {bg}
        for k, v in a.items():
            if k in ('Background', '# Traits', 'Size'): continue
            seen[k, v] += 1
            for c in cols: with_colour[k, v][c] += 1
    def safe(a, bg):
        return all(with_colour[k, v][bg] < .5 * seen[k, v] for k, v in a.items() if k not in ('Background', '# Traits', 'Size'))
    pool = []
    for i, (a, im) in all_.items():
        f = features(a)
        if not f or not safe(a, im.getpixel((0, 0))): continue
        c = cut(im)
        if c: pool.append((i, {**f, 'tall': a['Size'] == 'Tall'}, c))
    random.Random(7).shuffle(pool)
    plain = lambda f: not (f['hat'] or f['hair'] or f['glasses'] or f['flies'] or f['hood'])
    # Toadz with one feature only, for the early nights and the comparison pages.
    def only(key, value):
        return lambda f: f['kind'] == 'toad' and f[key] == value and sum(bool(f[k]) for k in ('hat', 'hair', 'glasses', 'flies', 'hood')) == 1
    single = [(f'only {h}', 6, only('hat', h)) for h in sorted(set(HATS.values()))] + [('only glasses', 16, only('glasses', True))]
    single += [(f'only {n} flies', 5, only('flies', n)) for n in (1, 2, 3, 4)] + [(f'only {h}', 2, only('hair', h)) for h in sorted(set(HAIR.values()))]
    quotas = single + [('pointed', 24, lambda f: f['hat'] == 'pointed hat'), ('hood', 30, lambda f: f['hood']),
              ('hat+glasses', 30, lambda f: f['hat'] and f['glasses']), ('hat+flies', 18, lambda f: f['hat'] and f['flies']),
              ('glasses+flies', 18, lambda f: f['glasses'] and f['flies']), ('robot', 32, lambda f: f['kind'] == 'robot'),
              ('skeleton', 24, lambda f: f['kind'] == 'skeleton'), ('many flies', 26, lambda f: f['flies'] > 2),
              ('few flies', 26, lambda f: 0 < f['flies'] < 3), ('hair', 40, lambda f: f['hair']), ('glasses', 50, lambda f: f['glasses']),
              ('hat', 60, lambda f: f['hat']), ('plain', 50, plain)]
    chosen = {}
    for name, n, want in quotas:
        have = sum(bool(want(f)) for f, _ in chosen.values())
        for i, f, c in pool:
            if have >= n: break
            if i not in chosen and want(f): chosen[i] = (f, c); have += 1
        print(f'{name}: {have} (pool {sum(bool(want(f)) for _, f, _ in pool)})')
    ids = sorted(chosen)
    sheet = Image.new('RGBA', (COLS * S, -(-len(ids) // COLS) * S))
    for n, i in enumerate(ids): sheet.paste(chosen[i][1], (n % COLS * S, n // COLS * S))
    sheet.quantize(255, method=Image.Quantize.FASTOCTREE, dither=0).save(os.path.join(GAME, 'assets', 'toadz.png'), optimize=True) if len(sheet.getcolors(99999)) <= 255 else sheet.save(os.path.join(GAME, 'assets', 'toadz.png'), optimize=True)
    rows = [json.dumps({'id': i, **chosen[i][0]}) for i in ids]
    with open(os.path.join(GAME, 'js', 'toadz.js'), 'w', encoding='utf8', newline='\n') as fh:
        fh.write("// Made by tools/build_toadz.py. CrypToadz by Gremplin, CC0. In sprite sheet order.\n"
                 "(function (root, list) { if (typeof module === 'object' && module.exports) module.exports = list; else root.SwampToadz = list; })\n"
                 "(typeof self !== 'undefined' ? self : this, [\n  " + ',\n  '.join(rows) + '\n]);\n')
    print(len(ids), 'toadz from', len(pool), 'usable;', os.path.getsize(os.path.join(GAME, 'assets', 'toadz.png')), 'bytes')
main()
