"""Props, buildings and people, packed on one sheet of named rects; sizes are in screen px (half sheet px)."""
import json, os
from PIL import Image

#  name: (raw image, box, width on screen, height on screen or None to keep the shape)
ITEMS = {
    'toolbox': ('items1', (48, 76, 342, 288), 34, None), 'saw': ('items1', (424, 58, 742, 306), 34, None),
    'sawhorse': ('items1', (820, 76, 1102, 314), 62, 34), 'crate': ('items1', (1210, 52, 1476, 320), 40, 32),
    'board': ('items1', (28, 432, 384, 588), 50, None), 'hat': ('items1', (462, 392, 700, 602), 20, 14),
    'gloves': ('items1', (824, 396, 1092, 608), 20, None), 'gascan': ('items1', (1226, 352, 1460, 624), 19, None),
    'cable': ('items1', (64, 678, 334, 936), 25, None), 'breaker': ('items1', (484, 666, 662, 982), 19, 28),
    'lamp': ('items1', (824, 690, 1108, 968), 22, None), 'fridge': ('items1', (1240, 684, 1460, 980), 30, None),
    'generator': ('items2', (50, 44, 350, 322), 52, 44), 'winch': ('items2', (424, 80, 734, 336), 38, None),
    'cooler': ('items2', (836, 54, 1106, 312), 28, None), 'horn': ('items2', (1276, 40, 1460, 320), 16, None),
    'bucket': ('items2', (52, 382, 314, 638), 21, None), 'rubber': ('items2', (432, 380, 688, 638), 21, None),
    'lights': ('items2', (778, 374, 1122, 648), 28, None), 'hammock': ('items2', (1168, 408, 1514, 588), 36, None),
    'sign': ('items2', (42, 682, 326, 982), 50, None), 'token': ('items2', (480, 690, 628, 982), 12, None),
    'heart': ('items2', (832, 728, 1070, 948), 15, None), 'telescope': ('items2', (1190, 680, 1496, 982), 36, None),
    'house': ('house', None, 252, 230), 'playhouse': ('sheds', (44, 26, 602, 596), 130, None),
    'shed': ('sheds', (710, 110, 1502, 598), 176, None), 'fence': ('sheds', (34, 670, 1502, 970), 324, 68),
    'neighbor1': ('people', (1104, 42, 1430, 496), 42, None), 'neighbor2': ('people', (64, 528, 390, 1008), 42, None),
    'handL': ('people', (586, 732, 900, 924), 17, None), 'handR': ('people', (1114, 724, 1436, 930), 17, None),
    'portrait': ('people', (40, 16, 424, 400), 22, 22),
}


def build(P, out):
    ims = {}
    for name, (src, box, w, h) in ITEMS.items():
        if box is None:
            box = P.harden(P.raw(src), 60).getbbox()
        fx = w * P.DENSITY / (box[2] - box[0])
        ims[name] = P.cut(src, box, fx, h * P.DENSITY / (box[3] - box[1]) if h else None)
    # shelf packing, tallest first
    W, x, y, row, at = 1024, 0, 0, 0, {}
    for name in sorted(ims, key=lambda n: -ims[n].height):
        im = ims[name]
        if x + im.width > W:
            x, y, row = 0, y + row + 2, 0
        at[name] = (x, y); x += im.width + 2; row = max(row, im.height)
    sheet = Image.new('RGBA', (W, y + row))
    for n, p in at.items():
        sheet.paste(ims[n], p)
    P.save(sheet, out + '/sprites/props.png', 255)
    rects = ',\n'.join(f'  {json.dumps(n)}: {json.dumps({"x": at[n][0], "y": at[n][1], "w": ims[n].width, "h": ims[n].height})}' for n in ITEMS)
    with open(out + '/sprites/props.json', 'w') as f:
        f.write('{ "meta": {"image": "props.png", "density": %d},\n"rects": {\n%s\n} }\n' % (P.DENSITY, rects))
