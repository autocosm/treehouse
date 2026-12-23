"""The comic-book words and the impact star (assets/sprites/words.png): full colour edges, drawn at display size."""
import json
from PIL import Image

HEIGHT = 0.42  # raw px to sheet px: a word is about 150 px wide on a sheet that holds 2 px per game px
WORDS = {
    'thwack': (6, 14, 384, 330), 'pow': (402, 14, 756, 330), 'bonk': (774, 14, 1144, 330), 'wham': (1166, 14, 1522, 326),
    'shoo': (12, 350, 378, 650), 'scram': (394, 338, 762, 656), 'git': (782, 338, 1150, 660), 'honk': (1166, 346, 1526, 660),
    'ouch': (10, 676, 380, 990), 'zap': (394, 668, 766, 994), 'star': (794, 668, 1142, 1002), 'alert': (1258, 686, 1428, 990),
}


def build(P, out):
    rects, tiles, x, y, row, width = {}, [], 0, 0, 0, 640
    for name, box in WORDS.items():
        im = P.raw('words').crop(box); im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 60 else v))
        im = im.crop(im.getbbox()); im = im.resize((round(im.width * HEIGHT), round(im.height * HEIGHT)), Image.LANCZOS)
        if x + im.width + 2 > width: x, y, row = 0, y + row + 2, 0
        tiles.append((im, x, y)); rects[name] = {'x': x, 'y': y, 'w': im.width, 'h': im.height}
        x += im.width + 2; row = max(row, im.height)
    sheet = Image.new('RGBA', (width, y + row))
    for im, tx, ty in tiles: sheet.paste(im, (tx, ty))
    sheet.save(out + '/sprites/words.png', optimize=True)
    print(f'sprites/words.png  {sheet.width}x{sheet.height}')
    with open(out + '/sprites/words.json', 'w') as f:
        f.write('{ "meta": ' + json.dumps({'image': 'words.png', 'density': P.DENSITY, 'name': 'words'}) + ',\n"rects": {\n'
                + ',\n'.join(f'  {json.dumps(n)}: {json.dumps(r)}' for n, r in rects.items()) + '\n} }\n')
