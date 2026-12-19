"""Luke's Treehouse - Luke sprite sheet, v2 (64x64 frames).
Reuses the pose data from luke_sprites.py (authored on a 32-unit grid) and
draws every part at 2x with more detail: face, glasses, graying beard,
hair strands, shirt shading, jeans seams, boots.
"""
import json, math, sys
from PIL import Image
import luke_sprites as v1

S = 2
W = H = 64
PAL = dict(v1.PAL)
PAL.update({
    'beard': (204, 162, 78), 'beard_s': (158, 120, 52),
    'gray': (190, 188, 182), 'gray_h': (230, 228, 224),
    'skin_h': (246, 204, 168), 'lip': (176, 112, 86),
    'hair_d': (150, 112, 38),
    'jean_h': (92, 124, 172), 'seam': (176, 140, 80),
    'sole': (40, 26, 16),
    'shirt_f': (30, 30, 36),
})


def canvas():
    return [[None] * W for _ in range(H)]


def px(c, x, y, col):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < W and 0 <= y < H:
        c[y][x] = col


def rect(c, x0, y0, x1, y1, col):
    for y in range(int(round(y0)), int(round(y1)) + 1):
        for x in range(int(round(x0)), int(round(x1)) + 1):
            px(c, x, y, col)


def line(c, p0, p1, col, w=1):
    x0, y0 = int(round(p0[0])), int(round(p0[1]))
    x1, y1 = int(round(p1[0])), int(round(p1[1]))
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx + dy
    lo = -(w // 2)
    while True:
        for oy in range(lo, lo + w):
            for ox in range(lo, lo + w):
                px(c, x0 + ox, y0 + oy, col)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy; x0 += sx
        if e2 <= dx:
            err += dx; y0 += sy


def disc(c, cx, cy, r, col):
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5:
                px(c, x, y, col)


def outline(c):
    out = [row[:] for row in c]
    for y in range(H):
        for x in range(W):
            if c[y][x] is None:
                for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
                    if 0 <= nx < W and 0 <= ny < H and c[ny][nx] not in (None, 'out'):
                        out[y][x] = 'out'; break
    return out


def sc(p):
    return (p[0] * S, p[1] * S)


def perp(p0, p1):
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dy) or 1
    return (-dy / L, dx / L)


# ---------------------------------------------------------------- parts

def draw_leg(c, hip, knee, foot, back=False, facing=1):
    hip, knee, foot = sc(hip), sc(knee), sc(foot)
    j, js = ('jean_s', 'jean_s') if back else ('jean', 'jean_s')
    line(c, hip, knee, j, 6)
    line(c, knee, foot, j, 6)
    if not back:
        # shade the trailing edge, seam down the outside, knee highlight
        for a, b in ((hip, knee), (knee, foot)):
            n = perp(a, b)
            off = (-n[0] * 2 if n[0] > 0 else n[0] * 2, -n[1] * 2)
            line(c, (a[0] - 2, a[1]), (b[0] - 2, b[1]), js, 2)
        line(c, (hip[0] + 1, hip[1] + 2), (knee[0] + 1, knee[1]), 'jean_h', 1)
        px(c, knee[0] + 1, knee[1] - 1, 'jean_h')
    fx, fy = int(round(foot[0])), int(round(foot[1]))
    b = 'boot_s' if back else 'boot'
    if facing:
        rect(c, fx - 3, fy - 1, fx + 4, fy + 2, b)
        rect(c, fx + 5, fy, fx + 5, fy + 2, b)
        rect(c, fx - 3, fy + 3, fx + 5, fy + 3, 'sole')
        if not back:
            rect(c, fx - 1, fy - 1, fx + 2, fy - 1, 'boot_s')
            px(c, fx + 3, fy, 'skin_h' if False else 'boot_s')
    else:
        rect(c, fx - 3, fy - 1, fx + 2, fy + 2, b)
        rect(c, fx - 3, fy + 3, fx + 2, fy + 3, 'sole')


