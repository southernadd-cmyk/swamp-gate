"""Draws the interface art in assets/ui: icons, wood, parchment, leaf, water and the suspicion eyes. Our own art.
Usage: python tools/build_ui.py <game folder>
"""
import os, random, sys
from PIL import Image
out = os.path.join(sys.argv[1], 'assets', 'ui'); os.makedirs(out, exist_ok=True)
P = {'.': None, 'c': '#fff3cf', 'y': '#ffd23f', 'o': '#d9822b', 'g': '#7fc25a', 'G': '#3f7f45', 'b': '#1c120b', 'r': '#e0503c', 'w': '#a5713f', 's': '#9fb0a8', 'u': '#6fc3c9'}
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def art(rows):
    im = Image.new('RGBA', (len(rows[0]), len(rows)))
    for y, r in enumerate(rows):
        assert len(r) == len(rows[0]), rows
        for x, c in enumerate(r):
            if P[c]: im.putpixel((x, y), rgb(P[c]))
    return im
ICONS = {
 'point': '............ .bb......... .byb........ .byyb....... .byyyb...... .byyyyb..... .byyyyb..... .byyyb...... .byyb....... .byb........ .bb......... ............',
 'in': '..ssssssss.. .ss......ss. .s........s. .s....g...s. .s....gg..s. .sggggggg.s. .sgggggggg.. .sggggggg.s. .s....gg..s. .s....g...s. .s........s. .s........s.',
 'out': '...rrrrrr... ..rrrrrrrr.. .rrrrrrrrrr. rrrrrrrrrrrr rccccccccccr rccccccccccr rccccccccccr rrrrrrrrrrrr .rrrrrrrrrr. ..rrrrrrrr.. ...rrrrrr... ............',
 'look': '...cccc..... ..cuuuuc.... .cucuuuuc... .cuuuuuuc... .cuuuuuuc... .cuuuuuuc... ..cuuuuc.... ...ccccww... ........www. .........www ..........ww ............',
 'compare': '............ .gg.gg...... .gbggb..oo.o .ggggg..oboo ggggggg.oooo gbbbbbgooooo ggggggobbbbo .g...g.ooooo ........o..o ............ cccccccccccc ............',
 'rules': '.ccccccccc.. cwcccccccwc. cwcccccccwc. .cbbbbbbc... .cccccccc... .cbbbbbbc... .cccccccc... .cbbbbcccc.. .cccccccccc. .ccccccccwc. cccccccccwc. .ccccccccc..',
 'menu': '............ .wwwwwwwwww. .wccccccccw. .wwwwwwwwww. ............ .wwwwwwwwww. .wccccccccw. .wwwwwwwwww. ............ .wwwwwwwwww. .wccccccccw. .wwwwwwwwww.',
 'next': '............ .....yy..... .....yyy.... .....yyyy... .yyyyyyyyy.. .yyyyyyyyyy. .yyyyyyyyyy. .yyyyyyyyy.. .....yyyy... .....yyy.... .....yy..... ............',
 'back': '............ .....yy..... ....yyy..... ...yyyy..... ..yyyyyyyyy. .yyyyyyyyyy. .yyyyyyyyyy. ..yyyyyyyyy. ...yyyy..... ....yyy..... .....yy..... ............',
 'skip': '............ .yy...yy.... .yyy..yyy... .yyyy.yyyy.. .yyyyyyyyyy. .yyyyyyyyyyy .yyyyyyyyyyy .yyyyyyyyyy. .yyyy.yyyy.. .yyy..yyy... .yy...yy.... ............',
 'read': '.....c...... ....cc...u.. ...ccc....u. cccccc.u..u. cccccc..u..u cccccc..u..u cccccc..u..u cccccc..u..u cccccc.u..u. ...ccc....u. ....cc...u.. .....c......',
 'boat': '......c..... ......cc.... ......ccc... ......cccc.. ......ccccc. ......w..... ......w..... wwwwwwwwwwww .wwwwwwwwww. ..wwwwwwww.. uu.uuuu.uuuu ............',
 'lamp': '.....ss..... ....s..s.... ...ssssss... ....yyyy.... ...yyccyy... ...ycccyy... ...ycccyy... ...yyccyy... ....yyyy.... ...ssssss... ..ssssssss.. ............',
 'cog': '.....ss..... ..s.ssss.s.. .ssssssssss. ..ssssssss.. .sssb..bsss. sssb....bsss sssb....bsss .sssb..bsss. ..ssssssss.. .ssssssssss. ..s.ssss.s.. .....ss.....',
 'help': '...yyyyyy... ..yyyyyyyy.. ..yy....yy.. ........yy.. .......yyy.. .....yyyy... ....yyy..... ....yy...... ............ ....yy...... ....yy...... ............',
 'heart': '............ ..rrr..rrr.. .rcrrrrrrrr. .rcrrrrrrrr. .rrrrrrrrrr. .rrrrrrrrrr. ..rrrrrrrr.. ...rrrrrr... ....rrrr.... .....rr..... ............ ............',
 'door': '..wwwwwwww.. ..wbbbbbbw.. ..wbooooow.. ..wbooooow.. ..wbooooow.. ..wbooyoow.. ..wbooooow.. ..wbooooow.. ..wbooooow.. ..wbooooow.. .wwwwwwwwww. ............',
 'home': '.....oo..... ....oooo.... ...oooooo... ..oooooooo.. .oooooooooo. oooooooooooo ..cccccccc.. ..cuuccwwc.. ..cuuccwwc.. ..ccccwwwc.. ..ccccwwcc.. ............',
 'talk': '............ .cccccccccc. cccccccccccc cccccccccccc ccbbccbbccbb ccbbccbbccbb cccccccccccc cccccccccccc .cccccccccc. ..ccc....... ..cc........ ..c.........',
 'again': '....yyyy.... ..yyyyyyyy.. .yyy....yyy. .yy......yy. yyyyyy...... .yyyy....... ..yy......yy .........yy. .yyy....yyy. ..yyyyyyyy.. ....yyyy.... ............',
 'leaf': '............ .......ggg.. .....ggggg.. ...ggggGgg.. ..ggggGggg.. ..gggGgggg.. ..ggGggggg.. ..gGggggg... ..Ggggg..... .G.......... G........... ............',
 'hush': '...cccccc... ..cccccccc.. .cccccccccc. .cbbccccbbc. .cccccccccc. .cccccccccc. .cbrbrbrbrc. .cccccccccc. ..cccccccc.. ...cccccc... ............ ............',
}
sheet = Image.new('RGBA', (12 * len(ICONS), 12))
for i, (n, a) in enumerate(ICONS.items()): 
    im = art(a.split()); assert im.size == (12, 12), (n, im.size); sheet.paste(im, (i * 12, 0))
