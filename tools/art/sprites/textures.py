"""Material textures the structure painters sample: wood grain at several board heights, bark, oak leaves."""
import json, os
from PIL import Image
import numpy as np

# raw box of the clean middle of each board (no end caps)
WOOD = {'pine': (20, 38, 1510, 160), 'knotty': (20, 208, 1510, 336), 'oak': (20, 386, 1510, 536), 'weathered': (20, 836, 1510, 984)}
HEIGHTS = (6, 8, 10, 14, 20, 28)
LEAVES = [(40 + 384 * i, 40, 384 + 384 * i, 470) for i in range(4)]


def build(P, out):
    im = P.raw('wood')
    rows, y, meta = [], 0, {}
    for kind, box in WOOD.items():
        a = np.array(im.crop(box))
        solid = np.nonzero((a[:, :, 3] > 200).mean(1) > 0.9)[0]
        piece = im.crop((box[0], box[1] + int(solid[0]) + 3, box[2], box[1] + int(solid[-1]) - 2)).convert('L')
        for h in HEIGHTS:
            rows.append((piece.resize((512, h), Image.BOX), y)); meta[f'{kind}:{h}'] = [y, h]; y += h
    sheet = Image.new('L', (512, y))
    for r, ry in rows:
        sheet.paste(r, (0, ry))
    sheet.save(out + '/textures/wood.png', optimize=True)
    bark = P.raw('bark').convert('RGB').resize((256, 256), Image.BOX)
    bark.quantize(96, dither=Image.Dither.NONE).save(out + '/textures/bark.png', optimize=True)
    # leaf clusters: grey light level only, the theme's leaf colour is laid on in the game
    lv = P.raw('leaves'); cells = []
    a = np.array(lv)[:, :, 3] > 140
    for r in range(2):
        for c in range(4):
            x0, x1, y0, y1 = c * lv.width // 4, (c + 1) * lv.width // 4, r * lv.height // 2, (r + 1) * lv.height // 2
            ys, xs = np.nonzero(a[y0:y1, x0:x1])
            cells.append(P.cut('leaves', (x0 + int(xs.min()), y0 + int(ys.min()), x0 + int(xs.max()) + 1, y0 + int(ys.max()) + 1), 0.24))
    cw, ch = max(c.width for c in cells), max(c.height for c in cells)
    sheet = Image.new('LA', (cw * 4, ch * 2))
    for i, c in enumerate(cells):
        sheet.paste(c.convert('LA'), ((i % 4) * cw + (cw - c.width) // 2, (i // 4) * ch + (ch - c.height) // 2))
    sheet.save(out + '/textures/leaves.png', optimize=True)
    with open(out + '/textures/textures.json', 'w') as f:
        json.dump({'wood': {'width': 512, 'rows': meta}, 'bark': {'size': 256}, 'leaves': {'cell': [cw, ch], 'cols': 4, 'count': 8}}, f)
        f.write('\n')
    for n in ('wood', 'bark', 'leaves'):
        print(f'textures/{n}.png  {os.path.getsize(out + "/textures/" + n + ".png") / 1024:.0f} KB')
