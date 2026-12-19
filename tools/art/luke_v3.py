"""Luke's Treehouse - Luke sprite sheet v3 (64x64 frames, higher fidelity).

Same 13 states / 44 frames / atlas layout as v2, so the game code is unchanged.
What is new:
  * a less chunky body (about 4.3 heads tall instead of 3), limbs solved with
    two-bone IK so arms and legs keep their length in every pose;
  * a hand-pixelled 3/4 head: both lenses of the glasses, nose, ear, a full
    blond beard going gray at the chin, long hair tucked behind the ear;
  * 4-5 tone hue-shifted ramps per material (shadows cool, lights warm);
  * cylindrical shading on limbs, a lit rim on the torso, inner lines where a
    part overlaps another, and a coloured outline (sel-out) instead of black;
  * clothing detail: tee hem, sleeve cuffs, belt and buckle, jeans seams,
    knee highlight, rolled cuffs, work boots with sole and toe cap.
Pose data comes from luke_sprites.py (authored on a 32-unit grid) and is
remapped onto the new skeleton.
Run: python3 luke_v3.py OUT_DIR  ->  luke.png, luke.json, luke_x6.png, portrait
"""
import json, math, sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import luke_sprites as v1

W = H = 64

# ---------------------------------------------------------------- palette
# ramps: index 0 = darkest ... last = lightest.  'o' = outline colour (sel-out)
RAMP = {
    'skin':  ['#8a4c44', '#b86f5c', '#dc9a7a', '#f2bf98', '#fbdcbc'],
    'hair':  ['#7a5424', '#a87a34', '#d4a84c', '#ecc96e', '#fae7a6'],
    'beard': ['#76552c', '#a07a40', '#c49c5a', '#dcbc78', '#ecd69c'],
    'gray':  ['#6e6a66', '#9a968e', '#c2beb4', '#e0ddd4', '#f6f4ee'],
    'shirt': ['#121218', '#1c1c26', '#272734', '#363648', '#4c4c66'],
    'jean':  ['#1c2a48', '#2a3e66', '#3a5688', '#5274a8', '#7898c6'],
    'boot':  ['#24160e', '#3e2818', '#5c3c22', '#7c5634', '#9c744a'],
    'belt':  ['#1e140e', '#34241a', '#4c3626', '#6a4c34', '#8a6a4a'],
    'metal': ['#3a3a48', '#5c5e70', '#8a8ea0', '#b8bccc', '#eef0f8'],
    'brass': ['#5a4418', '#8a6c28', '#bc9a40', '#e0c46a', '#fff0a8'],
    'wood':  ['#4e2e16', '#7a4c26', '#a46c3a', '#c8904e', '#e4b470'],
    'endg':  ['#6a4422', '#9a6c3a', '#c49a5e', '#dcb87c', '#f0d49c'],
    'glass': ['#2a1e26', '#3a2c34', '#4e4048', '#5a5666', '#7a7686'],
    'lens':  ['#5a7c94', '#7ea2ba', '#a6c8dc', '#cfe6f2', '#ffffff'],
    'mouth': ['#4a1e1e', '#6e2e2a', '#8e4438', '#a85c4a', '#c07a62'],
    'star':  ['#b07a10', '#e0a820', '#ffd23a', '#ffe680', '#fff6c8'],
    'white': ['#ffffff'] * 5,
    'thread': ['#8a6a3a', '#a8844a', '#c8a060', '#dcb878', '#ecd09a'],
}
OUT = {  # outline colour per material (darker, slightly hue shifted)
    'skin': '#4a2228', 'hair': '#3e2614', 'beard': '#3e2a16', 'gray': '#3a3438',
    'shirt': '#08080c', 'jean': '#0e1428', 'boot': '#140a06', 'belt': '#100a06',
    'metal': '#1a1a24', 'brass': '#2e220a', 'wood': '#2a160a', 'endg': '#2a160a',
    'glass': '#0a0a10', 'lens': '#16141e', 'mouth': '#2a0e0e', 'star': '#5a3a06',
    'white': '#ffffff', 'thread': '#2a160a',
}


def hx(c):
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


