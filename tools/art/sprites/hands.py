"""Luke's hands in every pose: where they are, and the gloves (or the sore red skin) painted over them.

The poses are drawn bare-handed. HANDS marks each hand in the raw picture: its middle, the wrist it
hangs from, and how far the fingers reach. The skin inside becomes a glove: shaded from the drawing's
own light and dark, a cuff at the wrist, an inked edge one pixel wider than the hand. Three looks are
packed side by side on one small sheet; each frame in luke.json says where its hands are (`hands`).
"""
import numpy as np
from PIL import Image

# (middle x, y, wrist x, y, reach) in raw px; the first hand is also the frame's `hand` anchor
HANDS = {
    'run0': [(357, 170, 332, 186, 28), (168, 258, 170, 232, 28)], 'run1': [(806, 244, 788, 224, 26), (700, 258, 698, 232, 28)],
    'run2': [(1340, 152, 1316, 170, 28), (1163, 258, 1165, 232, 28)], 'run3': [(320, 150, 295, 166, 28), (178, 224, 186, 202, 26)],
    'run4': [(831, 150, 806, 166, 28), (690, 224, 698, 202, 26)], 'run5': [(1353, 150, 1328, 166, 28), (1214, 224, 1222, 202, 26)],
    'haul0': [(301, 632, 305, 660, 25), (187, 645, 187, 668, 25)], 'haul1': [(815, 632, 818, 660, 25), (699, 645, 699, 668, 25)],
    'haul2': [(1335, 632, 1337, 660, 25), (1218, 645, 1220, 668, 25)],
    'idle0': [(149, 312, 146, 284, 30), (213, 308, 211, 282, 26)], 'idle1': [(514, 312, 510, 284, 30), (584, 308, 582, 282, 26)],
    'jump': [(985, 36, 983, 62, 28), (817, 272, 830, 246, 30)], 'fall': [(1172, 134, 1190, 160, 36), (1390, 120, 1374, 148, 36)],
    'crouch': [(306, 828, 276, 818, 34), (180, 838, 154, 824, 32)], 'reach': [(642, 728, 606, 730, 44)],
    'hold': [(908, 642, 911, 668, 25), (956, 640, 960, 668, 26)], 'balance': [(1465, 742, 1430, 744, 38), (1125, 718, 1154, 716, 36)],
    'hammer0': [(112, 84, 122, 108, 30), (262, 250, 236, 250, 28)], 'hammer1': [(662, 178, 632, 184, 28)],
    'hammer2': [(1015, 342, 998, 316, 30)], 'hammer3': [(1362, 228, 1334, 238, 30)],
    'hurt': [(268, 656, 248, 682, 34), (236, 594, 230, 626, 34)], 'climb0': [(1368, 534, 1376, 564, 34), (1254, 672, 1250, 694, 26)],
    'climb1': [(1368, 534, 1376, 564, 34), (1254, 672, 1250, 694, 26)],
    'kneel': [(582, 895, 574, 866, 30)], 'sit': [(778, 932, 794, 904, 36)],
    'pull0': [(256, 374, 244, 346, 28), (308, 338, 284, 320, 32)], 'pull1': [(538, 230, 522, 206, 28), (698, 312, 674, 292, 32)],
    'pull2': [(898, 174, 870, 184, 28), (1064, 268, 1038, 252, 32)], 'pull3': [(1222, 108, 1218, 140, 30), (1460, 268, 1434, 250, 34)],
    'crank0': [(300, 653, 262, 653, 38)], 'crank1': [(672, 793, 640, 770, 38)],
    'crank2': [(942, 703, 914, 700, 26), (986, 704, 986, 728, 26)], 'crank3': [(1408, 608, 1408, 636, 26), (1383, 612, 1374, 640, 23)],
    'saw0': [(144, 192, 126, 168, 28), (284, 308, 252, 300, 34)], 'saw1': [(548, 250, 522, 232, 28), (660, 310, 626, 302, 34)],
    'saw2': [(1078, 284, 1048, 264, 28), (1018, 310, 990, 302, 34)],
    'zip0': [(215, 552, 214, 580, 28), (277, 552, 276, 580, 28)], 'zip1': [(550, 552, 550, 580, 28), (620, 552, 620, 580, 28)],
    'plunge0': [(193, 120, 187, 157, 34), (237, 217, 213, 253, 34)], 'plunge1': [(573, 140, 549, 180, 34), (513, 293, 480, 309, 34)],
    'splat': [(800, 387, 843, 371, 36), (1140, 363, 1104, 349, 34)], 'guard': [(1343, 205, 1347, 246, 34)],
    'shake0': [(89, 583, 117, 603, 32)], 'shake1': [(493, 587, 523, 607, 32)], 'duck': [(941, 596, 968, 626, 26), (984, 607, 952, 630, 26)],
    'getup': [(1453, 896, 1440, 858, 38), (1320, 763, 1291, 733, 30)],
    'sore0': [(1030, 682, 996, 702, 38)], 'sore1': [(1408, 684, 1382, 692, 36), (1374, 702, 1352, 706, 22)],
    # Levels 10 to 12: at the drums, pizza, the oven peel, the rake, hands on hips
    'drum0': [(200, 108, 200, 130, 26), (200, 304, 176, 299, 26)], 'drum1': [(608, 112, 607, 134, 26), (572, 313, 548, 307, 26)],
    'drum2': [(1010, 316, 988, 306, 24), (1003, 300, 979, 293, 24)], 'drum3': [(1442, 100, 1438, 122, 26), (1256, 105, 1258, 127, 26)],
    'munch': [(189, 659, 190, 680, 26), (150, 803, 124, 794, 28)], 'peel': [(590, 737, 568, 727, 26), (470, 737, 449, 728, 26)],
    'rake': [(994, 795, 987, 771, 26), (913, 725, 891, 712, 26)], 'proud': [(1340, 737, 1314, 737, 28), (1408, 735, 1419, 712, 24)],
}
# (dark, middle, light, cuff dark, cuff light, ink): leather work gloves, rubber gloves, sore skin
LOOKS = [
    ((156, 100, 20), (246, 184, 44), (255, 226, 112), (138, 22, 30), (226, 48, 44), (44, 22, 10)),
    ((176, 58, 10), (250, 112, 24), (255, 196, 96), (150, 40, 8), (255, 142, 40), (58, 18, 6)),
    ((176, 20, 26), (250, 66, 54), (255, 176, 150), (214, 60, 48), (250, 130, 96), (110, 8, 14)),
]


