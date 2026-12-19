"""Luke's Treehouse - Luke sprite sheet generator.
Pixel-puppet renderer: each frame is a pose (joint positions) drawn with
simple primitives, then outlined. Output: 32x32 frames, one row per state.
"""
import json, math, sys
from PIL import Image

W = H = 32
PAL = {
    'out': (26, 20, 32),
    'skin': (232, 179, 138), 'skin_s': (196, 136, 100),
    'hair': (234, 200, 98), 'hair_s': (186, 146, 54), 'hair_h': (250, 230, 156),
    'beard': (198, 156, 74), 'gray': (196, 194, 188), 'gray_h': (226, 224, 220),
    'glass': (30, 30, 40), 'lens': (176, 210, 228),
    'shirt': (40, 40, 48), 'shirt_s': (24, 24, 30), 'shirt_h': (66, 66, 80),
    'jean': (64, 94, 142), 'jean_s': (44, 66, 106),
    'boot': (96, 62, 36), 'boot_s': (62, 40, 22),
    'wood': (182, 128, 72), 'wood_s': (126, 84, 44), 'wood_h': (214, 164, 104),
    'metal': (146, 146, 160), 'metal_s': (98, 98, 112),
    'star': (255, 226, 90), 'white': (255, 255, 255),
}


def canvas():
    return [[None] * W for _ in range(H)]


def px(c, x, y, col):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < W and 0 <= y < H:
        c[y][x] = col


def rect(c, x0, y0, x1, y1, col):
    for y in range(int(y0), int(y1) + 1):
        for x in range(int(x0), int(x1) + 1):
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


def outline(c):
    out = [row[:] for row in c]
    for y in range(H):
        for x in range(W):
            if c[y][x] is None:
                for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
                    if 0 <= nx < W and 0 <= ny < H and c[ny][nx] is not None:
                        out[y][x] = 'out'; break
    return out


# ---------------------------------------------------------------- body parts

def draw_leg(c, hip, knee, foot, back=False, facing=1):
    j = 'jean_s' if back else 'jean'
    line(c, hip, knee, j, 3)
    line(c, knee, foot, j, 3)
    fx, fy = int(round(foot[0])), int(round(foot[1]))
    b, bs = ('boot_s', 'boot_s') if back else ('boot', 'boot_s')
    if facing:
        rect(c, fx - 1, fy, fx + 2, fy + 1, b)
        rect(c, fx - 1, fy + 1, fx + 2, fy + 1, bs)
    else:  # seen from behind (climbing): boot straight
        rect(c, fx - 1, fy, fx + 1, fy + 1, b)


def draw_arm(c, sh, el, hand, back=False, ring=False):
    if ring:  # dark ring so the arm reads in front of the torso
        line(c, sh, el, 'out', 4) if False else None
        line(c, el, hand, 'out', 4)
        rect(c, hand[0] - 2, hand[1] - 2, hand[0] + 1, hand[1] + 1, 'out')
    skin = 'skin_s' if back else 'skin'
    shirt = 'shirt_s' if back else 'shirt'
    line(c, sh, el, skin, 2)
    line(c, el, hand, skin, 2)
    # short sleeve covers first ~45% of upper arm
    sx = sh[0] + (el[0] - sh[0]) * 0.45
    sy = sh[1] + (el[1] - sh[1]) * 0.45
    line(c, sh, (sx, sy), shirt, 3)
    rect(c, hand[0] - 1, hand[1] - 1, hand[0], hand[1], skin)


def draw_torso(c, by, lean, back=False):
    x0 = 13 + lean
    rect(c, x0, 13 + by, x0 + 6, 21 + by, 'shirt')
    if back:
        rect(c, x0, 13 + by, x0, 21 + by, 'shirt_s')
        rect(c, x0 + 6, 13 + by, x0 + 6, 21 + by, 'shirt_s')
        rect(c, x0 + 2, 14 + by, x0 + 4, 14 + by, 'shirt_h')
    else:
        rect(c, x0, 13 + by, x0 + 1, 21 + by, 'shirt_s')
        rect(c, x0 + 6, 14 + by, x0 + 6, 20 + by, 'shirt_h')
    # waistband of jeans
    rect(c, x0, 21 + by, x0 + 6, 21 + by, 'jean')