def draw_arm(c, sh, el, hand, back=False, ring=False):
    sh, el, hand = sc(sh), sc(el), sc(hand)
    skin = 'skin_s' if back else 'skin'
    shirt = 'shirt_s' if back else 'shirt'
    if ring:
        line(c, el, hand, 'out', 6)
        disc(c, hand[0], hand[1] - 1, 3, 'out')
    line(c, sh, el, skin, 4)
    line(c, el, hand, skin, 4)
    if not back:
        line(c, (el[0] - 1, el[1] + 1), (hand[0] - 1, hand[1]), 'skin_s', 1)
    sx = sh[0] + (el[0] - sh[0]) * 0.5
    sy = sh[1] + (el[1] - sh[1]) * 0.5
    line(c, sh, (sx, sy), shirt, 6)
    if not back:
        px(c, sx, sy + 2, 'shirt_s')
    disc(c, hand[0], hand[1] - 1, 2, skin)
    if not back:
        px(c, hand[0] + 1, hand[1] - 2, 'skin_h')


def draw_torso(c, by, lean, back=False):
    x0 = (13 + lean) * S - 1
    y0, y1 = (13 + by) * S, (21 + by) * S + 1
    rect(c, x0, y0, x0 + 16, y1, 'shirt')
    rect(c, x0 + 1, y0 - 1, x0 + 15, y0 - 1, 'shirt')  # rounded shoulders
    if back:
        rect(c, x0, y0, x0 + 1, y1, 'shirt_s')
        rect(c, x0 + 15, y0, x0 + 16, y1, 'shirt_s')
        line(c, (x0 + 4, y0 + 2), (x0 + 9, y0 + 2), 'shirt_h', 1)
        line(c, (x0 + 6, y0 + 6), (x0 + 7, y1 - 2), 'shirt_f', 1)
    else:
        rect(c, x0, y0, x0 + 3, y1, 'shirt_s')
        rect(c, x0 + 15, y0 + 2, x0 + 16, y1 - 2, 'shirt_h')
        # folds
        line(c, (x0 + 6, y0 + 9), (x0 + 9, y0 + 12), 'shirt_f', 1)
        line(c, (x0 + 5, y1 - 3), (x0 + 9, y1 - 2), 'shirt_f', 1)
    # waistband / belt
    rect(c, x0, y1, x0 + 16, y1 + 1, 'jean_s')
    rect(c, x0 + 1, y1, x0 + 15, y1, 'boot_s')
    px(c, x0 + 12, y1, 'metal')


