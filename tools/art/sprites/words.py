"""The comic-book words and the impact star (assets/sprites/words.png), and the HUD's hearts, the heart container and
the acorns (hearts.png): soft edges, drawn at display size."""
import json
from PIL import Image

HEIGHT = 0.42  # raw px to sheet px: a word is about 150 px wide on a sheet that holds 2 px per game px
WORDS = {
    'thwack': (6, 14, 384, 330), 'pow': (402, 14, 756, 330), 'bonk': (774, 14, 1144, 330), 'wham': (1166, 14, 1522, 326),
    'shoo': (12, 350, 378, 650), 'scram': (394, 338, 762, 656), 'git': (782, 338, 1150, 660), 'honk': (1166, 346, 1526, 660),
    'ouch': (10, 676, 380, 990), 'zap': (394, 668, 766, 994), 'star': (794, 668, 1142, 1002), 'alert': (1258, 686, 1428, 990),
}
MORE = {'chomp': (16, 548, 376, 934), 'splat': (394, 548, 744, 934), 'caw': (776, 560, 1140, 942), 'clonk': (1152, 544, 1512, 942)}  # on the hearts picture
# name: (raw, box, width on screen in game px); this sheet holds 4 px per game px
HEARTS = {'full': ('hearts', (32, 152, 366, 470), 18), 'empty': ('hearts', (400, 152, 734, 470), 18), 'big': ('hearts', (736, 56, 1176, 540), 30),
          'burst': ('hearts', (1184, 136, 1512, 492), 34), 'acorn': ('crow_attack', (832, 664, 1072, 872), 10), 'acorns': ('crow_attack', (1112, 560, 1520, 968), 26)}


def build(P, out):
    words = {n: ('words', b, HEIGHT) for n, b in WORDS.items()} | {n: ('hearts', b, HEIGHT) for n, b in MORE.items()}
    pack(P, out, 'words', words, 640, P.DENSITY)
    pack(P, out, 'hearts', {n: (src, b, None, w * 4) for n, (src, b, w) in HEARTS.items()}, 256, 4)


def pack(P, out, name, items, width, density):
    rects, tiles, x, y, row = {}, [], 0, 0, 0
    for key, (src, box, f, *w) in items.items():
        im = P.raw(src).crop(box); im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 60 else v))
        im = im.crop(im.getbbox()); k = f or w[0] / im.width
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        if x + im.width + 2 > width: x, y, row = 0, y + row + 2, 0
        tiles.append((im, x, y)); rects[key] = {'x': x, 'y': y, 'w': im.width, 'h': im.height}
        x += im.width + 2; row = max(row, im.height)
    sheet = Image.new('RGBA', (width, y + row))
    for im, tx, ty in tiles: sheet.paste(im, (tx, ty))
    sheet.save(f'{out}/sprites/{name}.png', optimize=True)
    print(f'sprites/{name}.png  {sheet.width}x{sheet.height}')
    with open(f'{out}/sprites/{name}.json', 'w') as f:
        f.write('{ "meta": ' + json.dumps({'image': name + '.png', 'density': density, 'name': name}) + ',\n"rects": {\n'
                + ',\n'.join(f'  {json.dumps(n)}: {json.dumps(r)}' for n, r in rects.items()) + '\n} }\n')