sheet.save(os.path.join(out, 'icons.png'), optimize=True); print('ICONS =', list(ICONS))
eyes = Image.new('RGBA', (26, 8))
eyes.paste(art('....bbbbb.... ..bbsssssbb.. .bsssssssssb. bsssssssssssb bbsssssssssbb .bbbbbbbbbbb. ..b..b.b..b.. .............'.split()), (0, 0))
eyes.paste(art('....bbbbb.... ..bbyyyyybb.. .byyyrrryyyb. byyyrbbbryyyb byyyrbbbryyyb .byyyrrryyyb. ..bbyyyyybb.. ....bbbbb....'.split()), (13, 0))
eyes.save(os.path.join(out, 'eyes.png'), optimize=True)
def tile(name, w, h, base, bits, seed):
    rnd = random.Random(seed); im = Image.new('RGBA', (w, h), rgb(base))
    for colour, n, lo, hi in bits:
        for _ in range(n):
            y, x, l = rnd.randrange(h), rnd.randrange(w), rnd.randint(lo, hi)
            for k in range(l): im.putpixel(((x + k) % w, y), rgb(colour))
    im.save(os.path.join(out, name + '.png'), optimize=True)
tile('wood', 48, 16, '#5a3c26', [('#4d3220', 9, 8, 20), ('#64452d', 6, 6, 16)], 3)
tile('wood-lit', 48, 16, '#7a5230', [('#6b4629', 9, 8, 20), ('#875d38', 6, 6, 16)], 3)
tile('paper', 32, 32, '#eadfb6', [('#e2d5a6', 22, 1, 4), ('#f1e8c6', 14, 1, 3)], 5)
tile('leaf', 32, 32, '#cfe3c0', [('#c3dab2', 22, 1, 5), ('#d9eacc', 14, 1, 3)], 6)
tile('swamp', 64, 64, '#0b181b', [('#0e2023', 34, 3, 9), ('#0a1417', 24, 2, 7)], 8)
tile('panel', 32, 32, '#142a2c', [('#17302f', 22, 2, 7), ('#122628', 14, 2, 5)], 9)