def draw_head(c, hx, hy, sway=0, back=False):
    if back:
        rect(c, hx + 1, hy, hx + 7, hy + 10, 'hair')
        rect(c, hx + 1 + sway, hy + 11, hx + 7 + sway, hy + 11, 'hair_s')
        rect(c, hx + 1, hy + 2, hx + 1, hy + 10, 'hair_s')
        rect(c, hx + 7, hy + 2, hx + 7, hy + 10, 'hair_s')
        rect(c, hx + 3, hy + 1, hx + 5, hy + 1, 'hair_h')
        px(c, hx + 4, hy + 4, 'hair_h')
        px(c, hx + 1, hy, None); px(c, hx + 7, hy, None)
        return
    # long hair falling behind, to the shoulders
    rect(c, hx, hy + 2, hx + 2, hy + 9, 'hair')
    rect(c, hx + sway, hy + 10, hx + 2 + sway, hy + 11, 'hair_s')
    rect(c, hx, hy + 4, hx, hy + 10, 'hair_s')
    # face
    rect(c, hx + 3, hy + 2, hx + 7, hy + 9, 'skin')
    # crown + fringe
    rect(c, hx + 1, hy + 1, hx + 7, hy + 2, 'hair')
    rect(c, hx + 2, hy, hx + 6, hy, 'hair')
    rect(c, hx + 3, hy + 1, hx + 5, hy + 1, 'hair_h')
    px(c, hx + 7, hy + 3, 'hair')
    # strand in front of the ear
    rect(c, hx + 3, hy + 3, hx + 3, hy + 6, 'hair')
    px(c, hx + 4, hy + 5, 'skin_s')  # ear
    # glasses + eye
    px(c, hx + 5, hy + 4, 'glass'); px(c, hx + 6, hy + 4, 'lens'); px(c, hx + 7, hy + 4, 'glass')
    px(c, hx + 4, hy + 4, 'glass')
    px(c, hx + 6, hy + 3, 'hair_s')  # brow
    # nose
    px(c, hx + 8, hy + 5, 'skin'); px(c, hx + 8, hy + 6, 'skin_s')
    # beard, blond going gray at the chin
    rect(c, hx + 4, hy + 7, hx + 8, hy + 9, 'beard')
    rect(c, hx + 4, hy + 6, hx + 4, hy + 6, 'beard')
    rect(c, hx + 5, hy + 10, hx + 7, hy + 10, 'beard')
    px(c, hx + 7, hy + 7, 'skin_s')  # mouth
    for g in ((hx + 6, hy + 10), (hx + 7, hy + 9), (hx + 5, hy + 9)):
        px(c, *g, 'gray')
    px(c, hx + 6, hy + 9, 'gray_h')


def draw_beam(c, x0, x1, y):
    rect(c, x0, y, x1, y + 1, 'wood')
    rect(c, x0, y, x1, y, 'wood_h')
    rect(c, x0, y + 2, x1, y + 2, 'wood_s')
    rect(c, x0, y, x0, y + 2, 'wood_s')
    rect(c, x1, y, x1, y + 2, 'wood_s')


def draw_hammer(c, hand, ang):
    a = math.radians(ang)
    dx, dy = math.cos(a), math.sin(a)
    end = (hand[0] + dx * 6, hand[1] + dy * 6)
    line(c, hand, end, 'wood', 1)
    # head perpendicular to handle
    pxv, pyv = -dy, dx
    h0 = (end[0] + pxv * 2, end[1] + pyv * 2)
    h1 = (end[0] - pxv * 2, end[1] - pyv * 2)
    line(c, h0, h1, 'metal', 2)
    px(c, h1[0], h1[1], 'metal_s')


# ---------------------------------------------------------------- pose model

def base_pose():
    return dict(
        by=0, lean=0, sway=0, back=False,
        bleg=[(15, 21), (15, 26), (15, 30)],
        fleg=[(17, 21), (17, 26), (17, 30)],
        barm=[(14, 14), (14, 18), (14, 21)],
        farm=[(18, 14), (19, 18), (19, 21)],
        beam=None, hammer=None, fx=[], flash=False,
    )


def render(p):
    c = canvas()
    by, lean = p['by'], p['lean']

    def B(pt, hip=False):  # apply body bob (+lean on upper body) to a point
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
        px(c, x, y, col)
    if p['flash']:
        c = [[('white' if v else None) for v in row] for row in c]
    return c


def P(**kw):
    p = base_pose(); p.update(kw); return p


# ---------------------------------------------------------------- states

def leg_from(hip, dx, lift):
    foot = (hip[0] + dx, 30 - lift)
    kx = round((hip[0] + foot[0]) / 2) + (1 if lift else 0)
    ky = 26 - (lift + 1) // 2 if lift else 26
    return [hip, (kx, ky), foot]


STRIDE = [(4, 0), (2, 0), (-1, 0), (-4, 1), (-1, 3), (3, 2)]