class Canvas:
    def __init__(s):
        s.mat = [[None] * W for _ in range(H)]
        s.tone = [[0] * W for _ in range(H)]
        s.part = [[-1] * W for _ in range(H)]
        s.lock = [[False] * W for _ in range(H)]  # detail pixels: no auto inner lines

    def put(s, x, y, mat, tone, part, lock=False):
        x, y = int(math.floor(x)), int(math.floor(y))
        if 0 <= x < W and 0 <= y < H:
            s.mat[y][x] = mat; s.tone[y][x] = max(0, min(4, tone)); s.part[y][x] = part
            s.lock[y][x] = lock

    def get(s, x, y):
        if 0 <= x < W and 0 <= y < H:
            return s.mat[y][x]
        return None


class Layer:
    """A part is painted into its own layer, then composited, so the edge where
    it overlaps something else can get an inner line."""
    def __init__(s, pid):
        s.pid = pid; s.px = {}

    def put(s, x, y, mat, tone, lock=False):
        x, y = int(math.floor(x)), int(math.floor(y))
        if 0 <= x < W and 0 <= y < H:
            s.px[(x, y)] = (mat, max(0, min(4, tone)), lock)

    def erase(s, x, y):
        s.px.pop((int(x), int(y)), None)


def composite(cv, L, inner=True, line_tone=0, sides='all'):
    """Paint layer L over the canvas. Pixels of L that border an existing pixel
    of another part become a darker 'inner line' tone."""
    for (x, y), (m, t, lock) in L.px.items():
        tone = t
        if inner and not lock:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if (nx, ny) in L.px:
                    continue
                if 0 <= nx < W and 0 <= ny < H and cv.mat[ny][nx] is not None and cv.part[ny][nx] != L.pid:
                    tone = min(tone, line_tone if m != 'skin' else 1)
                    break
        cv.put(x, y, m, tone, L.pid, lock)


# ---------------------------------------------------------------- geometry helpers
LIGHT = (-0.55, -0.83)  # light from upper left (screen space; sprite faces right)