def skin(a):
    r, g, b = (a[..., i].astype(float) for i in range(3))
    return (a[..., 3] > 0) & (r > 158) & (g > r * 0.42) & (g < r * 0.86) & (b > g * 0.42) & (b < g * 0.92)


def grow(m, n=1):
    for _ in range(n):
        p = np.pad(m, 1); m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def paint(im, name, at):
    """The three looks for one cut pose, each the size of the pose. at: (box x, box y, scale, trimmed x, trimmed y)."""
    a = np.array(im); h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]; f = at[2]
    rx, ry = (x + at[3] + 0.5) / f + at[0], (y + at[4] + 0.5) / f + at[1]
    hand, cuff = np.zeros((h, w), bool), np.zeros((h, w), bool)
    s = skin(a)
    for cx, cy, wx, wy, reach in HANDS[name]:
        L = float(np.hypot(wx - cx, wy - cy)); t = ((rx - cx) * (wx - cx) + (ry - cy) * (wy - cy)) / L
        m = s & (np.hypot(rx - cx, ry - cy) <= max(reach, L + 14)) & (t <= L + 8) & ((t > 0) | (np.hypot(rx - cx, ry - cy) <= reach))
        solid = np.array(im)[..., 3] > 0
        m = m | (grow(m) & ~grow(~grow(m)) & solid)  # the ink between the fingers belongs to the glove
        hand |= m; cuff |= m & (t > L - 8)
    hand = grow(hand) & ((a[..., 3] == 0) | hand | (a[..., :3].max(2) < 120))  # chunkier than the hand in it
    lum = a[..., :3] @ np.array([0.3, 0.59, 0.11])
    k = np.clip((lum - 70) / 165, 0, 1)[..., None]
    edge = grow(hand) & ~hand & ((a[..., 3] == 0) | (lum < 110))
    out = []
    for dark, mid, light, c0, c1, ink in LOOKS:
        d, m, l = (np.array(c, float) for c in (dark, mid, light))
        rgb = np.where(k < 0.5, d + (m - d) * k * 2, m + (l - m) * (k * 2 - 1))
        rgb = np.where(cuff[..., None], np.array(c0, float) + (np.array(c1, float) - np.array(c0, float)) * k, rgb)
        rgb = np.where(edge[..., None], np.array(ink, float), rgb)
        out.append(Image.fromarray(np.dstack([rgb, (hand | edge) * 255]).astype('uint8'), 'RGBA'))
    return out


def pack(frames, path, save, density, width=320):
    """frames: {name: (looks, offset x, offset y from the pivot)}. @returns {name: [x, y, w, h, dx, dy]}, sheet px"""
    rects, x, y, row, tiles = {}, 0, 0, 0, []
    for name, (looks, ox, oy) in frames.items():
        bb = looks[0].getchannel('A').getbbox()
        if not bb: continue
        w, h = bb[2] - bb[0], bb[3] - bb[1]
        if x + w + 1 > width: x, y, row = 0, y + row + 1, 0
        tiles.append(([l.crop(bb) for l in looks], x, y)); rects[name] = [x, y, w, h, ox + bb[0], oy + bb[1]]
        x += w + 1; row = max(row, h)
    out = Image.new('RGBA', (width * len(LOOKS), y + row + 1))
    for looks, tx, ty in tiles:
        for i, l in enumerate(looks): out.paste(l, (tx + i * width, ty))
    save(out, path, 96)
    return rects, width