def run_frames(scale=1.0, carry=False):
    frames = []
    bob = [0, -1, 0, 0, -1, 0]
    for i in range(6):
        fdx, fl = STRIDE[i]
        bdx, bl = STRIDE[(i + 3) % 6]
        fdx, bdx = round(fdx * scale), round(bdx * scale)
        by = bob[i] + (1 if carry else 0)
        p = P(by=by, lean=1 if not carry else 0,
              fleg=leg_from((17, 21 + by), fdx, fl),
              bleg=leg_from((15, 21 + by), bdx, bl),
              sway=-1 if bob[i] else 0)
        if carry:
            p['beam'] = (3, 28, 11)
            p['farm'] = [(18, 14), (21, 15), (22, 12)]
            p['barm'] = [(14, 14), (11, 15), (10, 12)]
        else:
            a = -fdx  # arms swing opposite to the front leg
            p['farm'] = [(18, 14), (18 + a // 2, 17), (18 + a, 19 - abs(a) // 3)]
            p['barm'] = [(14, 14), (14 - a // 2, 17), (14 - a, 19 - abs(a) // 3)]
        frames.append(p)
    return frames


def states():
    S = []
    # idle - breathing
    S.append(('idle', [P(), P(), P(by=1, sway=0), P(by=1, sway=-1)],
              [220, 220, 220, 220], True))
    # run
    S.append(('run', run_frames(), [90] * 6, True))
    # jump (rise, apex)
    S.append(('jump', [
        P(by=-1, fleg=[(17, 20), (20, 23), (19, 27)], bleg=[(15, 20), (15, 24), (13, 28)],
          farm=[(18, 14), (20, 11), (21, 8)], barm=[(14, 14), (12, 11), (11, 8)], sway=1),
        P(by=-1, fleg=[(17, 20), (20, 24), (18, 28)], bleg=[(15, 20), (14, 25), (13, 29)],
          farm=[(18, 14), (21, 13), (23, 11)], barm=[(14, 14), (11, 13), (9, 11)], sway=1),
    ], [100, 140], False))
    # fall
    S.append(('fall', [
        P(fleg=[(17, 21), (18, 26), (18, 30)], bleg=[(15, 21), (14, 26), (13, 29)],
          farm=[(18, 14), (21, 11), (23, 9)], barm=[(14, 14), (11, 11), (10, 8)], sway=1),
        P(fleg=[(17, 21), (19, 26), (19, 30)], bleg=[(15, 21), (14, 26), (14, 30)],
          farm=[(18, 14), (21, 12), (22, 8)], barm=[(14, 14), (11, 12), (9, 9)], sway=2),
    ], [120, 120], True))
    # land - squash and recover
    S.append(('land', [
        P(by=3, lean=1, fleg=[(17, 24), (21, 26), (19, 30)], bleg=[(15, 24), (12, 26), (13, 30)],
          farm=[(18, 14), (21, 17), (23, 19)], barm=[(14, 14), (11, 17), (10, 19)], sway=-1),
        P(by=1, fleg=[(17, 22), (19, 26), (18, 30)], bleg=[(15, 22), (14, 26), (14, 30)]),
    ], [80, 100], False))
    # climb - seen from behind
    def climb(left_up):
        l, r = ((10, 4), (22, 9)) if left_up else ((10, 9), (22, 4))
        lk, rk = ((14, 25), (18, 23)) if left_up else ((14, 23), (18, 25))
        lf, rf = ((14, 30), (18, 27)) if left_up else ((14, 27), (18, 30))
        return P(back=True,
                 barm=[(14, 14), (11, (l[1] + 14) // 2 + 1), l],
                 farm=[(18, 14), (21, (r[1] + 14) // 2 + 1), r],
                 bleg=[(15, 21), lk, lf], fleg=[(17, 21), rk, rf])
    mid = P(back=True, barm=[(14, 14), (11, 10), (10, 7)], farm=[(18, 14), (21, 10), (22, 7)])
    S.append(('climb', [climb(True), mid, climb(False), mid], [140] * 4, True))
    # carry idle
    ci = dict(beam=(3, 28, 11), farm=[(18, 14), (21, 15), (22, 12)],
              barm=[(14, 14), (11, 15), (10, 12)])
    S.append(('carry_idle', [P(by=1, **ci), P(by=2, sway=-1, **ci)], [300, 300], True))
    # carry run - shorter stride, heavier bob
    S.append(('carry_run', run_frames(scale=0.7, carry=True), [110] * 6, True))
    # interact - pick up / place
    S.append(('interact', [
        P(by=2, lean=1, fleg=[(17, 23), (20, 26), (18, 30)], bleg=[(15, 23), (13, 26), (14, 30)],
          farm=[(18, 14), (20, 18), (21, 22)]),
        P(by=4, lean=2, fleg=[(17, 25), (21, 27), (19, 30)], bleg=[(15, 25), (12, 27), (14, 30)],
          farm=[(18, 14), (21, 19), (23, 24)], barm=[(14, 14), (14, 18), (16, 21)], sway=-1),
        P(by=1, fleg=[(17, 22), (18, 26), (18, 30)], bleg=[(15, 22), (14, 26), (14, 30)],
          farm=[(18, 14), (21, 16), (22, 14)]),
    ], [90, 140, 90], False))
    # hammer swing
    S.append(('hammer', [
        P(lean=-1, farm=[(18, 14), (16, 10), (15, 7)], hammer=((15, 7), 200),
          fleg=[(17, 21), (19, 26), (19, 30)], bleg=[(15, 21), (13, 26), (13, 30)]),
        P(farm=[(18, 14), (18, 9), (19, 5)], hammer=((19, 5), 250),
          fleg=[(17, 21), (19, 26), (19, 30)], bleg=[(15, 21), (13, 26), (13, 30)]),
        P(lean=1, by=1, farm=[(18, 14), (22, 14), (24, 15)], hammer=((24, 15), 20),
          fleg=[(17, 22), (20, 26), (20, 30)], bleg=[(15, 22), (13, 26), (13, 30)]),
        P(lean=1, by=1, farm=[(18, 14), (20, 17), (21, 20)], hammer=((21, 20), 70),
          fleg=[(17, 22), (20, 26), (20, 30)], bleg=[(15, 22), (13, 26), (13, 30)]),
    ], [90, 60, 60, 140], False))
    # hurt - knocked back, then white flash frame
    hurt = dict(lean=-2, by=1, sway=2,
                farm=[(18, 14), (19, 11), (21, 8)], barm=[(14, 14), (12, 12), (10, 10)],
                fleg=[(17, 22), (19, 26), (20, 30)], bleg=[(15, 22), (13, 26), (12, 30)])
    S.append(('hurt', [P(**hurt), P(flash=True, **hurt)], [100, 60], False))
    # balance - wobbling on bridge / wind
    def bal(lean, tilt):
        return P(lean=lean, sway=-lean,
                 farm=[(18, 14), (22, 14 + tilt), (25, 13 + tilt * 2)],
                 barm=[(14, 14), (10, 14 - tilt), (7, 13 - tilt * 2)],
                 fleg=[(17, 21), (19, 26), (20, 30)], bleg=[(15, 21), (13, 26), (12, 30)])
    S.append(('balance', [bal(-1, -1), bal(0, 0), bal(1, 1), bal(0, 0)], [160] * 4, True))
    # ko - stagger, sit, dizzy
    stars = []
    for (sx, sy) in ((9, 3), (16, 1), (23, 4)):
        stars += [(sx, sy, 'star'), (sx - 1, sy, 'star'), (sx + 1, sy, 'star'),
                  (sx, sy - 1, 'star'), (sx, sy + 1, 'star')]
    sit = dict(by=5, lean=-1,
               fleg=[(17, 26), (21, 27), (25, 30)], bleg=[(15, 26), (19, 28), (23, 30)],
               farm=[(18, 14), (19, 18), (21, 21)], barm=[(14, 14), (12, 18), (11, 21)])
    S.append(('ko', [
        P(lean=-2, sway=2, farm=[(18, 14), (17, 18), (16, 21)], barm=[(14, 14), (12, 18), (11, 21)],
          fleg=[(17, 21), (18, 26), (19, 30)], bleg=[(15, 21), (12, 26), (11, 30)]),
        P(**sit),
        P(fx=stars, **sit),
    ], [160, 200, 400], False))
    return S


def build(out_dir, scale_preview=8):
    S = states()
    cols = max(len(f) for _, f, _, _ in S)
    sheet = Image.new('RGBA', (cols * W, len(S) * H), (0, 0, 0, 0))
    atlas = {'meta': {'image': 'luke.png', 'frameSize': [W, H], 'pivot': [16, 31],
                      'facing': 'right', 'note': 'Flip horizontally for left. Pivot is the feet.'},
             'animations': {}}
    for r, (name, frames, durs, loop) in enumerate(S):
        anim = {'loop': loop, 'frames': []}
        for i, p in enumerate(frames):
            c = render(p)
            for y in range(H):
                for x in range(W):
                    v = c[y][x]
                    if v:
                        sheet.putpixel((i * W + x, r * H + y), PAL[v] + (255,))
            anim['frames'].append({'x': i * W, 'y': r * H, 'w': W, 'h': H, 'ms': durs[i]})
        atlas['animations'][name] = anim
    sheet.save(f'{out_dir}/luke.png')
    sheet.resize((sheet.width * scale_preview, sheet.height * scale_preview), Image.NEAREST) \
         .save(f'{out_dir}/luke_x{scale_preview}.png')
    with open(f'{out_dir}/luke.json', 'w') as f:
        json.dump(atlas, f, indent=2)
    return [(n, len(f)) for n, f, _, _ in S]


if __name__ == '__main__':
    print(build(sys.argv[1] if len(sys.argv) > 1 else '.'))