def seg_dist(px_, py_, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    L2 = vx * vx + vy * vy or 1e-9
    u = max(0.0, min(1.0, ((px_ - ax) * vx + (py_ - ay) * vy) / L2))
    cx, cy = ax + u * vx, ay + u * vy
    return math.hypot(px_ - cx, py_ - cy), u, (px_ - cx, py_ - cy)


def capsule(L, a, b, r0, r1, mat, base=2, spec=True, tone_bias=0):
    """Tapered capsule with cylindrical shading toward LIGHT."""
    xs = [a[0], b[0]]; ys = [a[1], b[1]]; R = max(r0, r1) + 1
    for y in range(int(min(ys) - R), int(max(ys) + R) + 1):
        for x in range(int(min(xs) - R), int(max(xs) + R) + 1):
            cx, cy = x + 0.5, y + 0.5
            d, u, (ox, oy) = seg_dist(cx, cy, *a, *b)
            r = r0 + (r1 - r0) * u
            if d <= r:
                n = (ox / r, oy / r) if r > 0 else (0, 0)
                lit = -(n[0] * LIGHT[0] + n[1] * LIGHT[1])  # >0 faces light
                t = base + tone_bias
                if lit > 0.45 and spec:
                    t += 1
                elif lit < -0.35:
                    t -= 1
                if d > r - 0.75 and lit < -0.1:
                    t -= 1
                L.put(x, y, mat, t)


def poly_fill(L, pts, mat, shade_fn):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    for y in range(int(min(ys)), int(max(ys)) + 1):
        cy = y + 0.5
        nodes = []
        n = len(pts)
        for i in range(n):
            (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]
            if (y0 <= cy < y1) or (y1 <= cy < y0):
                nodes.append(x0 + (cy - y0) / (y1 - y0) * (x1 - x0))
        nodes.sort()
        for k in range(0, len(nodes) - 1, 2):
            for x in range(int(math.ceil(nodes[k] - 0.5)), int(math.floor(nodes[k + 1] - 0.5)) + 1):
                L.put(x, y, mat, shade_fn(x, y))


def line_px(L, p0, p1, mat, tone, lock=True):
    x0, y0 = int(round(p0[0])), int(round(p0[1])); x1, y1 = int(round(p1[0])), int(round(p1[1]))
    dx, dy = abs(x1 - x0), -abs(y1 - y0); sx = 1 if x0 < x1 else -1; sy = 1 if y0 < y1 else -1
    err = dx + dy
    while True:
        L.put(x0, y0, mat, tone, lock)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy; x0 += sx
        if e2 <= dx:
            err += dx; y0 += sy


def ik2(root, target, l1, l2, hint):
    """Two-bone IK; of the two solutions take the joint nearest the hint."""
    a = ik(root, target, l1, l2, 1); b = ik(root, target, l1, l2, -1)
    da = math.hypot(a[0][0] - hint[0], a[0][1] - hint[1]); db = math.hypot(b[0][0] - hint[0], b[0][1] - hint[1])
    return a if da <= db else b


def ik(root, target, l1, l2, bend_sign):
    """Two-bone IK. bend_sign picks which side the joint bends to."""
    dx, dy = target[0] - root[0], target[1] - root[1]
    d = math.hypot(dx, dy)
    d = max(1e-3, min(d, l1 + l2 - 1e-3))
    ang = math.atan2(dy, dx)
    cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
    A = math.acos(max(-1, min(1, cosA)))
    j = (root[0] + l1 * math.cos(ang + bend_sign * A), root[1] + l1 * math.sin(ang + bend_sign * A))
    end = (root[0] + (l1 + l2) * 0 + d * math.cos(ang), root[1] + d * math.sin(ang))
    return j, end


# ---------------------------------------------------------------- v1 -> v3 coordinate map
YMAP = [(0, 1.5), (3, 5), (14, 20.5), (21, 37), (26, 48.5), (30, 59)]


def my(y):
    for (a, A), (b, B) in zip(YMAP, YMAP[1:]):
        if y <= b or (a, A) == YMAP[-2]:
            return A + (y - a) * (B - A) / (b - a)
    return y


def mp(p):
    return (32 + (p[0] - 16) * 2.0, my(p[1]))


# ---------------------------------------------------------------- head (hand pixelled)
# facing right, 3/4 view. Anchor = neck point (col 6, last row + 1).
# hair 1..5 (dark..shine)  skin a..e  glasses g  lens l/L(glint)
# beard m..q (dark..light)  gray x,y,z   mouth r  brow 0  ear shade = b
HEAD = [
    ".......2223332......",
    ".....22333444332....",
    "....2334445544432...",
    "...233444555444433..",
    "..2334444444444443..",
    "..23334443333333433.",
    ".2333443332cdddddd..",
    ".233343332bc11cc11c.",
    ".23334333bcgggggggg.",
    ".23334332bagLlgcglgd",
    ".23334332bbglkgcgkgd",
    ".23334322bcggggcgggc",
    ".23334322pcdccccccbb",
    ".22334322pqccccqqQQq",
    ".22334222ppqqccqqrrq",
    ".12234222mppqqqqqqqQ",
    ".12234222mppqqQqqqqp",
    "..1224222mppqqqQqxqp",
    "..1222422mppqqxqxqp.",
    "..122242..mppqxqxqp.",
    "..12224....mpqqxqp..",
    "...1222.....mpqqp...",
    "....11.......mpp....",
]
HEAD_BACK = [
    ".....223333322.....",
    "...2333444443332...",
    "..233344455444332..",
    "..233344444444432..",
    ".23333344444333332.",
    ".23332333343333232.",
    ".23332333333332332.",
    ".22332333332333322.",
    ".2233223333333332.2",
    ".22332233333233322.",
    ".22322233332233222.",
    "..2322223332223222.",
    "..2322222332223221.",
    "..1222222222222221.",
    "..122222222222221..",
    "...12222222222221..",
    "...1222222222221...",
    "....12212212221....",
    ".....1..1..1.1.....",
]
HCH = {
    '1': ('hair', 0), '2': ('hair', 1), '3': ('hair', 2), '4': ('hair', 3), '5': ('hair', 4),
    'a': ('skin', 0), 'b': ('skin', 1), 'c': ('skin', 2), 'd': ('skin', 3), 'e': ('skin', 4),
    'g': ('glass', 0), 'l': ('lens', 2), 'L': ('lens', 4),
    'm': ('beard', 0), 'p': ('beard', 1), 'q': ('beard', 2), 'Q': ('beard', 3),
    'x': ('gray', 2), 'y': ('gray', 3), 'z': ('gray', 4),
    'r': ('mouth', 1), '0': ('hair', 0), 'k': ('glass', 1),
}
HEAD_ANCHOR = (10, 19)  # neck point inside the template (col, row)
BACK_ANCHOR = (9, 18)


def draw_head(L, neck, sway=0, back=False, face='normal'):
    T = HEAD_BACK if back else HEAD
    ax, ay = BACK_ANCHOR if back else HEAD_ANCHOR
    ox, oy = int(round(neck[0])) - ax, int(round(neck[1])) - ay
    for r, row in enumerate(T):
        for c, ch in enumerate(row):
            if ch == '.':
                continue
            m, t = HCH[ch]
            if face == 'hurt' and m in ('lens',):
                m, t = ('skin', 2)
            if face == 'hurt' and ch == 'k':
                m, t = ('glass', 0)
            if face == 'ko' and m == 'lens':
                m, t = ('lens', 1)
            if not back and m == 'hair' and 1 <= c <= 8 and r >= 5 and ch != '1':
                t = [1, 2, 3, 2, 2, 3, 3, 2][(c + r // 5) % 8] + (1 if (r == 7 and c in (3, 4)) else 0)
            # lower hair sways (wind, motion)
            sx = sway if (r >= 13 and m == 'hair' and c < 6) else 0
            if back and r >= 12 and m == 'hair':
                sx = sway
            L.put(ox + c + sx, oy + r, m, t, lock=True)
    if face == 'ko':  # dazed: pupils roll up
        L.put(ox + 13, oy + 9, 'glass', 1, True); L.put(ox + 17, oy + 9, 'glass', 1, True)
        L.put(ox + 13, oy + 10, 'lens', 2, True); L.put(ox + 17, oy + 10, 'lens', 2, True)
    if face == 'hurt':  # squeezed eyes, gritted teeth
        for c in (12, 13, 17): L.put(ox + c, oy + 9, 'lens', 1, True)
        L.put(ox + 17, oy + 14, 'gray', 4, True); L.put(ox + 18, oy + 14, 'gray', 4, True)


# ---------------------------------------------------------------- body parts
def torso_pts(sh_c, hip_c, lean_px, back):
    sx, sy = sh_c; hx_, hy = hip_c
    # shoulders a bit wider than the waist; 3/4 view: front edge rounder
    if back:
        return [(sx - 8, sy + 1.5), (sx - 3, sy - 1), (sx + 3, sy - 1), (sx + 8, sy + 1.5),
                (hx_ + 6.5, hy - 4), (hx_ + 6.5, hy + 1), (hx_ - 6.5, hy + 1), (hx_ - 6.5, hy - 4)]
    return [(sx - 8, sy + 1.5), (sx - 3, sy - 1), (sx + 4, sy - 1), (sx + 8, sy + 2),
            (sx + 8.5, sy + 7), (hx_ + 7.5, hy - 7), (hx_ + 7, hy + 1), (hx_ - 6.5, hy + 1), (hx_ - 7, hy - 5)]


def draw_torso(L, sh_c, hip_c, back=False):
    pts = torso_pts(sh_c, hip_c, 0, back)
    cx = (sh_c[0] + hip_c[0]) / 2

    def shade(x, y):
        u = (x + 0.5 - cx) / 7.0  # -1 (back/left) .. 1 (front/right)
        v = (y - sh_c[1]) / max(1, hip_c[1] - sh_c[1])
        t = 2
        if u < -0.55: t = 1
        if u < -0.85: t = 0
        if u > 0.2 and v < 0.35: t = 3      # chest catches the light
        if back:
            t = 2 if abs(u) < 0.6 else 1
            if v < 0.2 and abs(u) < 0.5: t = 3
        return t
    poly_fill(L, pts, 'shirt', shade)
    # shirt folds and hem
    hy = int(round(hip_c[1]))
    for dx in range(-6, 7):
        L.put(hip_c[0] + dx, hy - 2, 'shirt', 1, True)
    L.put(hip_c[0] + 2, hy - 6, 'shirt', 1, True); L.put(hip_c[0] + 3, hy - 7, 'shirt', 1, True)
    L.put(hip_c[0] - 1, hy - 4, 'shirt', 1, True); L.put(hip_c[0], hy - 5, 'shirt', 1, True)
    if not back:  # lit rim along the front edge
        for y in range(int(sh_c[1] + 2), hy - 3):
            L.put(sh_c[0] + 6 + (hip_c[0] - sh_c[0]) * (y - sh_c[1]) / (hip_c[1] - sh_c[1]) - 0.2, y, 'shirt', 4, True)


def draw_belt(L, hip_c, back=False):
    hy = int(round(hip_c[1])) - 1
    for dx in range(-6, 7):
        L.put(hip_c[0] + dx, hy, 'belt', 2 if dx > -3 else 1, True)
        L.put(hip_c[0] + dx, hy + 1, 'jean', 1, True)
    if not back:
        L.put(hip_c[0] + 3, hy, 'brass', 3, True); L.put(hip_c[0] + 4, hy, 'brass', 2, True)


def draw_leg(L, hip, knee_hint, foot, back_leg, facing=True, cuff=True):
    bend = 1 if facing else 1
    # bend forward (knee toward +x) unless the v1 knee points back
    kh = (knee_hint[0] + 1.5, knee_hint[1]) if facing else knee_hint
    j, end = ik2(hip, foot, 10.7, 10.6, kh)
    # make sure knees bend forward when facing right
    bias = -1 if back_leg else 0
    capsule(L, hip, j, 3.3, 2.9, 'jean', base=2 + bias)
    capsule(L, j, end, 2.9, 2.4, 'jean', base=2 + bias)
    # knee highlight + seam
    if not back_leg:
        L.put(j[0] - 0.5, j[1] - 1, 'jean', 4, True)
    if not back_leg:  # outer seam, a few stitches of lighter thread
        for u in (0.3, 0.6):
            L.put(hip[0] + (j[0] - hip[0]) * u + 2.2, hip[1] + (j[1] - hip[1]) * u, 'jean', 3, True)
    # rolled cuff
    if cuff:
        dx, dy = end[0] - j[0], end[1] - j[1]; d = math.hypot(dx, dy) or 1
        c = (end[0] - dx / d * 1.5, end[1] - dy / d * 1.5)
        for k in (-2, -1, 0, 1, 2):
            L.put(c[0] + k, c[1], 'jean', 3 + bias, True)
    # boot
    fx, fy = end
    b = -1 if back_leg else 0
    if facing:
        sole = int(round(fy)) + 3
        for y in range(int(round(fy)), sole + 1):
            for x in range(int(round(fx)) - 2, int(round(fx)) + 5):
                if y == int(round(fy)) and x > int(round(fx)) + 2:
                    continue
                t = 2 + b
                if y == sole: L.put(x, y, 'boot', 0, True); continue
                if x >= int(round(fx)) + 3 and y == sole - 1: t = 3 + b   # toe cap
                if y == int(round(fy)): t = 3 + b
                L.put(x, y, 'boot', t)
        L.put(int(round(fx)) + 1, int(round(fy)) + 1, 'metal', 3, True)  # lace eyelet
    else:  # from behind
        sole = int(round(fy)) + 3
        for y in range(int(round(fy)), sole + 1):
            for x in range(int(round(fx)) - 2, int(round(fx)) + 3):
                L.put(x, y, 'boot', 0 if y == sole else 2 + b)
    return j


def draw_arm(L, sh, hand_hint, elbow_hint, back_arm, grip=False):
    # bend: elbow on the side the v1 elbow was on
    cross = (hand_hint[0] - sh[0]) * (elbow_hint[1] - sh[1]) - (hand_hint[1] - sh[1]) * (elbow_hint[0] - sh[0])
    j, end = ik2(sh, hand_hint, 7.9, 7.6, (elbow_hint[0] - 0.8, elbow_hint[1]))
    b = -1 if back_arm else 0
    capsule(L, sh, j, 2.3, 2.0, 'skin', base=2 + b)
    capsule(L, j, end, 2.0, 1.8, 'skin', base=2 + b)
    # sleeve over the upper half of the upper arm
    sx, sy = sh[0] + (j[0] - sh[0]) * 0.55, sh[1] + (j[1] - sh[1]) * 0.55
    capsule(L, (sh[0], sh[1] - 0.5), (sx, sy), 3.4, 3.0, 'shirt', base=2 + b)
    # hand
    hx_, hy = end
    for dx, dy, t in ((-1, -1, 2), (0, -1, 3), (1, -1, 2), (-1, 0, 2), (0, 0, 2), (1, 0, 2), (-1, 1, 1), (0, 1, 1), (1, 1, 1)):
        L.put(hx_ + dx, hy + dy, 'skin', t + b)
    if grip:
        L.put(hx_ + 1, hy, 'skin', 1 + b, True)
    return j, end


def draw_beam(L, x0, x1, y):
    """2x4 carried on the shoulder: grain, knots, end grain."""
    for x in range(int(x0), int(x1) + 1):
        for k in range(6):
            t = [3, 3, 2, 2, 2, 1][k]
            if (x * 7 + k * 3) % 23 == 0: t -= 1
            L.put(x, y + k, 'wood', t)
        if x % 9 == 4: L.put(x, y + 2, 'wood', 1, True); L.put(x + 1, y + 2, 'wood', 1, True)
    L.put(x0 + 14, y + 3, 'wood', 0, True); L.put(x0 + 15, y + 3, 'wood', 1, True)
    for xe in (int(x0), int(x1)):
        for k in range(6):
            L.put(xe, y + k, 'endg', 3 if 1 <= k <= 4 else 2, True)
        L.put(xe, y + 3, 'endg', 1, True)


def draw_hammer(L, hand, ang):
    a = math.radians(ang); dx, dy = math.cos(a), math.sin(a)
    end = (hand[0] + dx * 12, hand[1] + dy * 12)
    line_px(L, (hand[0] - dx * 2, hand[1] - dy * 2), end, 'wood', 3)
    line_px(L, (hand[0] - dx * 2 + 0.6, hand[1] - dy * 2 + 0.6), (end[0] + 0.6, end[1] + 0.6), 'wood', 1)
    pxv, pyv = -dy, dx
    h0 = (end[0] + pxv * 3.5, end[1] + pyv * 3.5); h1 = (end[0] - pxv * 4.5, end[1] - pyv * 4.5)
    capsule(L, h0, (end[0] - pxv * 1.5, end[1] - pyv * 1.5), 1.8, 1.8, 'metal', base=2)
    capsule(L, (end[0] - pxv * 1.5, end[1] - pyv * 1.5), h1, 1.2, 0.8, 'metal', base=2)
    L.put(h0[0], h0[1] - 1, 'metal', 4, True)


# ---------------------------------------------------------------- outline / finish
def finish(cv, flash=False):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    pix = img.load()
    # sel-out: outline pixel takes the outline colour of the material it borders;
    # top/left edges catch light, so the outline there is a dark tone of the ramp instead
    for y in range(H):
        for x in range(W):
            m = cv.mat[y][x]
            if m is not None:
                pix[x, y] = hx(RAMP[m][cv.tone[y][x]]) + (255,)
    for y in range(H):
        for x in range(W):
            if cv.mat[y][x] is not None:
                continue
            nb = None; lit = False
            for dx, dy in ((0, 1), (-1, 0), (1, 0), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and cv.mat[ny][nx] is not None:
                    nb = cv.mat[ny][nx]
                    lit = (dx == 1 or dy == 1)  # pixel is above/left of the body: lit side
                    break
            if nb:
                if nb in ('white', 'star'):
                    c = OUT[nb]
                elif lit and nb in ('hair', 'shirt', 'skin', 'jean', 'beard', 'wood', 'boot'):
                    c = RAMP[nb][0] if nb != 'shirt' else '#0c0c12'
                else:
                    c = OUT[nb]
                pix[x, y] = hx(c) + (255,)
    if flash:
        for y in range(H):
            for x in range(W):
                if pix[x, y][3]:
                    pix[x, y] = (255, 255, 255, 255)
    return img


# ---------------------------------------------------------------- frame renderer
def render(p, face='normal'):
    cv = Canvas()
    by, lean = p['by'], p['lean']

    def B(pt, hip=False):
        return mp((pt[0] + (0 if hip else lean), pt[1] + by))

    back = p['back']
    bl, fl, ba, fa = p['bleg'], p['fleg'], p['barm'], p['farm']
    hip_b, hip_f = B(bl[0], True), B(fl[0], True)
    hip_c = ((hip_b[0] + hip_f[0]) / 2 + 0.5, (hip_b[1] + hip_f[1]) / 2)
    sh_b, sh_f = B(ba[0]), B(ba[1 - 1])
    sh_b = B(ba[0]); sh_f = B(fa[0])
    sh_c = ((sh_b[0] + sh_f[0]) / 2 + 0.5, (sh_b[1] + sh_f[1]) / 2)
    # in 3/4 view the near shoulder sits slightly in front
    sh_b = (sh_c[0] - 5, sh_c[1] + 1.5); sh_f = (sh_c[0] + 4.5, sh_c[1] + 1.5)
    if back:
        sh_b = (sh_c[0] - 6, sh_c[1] + 1.5); sh_f = (sh_c[0] + 6, sh_c[1] + 1.5)
    hip_b = (hip_c[0] - 2.5, hip_c[1] + 1); hip_f = (hip_c[0] + 2.5, hip_c[1] + 1)
    neck = (sh_c[0] - 0.5, sh_c[1] + 1)
    pid = 0

    def layer():
        nonlocal pid
        pid += 1
        return Layer(pid)

    beam = p['beam']
    # hair falling down the back is drawn behind everything
    if not back:
        L = layer(); draw_arm(L, sh_b, B(ba[2]), B(ba[1]), True); composite(cv, L, inner=False)
    L = layer(); draw_leg(L, hip_b, mp(bl[1]), mp(bl[2]), True, facing=not back); composite(cv, L, inner=False)
    L = layer(); draw_leg(L, hip_f, mp(fl[1]), mp(fl[2]), back, facing=not back); composite(cv, L)
    L = layer(); draw_torso(L, sh_c, hip_c, back); composite(cv, L, inner=True, line_tone=0)
    L = layer(); draw_belt(L, hip_c, back); composite(cv, L, inner=False)
    if beam:
        x0, x1, yb = beam
        L = layer(); draw_beam(L, 32 + (x0 - 16) * 2, 32 + (x1 - 16) * 2, my(yb + by) - 2); composite(cv, L)
    raised = False
    def front_arm():
        L = layer(); draw_arm(L, sh_f, B(fa[2]), B(fa[1]), False, grip=bool(p['hammer'] or beam)); composite(cv, L)
    if not raised and not back:
        front_arm()
    L = layer(); draw_head(L, neck, p['sway'], back, face); composite(cv, L, inner=not back)
    if back:
        L = layer(); draw_arm(L, sh_b, B(ba[2]), B(ba[1]), False); composite(cv, L)
    if raised or back:
        front_arm()
    if p['hammer']:
        hand, ang = p['hammer']
        L = layer(); draw_hammer(L, B(hand), ang); composite(cv, L, inner=False)
    for (x, y, col) in p['fx']:
        if col == 'star':
            cx, cy = mp((x, y))
            for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                cv.put(cx + dx, cy + dy, 'star', 4 if (dx, dy) == (0, 0) else 2, 99, True)
    return finish(cv, p['flash'])


# ---------------------------------------------------------------- portrait (HUD, 24x24)
PORTRAIT = [
    "......22333333322.......",
    "....2233344444433322....",
    "...223344455544443332...",
    "..22334444444444443332..",
    "..2333444333333444433 2.",
    ".22333433cdddddc3443332.",
    ".2333343cddddddddc33332.",
    ".233333cdd0000dd00c3332.",
    ".23333cddccccdddccdc332.",
    ".2333cgggggggcggggggc332",
    ".233bgllllLggglllLlgb332",
    ".233bglllkllggllkllgb332",
    ".2333cgggggcbbcgggggc322",
    ".23322cccccbccbcccccc322",
    ".22322pccccbbbbcccccp322",
    ".22322ppqccccccccqqpp221",
    ".1222pppqqqmrrmqqqppp221",
    ".1222ppqqqqqmmqqqqqpp21.",
    "..122pppqqqqqqqqqqppp21.",
    "..112ppppqqqxxxyqpppp11.",
    "...11ppppqxxxyxyxppp11..",
    "....1pppppxxxyyxxppp1...",
    "......ppppxxxxxxpppp....",
    "........ppppxxxpp.......",
]


def portrait():
    img = Image.new('RGBA', (24, 24), (0, 0, 0, 0)); pix = img.load()
    for r, row in enumerate(PORTRAIT):
        for c, ch in enumerate(row[:24]):
            if ch in '. ':
                continue
            m, t = HCH[ch]
            pix[c, r] = hx(RAMP[m][t]) + (255,)
    return img


# ---------------------------------------------------------------- build
FACES = {'hurt': 'hurt', 'ko': 'ko'}


def build(out_dir, preview=6):
    S = v1.states()
    for name, frames, _, _ in S:
        if name in ('jump', 'fall'):  # v3: front hand goes up and out, clear of the face
            for p in frames:
                sh, el, hd = p['farm']
                p['farm'] = [sh, (el[0], el[1] - 2), (hd[0] + 1, hd[1] - 3)]
                sh, el, hd = p['barm']
                p['barm'] = [sh, (el[0], el[1] - 1), (hd[0], hd[1] - 2)]
        if name == 'balance':  # v3: arms out lower, so the near hand doesn't read as a long nose
            for p in frames:
                for k in ('farm', 'barm'):
                    sh, el, hd = p[k]
                    p[k] = [sh, (el[0], el[1] + 2), (hd[0], hd[1] + 4)]
    cols = max(len(f) for _, f, _, _ in S)
    sheet = Image.new('RGBA', (cols * W, len(S) * H + 32), (0, 0, 0, 0))
    atlas = {'meta': {'image': 'luke.png', 'frameSize': [W, H], 'pivot': [32, 63], 'facing': 'right',
                      'version': 3, 'portrait': {'x': 0, 'y': len(S) * H, 'w': 24, 'h': 24},
                      'note': 'Flip horizontally for left. Pivot is between the feet.'},
             'animations': {}}
    for r, (name, frames, durs, loop) in enumerate(S):
        anim = {'loop': loop, 'frames': []}
        for i, p in enumerate(frames):
            face = 'normal'
            if name == 'hurt': face = 'hurt'
            if name == 'ko' and i > 0: face = 'ko'
            img = render(p, face)
            sheet.paste(img, (i * W, r * H), img)
            fr = {'x': i * W, 'y': r * H, 'w': W, 'h': H, 'ms': durs[i]}
            if name in ('run', 'carry_run') and i in (0, len(frames) // 2): fr['event'] = 'step'  # footstep sound (M7)
            anim['frames'].append(fr)
        atlas['animations'][name] = anim
    pt = portrait(); sheet.paste(pt, (0, len(S) * H), pt)
    sheet.save(f'{out_dir}/luke.png')
    with open(f'{out_dir}/luke.json', 'w') as f:
        json.dump(atlas, f, separators=(',', ':'))
    # preview: dark cells, 6x
    pv = Image.new('RGBA', sheet.size, (34, 32, 42, 255)); pv.alpha_composite(sheet)
    pv.resize((pv.width * preview, pv.height * preview), Image.NEAREST).save(f'{out_dir}/luke_x{preview}.png')
    return [(n, len(f)) for n, f, _, _ in S]


if __name__ == '__main__':
    print(build(sys.argv[1] if len(sys.argv) > 1 else '.'))
