#!/usr/bin/env python3
"""Game-ready background plates from the raw Figma images (dev time only, never shipped).

  python3 -I tools/art/plates/process.py RAW_DIR OUT_DIR [THEME ...]

Writes OUT/<theme>/{far,town,near}.png, their night windows ({town,near}_lit.png), OUT/<theme>/plates.json
and OUT/skies/<name>.png. A set drawn for the evening also gets the same land in morning light
({far,town,near}_morning.png, morning.py). Everything holds 2 image pixels per game pixel. The three land layers are:
  far   the whole valley from its ridge down, so there is a view when the camera climbs
  town  the skyline, standing on a bank of treetops that hides its foot from above
  near  the street (or the back lots), its bottom strip carried on below the frame
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frost import cold_sky, frosted  # noqa: E402 (python3 -I leaves the script folder off the path)
from morning import NOON, morning  # noqa: E402
from windows import WINDOWS  # noqa: E402

RAW, OUT = sys.argv[1], sys.argv[2]
D = 2           # image px per game px
GROUND = 320    # the ground line on screen, game px, when the camera is at the bottom of a level
SKIES = ['afternoon', 'dusk', 'overcast', 'autumn', 'lateautumn', 'morning', 'winter', 'spring', 'twilight', 'night', 'stormnight', 'frost', 'summerday', 'novday', 'novdawn']
# haze colour; near: (scale, raw rows cut off the bottom); town: (scale, rows cut)
THEMES = {
    'afternoon':  ('#c8dcec', (0.33, 0), (0.26, 0)),
    'dusk':       ('#e8a070', (0.33, 0), (0.26, 14)),
    'overcast':   ('#a8b0b8', (0.33, 0), (0.26, 0)),
    'autumn':     ('#e6d2bc', (0.285, 0), (0.24, 60)),
    'lateautumn': ('#a07078', (0.285, 0), (0.25, 0)),
    'frost':      ('#b4c4dc', (0.285, 0), (0.25, 0)),  # late autumn's pictures, frosted (frost.py)
    'winter':     ('#b4c0d2', (0.285, 0), (0.23, 0)),
    'spring':     ('#d4e8ec', (0.30, 0), (0.24, 0)),
}
TRIM = {'near_dusk': 130}  # raw px off the left: a sunlit tree that glows where the strip meets its mirror image
HAZE = {'far': 0.16, 'town': 0.20, 'near': 0.10}
COLOURS = {'far': 96, 'town': 80, 'near': 112, 'sky': 128}
FAR_SCALE, FAR_TOP = 0.36, 226       # the ridge's highest point on screen
BANK, KERB = 74, 40                   # game px of treetops under the town, of ground under the street
TOWN_FOOT, NEAR_FOOT = 298, GROUND + 5  # the town stands a little up the slope, so its steeple and water tower show over the street
NIGHT_GAIN = {'night': 1.9, 'stormnight': 1.8}  # the lighting overlay darkens the whole frame at night; the night skies are drawn that much brighter
MOON = (127, 62)  # game px; the game lights the sky round it, so it stays as painted (keep in step with `moon` in data/themes)
# steeples, towers and silos: (x0, x1, y) raw px, cleared above y in the mirrored half so each stands once per strip
LANDMARKS = {
    'afternoon': [(650, 716, 525), (1200, 1304, 555)], 'dusk': [(215, 335, 572), (1135, 1205, 582)],
    'overcast': [(695, 760, 552), (1180, 1286, 560)], 'autumn': [(175, 256, 440), (1546, 1646, 500)],
    'lateautumn': [(256, 380, 500), (1374, 1450, 512)],
    'winter': [(284, 372, 500), (1410, 1536, 520)], 'spring': [(244, 322, 490), (1412, 1516, 512)],
}


LANDMARKS['frost'] = LANDMARKS['lateautumn']


def raw(name):
    layer, _, theme = name.partition('_')
    if theme == 'frost':
        return cold_sky(raw('sky_autumn')) if layer == 'sky' else frosted(layer, raw(layer + '_lateautumn'))
    im = Image.open(os.path.join(RAW, name + '.png')).convert('RGBA')
    return im.crop((TRIM[name], 0, im.width, im.height)) if name in TRIM else im


def shrink(im, s, cut=150):
    im = im.resize((round(im.width * s * D), round(im.height * s * D)), Image.LANCZOS)
    im.putalpha(im.getchannel('A').point(lambda v: 255 if v >= cut else 0))
    return im


def content(im, cut=0):
    """Rows that hold something, less `cut` rows of the bottom."""
    bb = im.getchannel('A').point(lambda v: 255 if v >= 128 else 0).getbbox()
    return bb[1], bb[3] - cut


def haze(im, colour, k):
    a = im.getchannel('A')
    im = Image.blend(im.convert('RGB'), Image.new('RGB', im.size, colour), k).convert('RGBA')
    im.putalpha(a)
    return im


def save(im, path, n):
    """A palette PNG; the last colour is transparent."""
    p = im.convert('RGB').quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    a = np.array(im.getchannel('A')) if im.mode == 'RGBA' else None
    if a is not None and (a == 0).any():
        px = np.array(p); px[a == 0] = n
        q = Image.fromarray(px, 'P'); q.putpalette((p.getpalette()[:n * 3] + [0] * (n * 3))[:n * 3] + [0, 0, 0])
        q.save(path, transparency=n, optimize=True)
    else:
        p.save(path, optimize=True)
    print(f'{os.path.relpath(path, OUT)}  {im.width}x{im.height}  {os.path.getsize(path) // 1024} KB', file=sys.stderr)


def bank(far, width, h, seed):
    """A bank of treetops cut from the foot of the valley picture, with a scalloped top edge."""
    strip = far.crop((0, far.height - 150, far.width, far.height)).resize((width, h), Image.LANCZOS)
    mask = Image.new('L', (width, h), 0); d = ImageDraw.Draw(mask)
    rnd = np.random.RandomState(seed); x = -10
    while x < width + 10:
        r = int(rnd.randint(9, 19)); d.ellipse((x - r, rnd.randint(0, 6), x + r, 60), fill=255); x += int(r * 1.15)
    d.rectangle((0, 26, width, h), fill=255)
    strip.putalpha(mask)
    return strip


def under(im, h):
    """Carry a street's bottom strip on downward, darker as it goes."""
    out = Image.new('RGBA', (im.width, im.height + h)); out.paste(im, (0, 0))
    src = np.array(im.crop((0, im.height - 14, im.width, im.height - 2)).convert('RGB')).astype(float)
    rows = np.concatenate([src[::-1], src] * (h // 24 + 2))[:h + 2]
    rows *= np.linspace(1, 0.55, h + 2)[:, None, None]
    out.paste(Image.fromarray(rows.astype('uint8')), (0, im.height - 2))
    return out


def windows(theme, layer, im):
    """The panes that light up after dark, warm, on a clear layer the size of the raw picture."""
    a = np.array(im).astype(float); lum = a[..., :3] @ [0.3, 0.59, 0.11]
    on = np.zeros(lum.shape, bool); rects = WINDOWS.get((theme, layer))
    if rects == 'lit':  # drawn with its lamps on already
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        on = (r > 212) & (g > 145) & (b < 178) & (r - b > 62) & (r - g < 95) & (a[..., 3] > 200)
        out = np.dstack([a[..., :3] * 0.45 + np.array([255, 235, 160]) * 0.55, on * 255])
    else:
        out = np.zeros(a.shape)
        for x0, y0, x1, y1 in rects or []:
            v = lum[y0:y1, x0:x1]; t = np.clip((v - v.min()) / max(1, np.ptp(v)), 0, 1)[..., None]
            out[y0:y1, x0:x1, :3] = np.array([224, 150, 70]) * (1 - t) + np.array([255, 238, 170]) * t
            out[y0:y1, x0:x1, 3] = 255
    return Image.fromarray(out.astype('uint8'), 'RGBA')


def brighter(sky, gain, moon):
    """Lift a night sky and take a little of its blue out; the disc round the moon keeps its own light."""
    a = np.array(sky).astype(float)
    a = a * 0.84 + (a @ [0.3, 0.59, 0.11])[..., None] * 0.16
    g = np.full(a.shape[:2], gain)
    if moon:
        y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
        k = np.clip((np.hypot(x / D - moon[0], y / D - moon[1]) - 34) / 90, 0, 1); g = 1 + (gain - 1) * k
    return Image.fromarray(np.clip(a * g[..., None], 0, 255).astype('uint8'))


def twice(im, clear, s):
    """The picture and its mirror image side by side, the mirrored one cleared above y in each (x0, x1, y)."""
    m = im.copy()
    for x0, x1, y in clear:
        m.paste((0, 0, 0, 0), (round(x0 * s * D), 0, round(x1 * s * D), round(y * s * D)))
    out = Image.new('RGBA', (im.width * 2, im.height)); out.paste(im, (0, 0)); out.paste(m.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (im.width, 0))
    return out


def build(theme, early=False):
    """A theme's land; `early` draws it again in morning light beside the first (same places, no lamps)."""
    colour, (ns, ncut), (ts, tcut) = THEMES[theme]
    d = os.path.join(OUT, theme); os.makedirs(d, exist_ok=True)
    place = {'density': D}
    if early: colour = THEMES[NOON[theme]][0]

    def layer(k):
        im = raw(f'{k}_{theme}')
        if not early: return im
        panes = np.array(windows(theme, k, im).getchannel('A')) > 0 if isinstance(WINDOWS.get((theme, k)), list) else None
        return morning(theme, k, im, raw(f'{k}_{NOON[theme]}'), panes)

    def put(k, im, y):
        save(im, f"{d}/{k}{'_morning' if early else ''}.png", COLOURS[k]); place[k] = {'y': y, 'w': im.width // D, 'h': im.height // D, **({'mirror': False} if k == 'town' else {})}

    far = layer('far'); y0, y1 = content(far)
    put('far', haze(shrink(far.crop((0, y0, far.width, y1)), FAR_SCALE), colour, HAZE['far']), FAR_TOP)
    for k, s, cut, foot in (('town', ts, tcut, TOWN_FOOT), ('near', ns, ncut, NEAR_FOOT)):
        im = layer(k); y0, y1 = content(im, cut)
        lit = shrink(windows('lateautumn', k, raw(f'{k}_lateautumn')) if theme == 'frost' else windows(theme, k, im).crop((0, y0, im.width, y1)), s)
        art = shrink(im.crop((0, y0, im.width, y1)), s, 150 if k == 'town' else 105)  # a lower cut keeps the power lines whole
        h = art.height
        if k == 'town':  # the mirrored half without its landmarks: a strip that repeats half as often
            art, lit = twice(art, [(x0, x1, y - y0) for x0, x1, y in LANDMARKS[theme]], s), twice(lit, [], s)
        if k == 'town':
            b = bank(far, art.width, BANK * D, len(theme)); full = Image.new('RGBA', (art.width, h + (BANK - 9) * D))
            full.alpha_composite(art); full.alpha_composite(b, (0, h - 9 * D)); art = full
        else:
            art = under(art, KERB * D)
        put(k, haze(art, colour, HAZE[k]), foot - h // D)
        if early: continue
        if theme == 'frost' or WINDOWS.get((theme, k)):
            save(lit, f'{d}/{k}_lit.png', 24); place[k]['lit'] = True
    if early: return
    if theme in NOON: place['morning'] = True; build(theme, True)
    with open(f'{d}/plates.json', 'w') as f:
        json.dump(place, f); f.write('\n')


if __name__ == '__main__':
    os.makedirs(OUT + '/skies', exist_ok=True)
    only = sys.argv[3:]
    for t in THEMES:
        if not only or t in only: build(t)
    for s in SKIES:
        if only and s not in only: continue
        sky = raw('sky_' + s).convert('RGB').resize((640 * D, 360 * D), Image.LANCZOS)
        if s in NIGHT_GAIN: sky = brighter(sky, NIGHT_GAIN[s], MOON if s == 'night' else None)
        save(sky, f'{OUT}/skies/{s}.png', COLOURS['sky'])
