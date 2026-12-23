"""Props, buildings and people on one sheet of named rects (props), and the vehicles, yard and storm gear of Levels 6 to 8
on a second (gear), so each keeps its own palette. Sizes are in screen px (half sheet px)."""
import json
from PIL import Image
import numpy as np

#  name: (raw image, box, width on screen, height on screen or None to keep the shape)
PROPS = {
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

GEAR = {
    'truck': ('truck', (24, 56, 1516, 498), 204, None), 'cart': ('truck', (76, 696, 560, 940), 50, None),
    'trolley': ('truck', (756, 688, 976, 908), 18, None), 'brake': ('truck', (1232, 600, 1380, 940), 22, None),
    'heater': ('fittings', (52, 64, 276, 288), 25, None), 'shovel': ('fittings', (360, 88, 748, 260), 44, None),
    'lantern': ('fittings', (892, 40, 1016, 288), 13, None), 'battery': ('fittings', (1152, 120, 1504, 272), 38, None),
    'tarp': ('fittings', (24, 428, 316, 584), 32, None), 'tarped': ('fittings', (412, 348, 704, 644), 64, 49),
    'door': ('fittings', (868, 344, 1040, 640), 26, None), 'gutter': ('fittings', (1148, 472, 1512, 560), 50, None),
    'floodlight': ('fittings', (56, 724, 304, 924), 25, None), 'gate': ('fittings', (416, 716, 712, 968), 38, None),
    'vane': ('fittings', (824, 692, 1096, 972), 32, None), 'plug': ('fittings', (1260, 688, 1440, 972), 14, None),
    'backFence': ('strips', (8, 104, 1528, 376), 360, None), 'mud': ('strips', (8, 552, 1528, 660), 212, None),
    'gravel': ('strips', (8, 836, 1528, 924), 214, None),
}


def tall_door(P, h):
    """The pink door without its little roof, made `h` screen px tall: only plain plank rows are drawn out, never the heart, knob or hinges."""
    im = P.raw('fittings').crop((880, 406, 1029, 637))
    keep = [(0, 56), (86, 126), (164, 231)]  # heart and hinge, knob, hinge and foot
    f = 30 * P.DENSITY / im.width; H = h * P.DENSITY
    spare = H - sum(round((b - a) * f) for a, b in keep)
    out = Image.new('RGBA', (30 * P.DENSITY, H)); y = 0
    for i, (a, b) in enumerate(keep):
        part = im.crop((0, a, im.width, b)).resize((out.width, round((b - a) * f)), Image.LANCZOS); out.paste(part, (0, y)); y += part.height
        if i < 2:
            gap = spare // 2 if i == 0 else H - y - round((keep[2][1] - keep[2][0]) * f)
            out.paste(im.crop((0, b, im.width, keep[i + 1][0])).resize((out.width, gap), Image.BICUBIC), (0, y)); y += gap
    return P.harden(out, 60)


def lamps_off(im):
    """The floodlight with its two lenses dark: bright pixels above the sensor become grey glass."""
    a = np.array(im).astype(int); lit = (a[..., :3].mean(axis=2) > 120) & (a[..., 0] >= a[..., 2]) & (np.arange(len(a))[:, None] < len(a) * 0.62)
    g = (a[..., :3].mean(axis=2) * 0.42).astype(int)
    for k, add in enumerate((0, 6, 14)): a[..., k] = np.where(lit, g + add, a[..., k])
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')


def build(P, out):
    pack(P, out, 'props', cut_all(P, PROPS), 1024)
    gear = cut_all(P, GEAR)
    gear['door'] = gear['door'].transpose(Image.Transpose.ROTATE_90)  # carried flat over his head
    gear['cabinDoor'] = tall_door(P, 111); gear['floodlightOff'] = lamps_off(gear['floodlight'])
    pack(P, out, 'gear', gear, 768)


def cut_all(P, items):
    ims = {}
    for name, (src, box, w, h) in items.items():
        if box is None:
            box = P.harden(P.raw(src), 60).getbbox()
        fx = w * P.DENSITY / (box[2] - box[0])
        ims[name] = P.cut(src, box, fx, h * P.DENSITY / (box[3] - box[1]) if h else None)
    return ims


def pack(P, out, sheet_name, ims, W):
    """Shelf packing, tallest first."""
    x, y, row, at = 0, 0, 0, {}
    for name in sorted(ims, key=lambda n: -ims[n].height):
        im = ims[name]
        if x + im.width > W:
            x, y, row = 0, y + row + 2, 0
        at[name] = (x, y); x += im.width + 2; row = max(row, im.height)
    sheet = Image.new('RGBA', (W, y + row))
    for n, p in at.items():
        sheet.paste(ims[n], p)
    P.save(sheet, f'{out}/sprites/{sheet_name}.png', 255)
    rects = ',\n'.join(f'  {json.dumps(n)}: {json.dumps({"x": at[n][0], "y": at[n][1], "w": ims[n].width, "h": ims[n].height})}' for n in ims)
    with open(f'{out}/sprites/{sheet_name}.json', 'w') as f:
        f.write('{ "meta": {"image": "%s.png", "density": %d},\n"rects": {\n%s\n} }\n' % (sheet_name, P.DENSITY, rects))