def draw_head(c, hx, hy, sway=0, back=False):
    X, Y = hx * S, hy * S
    sw = sway * S
    if back:
        rect(c, X + 2, Y + 1, X + 15, Y + 21, 'hair')
        rect(c, X + 4, Y, X + 13, Y, 'hair')
        rect(c, X + 3 + sw, Y + 22, X + 14 + sw, Y + 23, 'hair_s')
        for sx in (X + 4, X + 8, X + 12):
            line(c, (sx, Y + 4), (sx + sw // 2, Y + 21), 'hair_s', 1)
        for sx in (X + 6, X + 10):
            line(c, (sx, Y + 2), (sx, Y + 12), 'hair_h', 1)
        rect(c, X + 2, Y + 4, X + 2, Y + 21, 'hair_d')
        rect(c, X + 15, Y + 4, X + 15, Y + 21, 'hair_d')
        return
    # hair falling behind, past the shoulders
    rect(c, X, Y + 4, X + 7, Y + 19, 'hair')
    rect(c, X + sw, Y + 20, X + 7 + sw, Y + 24, 'hair_s')
    line(c, (X + 1, Y + 6), (X + 1 + sw, Y + 23), 'hair_d', 1)
    line(c, (X + 4, Y + 6), (X + 4 + sw, Y + 24), 'hair_s', 1)
    line(c, (X + 6, Y + 5), (X + 6, Y + 17), 'hair_h', 1)
    # face
    rect(c, X + 7, Y + 5, X + 18, Y + 20, 'skin')
    rect(c, X + 15, Y + 6, X + 17, Y + 7, 'skin_h')
    # crown
    rect(c, X + 2, Y + 1, X + 16, Y + 5, 'hair')
    rect(c, X + 5, Y, X + 13, Y, 'hair')
    rect(c, X + 1, Y + 3, X + 3, Y + 6, 'hair')
    line(c, (X + 7, Y + 1), (X + 12, Y + 1), 'hair_h', 1)
    line(c, (X + 4, Y + 2), (X + 7, Y + 2), 'hair_h', 1)
    line(c, (X + 4, Y + 4), (X + 11, Y + 4), 'hair_s', 1)
    # fringe sweeping forward
    rect(c, X + 9, Y + 5, X + 18, Y + 6, 'hair')
    px(c, X + 19, Y + 6, 'hair'); px(c, X + 17, Y + 7, 'hair')
    line(c, (X + 10, Y + 6), (X + 15, Y + 6), 'hair_s', 1)
    # strand in front of the ear
    rect(c, X + 7, Y + 5, X + 9, Y + 17, 'hair')
    line(c, (X + 8, Y + 7), (X + 8, Y + 17), 'hair_s', 1)
    # ear
    rect(c, X + 10, Y + 10, X + 11, Y + 13, 'skin_s')
    # brow
    line(c, (X + 14, Y + 8), (X + 18, Y + 8), 'hair_d', 1)
    # glasses: frame, lens, pupil, glint, temple arm
    rect(c, X + 14, Y + 9, X + 19, Y + 12, 'glass')
    rect(c, X + 15, Y + 10, X + 18, Y + 11, 'lens')
    px(c, X + 17, Y + 10, 'glass'); px(c, X + 17, Y + 11, 'glass')
    px(c, X + 15, Y + 10, 'white')
    line(c, (X + 10, Y + 10), (X + 13, Y + 10), 'glass', 1)
    # nose
    rect(c, X + 19, Y + 11, X + 20, Y + 14, 'skin')
    px(c, X + 20, Y + 11, None)
    px(c, X + 19, Y + 14, 'skin_s')
    # full beard + mustache, blond going gray
    rect(c, X + 10, Y + 14, X + 19, Y + 21, 'beard')
    rect(c, X + 10, Y + 12, X + 12, Y + 14, 'beard')
    rect(c, X + 11, Y + 22, X + 18, Y + 23, 'beard')
    rect(c, X + 13, Y + 24, X + 17, Y + 24, 'beard')
    rect(c, X + 14, Y + 25, X + 16, Y + 25, 'beard')
    rect(c, X + 15, Y + 14, X + 20, Y + 15, 'beard')
    rect(c, X + 18, Y + 17, X + 19, Y + 17, 'lip')
    line(c, (X + 10, Y + 19), (X + 14, Y + 24), 'beard_s', 1)
    line(c, (X + 12, Y + 16), (X + 12, Y + 19), 'beard_s', 1)
    for g in ((X + 15, Y + 19), (X + 17, Y + 20), (X + 14, Y + 21), (X + 16, Y + 22),
              (X + 15, Y + 24), (X + 18, Y + 21), (X + 13, Y + 18), (X + 16, Y + 25),
              (X + 17, Y + 23), (X + 14, Y + 23), (X + 18, Y + 19)):
        px(c, *g, 'gray')
    for g in ((X + 16, Y + 21), (X + 15, Y + 23), (X + 19, Y + 15), (X + 16, Y + 19)):
        px(c, *g, 'gray_h')


def draw_beam(c, x0, x1, y):
    x0, x1, y = x0 * S, x1 * S + 1, y * S
    rect(c, x0, y, x1, y + 5, 'wood')
    rect(c, x0, y, x1, y, 'wood_h')
    rect(c, x0, y + 5, x1, y + 5, 'wood_s')
    for gx in range(x0 + 4, x1 - 3, 9):
        line(c, (gx, y + 2), (gx + 5, y + 2), 'wood_s', 1)
    for gx in range(x0 + 8, x1 - 3, 13):
        line(c, (gx, y + 4), (gx + 3, y + 4), 'wood_s', 1)
    rect(c, x0, y, x0 + 1, y + 5, 'wood_s')
    rect(c, x1 - 1, y, x1, y + 5, 'wood_s')


def draw_hammer(c, hand, ang):
    hand = sc(hand)
    a = math.radians(ang)
    dx, dy = math.cos(a), math.sin(a)
    end = (hand[0] + dx * 12, hand[1] + dy * 12)
    line(c, hand, end, 'wood', 2)
    pxv, pyv = -dy, dx
    h0 = (end[0] + pxv * 4, end[1] + pyv * 4)
    h1 = (end[0] - pxv * 3, end[1] - pyv * 3)
    line(c, h0, h1, 'metal', 4)
    line(c, h0, h1, 'metal_s', 1)
    px(c, h0[0], h0[1], 'metal_s')


def render(p):
    c = canvas()
    by, lean = p['by'], p['lean']

    def B(pt, hip=False):
        return (pt[0] + (0 if hip else lean), pt[1] + by)

    bl, fl = p['bleg'], p['fleg']
    ba, fa = p['barm'], p['farm']
    facing = 0 if p['back'] else 1
    if not p['back']:
        draw_arm(c, B(ba[0]), B(ba[1]), B(ba[2]), back=True)
    draw_leg(c, B(bl[0], True), bl[1], bl[2], back=True, facing=facing)
    draw_torso(c, by, lean, back=p['back'])
    draw_leg(c, B(fl[0], True), fl[1], fl[2], back=p['back'], facing=facing)
    if p['beam']:
        x0, x1, y = p['beam']
        draw_beam(c, x0, x1, y + by)
    draw_head(c, 12 + lean, 3 + by, p['sway'], back=p['back'])
    if p['back']:
        draw_arm(c, B(ba[0]), B(ba[1]), B(ba[2]), back=False)
    draw_arm(c, B(fa[0]), B(fa[1]), B(fa[2]), back=False, ring=not p['back'])
    if p['hammer']:
        hand, ang = p['hammer']
        draw_hammer(c, B(hand), ang)
    c = outline(c)
    for (x, y, col) in p['fx']:
        rect(c, x * S, y * S, x * S + 1, y * S + 1, col)
    if p['flash']:
        c = [[('white' if v else None) for v in row] for row in c]
    return c


def build(out_dir, scale_preview=4):
    St = v1.states()
    cols = max(len(f) for _, f, _, _ in St)
    sheet = Image.new('RGBA', (cols * W, len(St) * H), (0, 0, 0, 0))
    atlas = {'meta': {'image': 'luke.png', 'version': 2, 'frameSize': [W, H], 'pivot': [32, 63],
                      'facing': 'right', 'note': 'Flip horizontally for left. Pivot is between the feet.'},
             'animations': {}}
    grids = []
    for r, (name, frames, durs, loop) in enumerate(St):
        anim = {'loop': loop, 'frames': []}
        row = []
        for i, p in enumerate(frames):
            c = render(p)
            row.append(c)
            for y in range(H):
                for x in range(W):
                    v = c[y][x]
                    if v:
                        sheet.putpixel((i * W + x, r * H + y), PAL[v] + (255,))
            anim['frames'].append({'x': i * W, 'y': r * H, 'w': W, 'h': H, 'ms': durs[i]})
        atlas['animations'][name] = anim
        grids.append((name, row))
    sheet.save(f'{out_dir}/luke.png')
    sheet.resize((sheet.width * scale_preview, sheet.height * scale_preview), Image.NEAREST) \
         .save(f'{out_dir}/luke_x{scale_preview}.png')
    with open(f'{out_dir}/luke.json', 'w') as f:
        json.dump(atlas, f, indent=2)
    return grids


if __name__ == '__main__':
    g = build(sys.argv[1] if len(sys.argv) > 1 else '.')
    print([(n, len(r)) for n, r in g])
