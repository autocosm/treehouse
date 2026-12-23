#!/usr/bin/env python3
"""Game-ready sprite sheets and textures from the raw Figma images (dev time only, never shipped).

  python3 -I tools/art/sprites/process.py RAW_DIR OUT_DIR

Crops each pose, scales it to twice its size on screen (the game draws art at density 2), hardens
the edge, lines the feet up on a shared pivot, packs a sheet with a small palette and writes its
atlas JSON. Needs Pillow and numpy. The raw images stay in the project files, not in the repo.
"""
import json, math, os, sys
from PIL import Image
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hands as P_HANDS  # noqa: E402 (python3 -I leaves the script folder off the path)

RAW, OUT = sys.argv[1], sys.argv[2]
DENSITY = 2
_cache = {}


def raw(name):
    if name not in _cache:
        _cache[name] = Image.open(os.path.join(RAW, name + '.png')).convert('RGBA')
    return _cache[name]


def harden(im, cut=120):
    """Alpha to on or off: crisp edges, no halo."""
    a = np.array(im)
    a[:, :, 3] = np.where(a[:, :, 3] >= cut, 255, 0)
    a[a[:, :, 3] == 0] = 0
    return Image.fromarray(a)


def cut(name, box, factor, fy=None):
    """Crop a raw box, drop faint haze, scale (premultiplied, area average) and harden."""
    a = np.array(raw(name).crop(box)).astype(np.float32)
    al = np.where(a[:, :, 3:] > 60, a[:, :, 3:], 0) / 255
    pm = Image.fromarray(np.concatenate([a[:, :, :3] * al, al * 255], 2).round().astype(np.uint8), 'RGBA')
    w, h = max(1, round(pm.width * factor)), max(1, round(pm.height * (fy or factor)))
    s = np.array(pm.resize((w, h), Image.BOX if factor < 0.5 else Image.LANCZOS)).astype(np.float32)
    k = np.maximum(s[:, :, 3:], 1) / 255
    rgb = np.clip(s[:, :, :3] / k, 0, 255)
    # a light unsharp: the area average softens the inked lines
    blur = (np.roll(rgb, 1, 0) + np.roll(rgb, -1, 0) + np.roll(rgb, 1, 1) + np.roll(rgb, -1, 1)) / 4
    solid = s[:, :, 3] > 200
    inner = solid & np.roll(solid, 1, 0) & np.roll(solid, -1, 0) & np.roll(solid, 1, 1) & np.roll(solid, -1, 1)
    rgb = np.where(inner[:, :, None], np.clip(rgb + (rgb - blur) * 0.45, 0, 255), rgb)
    out = harden(Image.fromarray(np.concatenate([rgb, s[:, :, 3:]], 2).round().astype(np.uint8), 'RGBA'))
    bb = out.getbbox(); out = out.crop(bb)
    out.info['at'] = (box[0], box[1], factor, bb[0], bb[1])  # where it came from (hands.py)
    return out


def quantize(im, colours):
    a = np.array(im)[:, :, 3]
    q = im.convert('RGB').quantize(colours - 1, Image.MEDIANCUT, dither=Image.Dither.NONE)
    p = np.array(q) + 1
    p[a == 0] = 0
    out = Image.fromarray(p.astype(np.uint8), 'P')
    out.putpalette([0, 0, 0] + q.getpalette()[:(colours - 1) * 3])
    return out


def save(im, path, colours=160):
    q = quantize(im, colours)
    q.save(path, transparency=0, optimize=True)
    print(f'{os.path.relpath(path, OUT)}  {im.width}x{im.height}  {os.path.getsize(path) / 1024:.0f} KB')


def centre_x(im, lo, hi):
    """Mean x of the solid pixels between two heights (0 top .. 1 bottom)."""
    a = np.array(im)[:, :, 3] > 0
    y0, y1 = int(im.height * lo), max(int(im.height * hi), int(im.height * lo) + 1)
    return float(np.nonzero(a[y0:y1])[1].mean())


def crown(im, rows=18, least=9):
    """Top of the head: where the blond hair starts (not a raised hand or hammer). @returns (x, y)"""
    a = np.asarray(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hair = (a[..., 3] > 128) & (r > 150) & (g > r * 0.55) & (b < g * 0.42)
    top = int(np.argmax(hair.sum(axis=1) >= least))
    xs = np.nonzero(hair[top:top + rows])[1]
    xs = xs[abs(xs - np.median(xs)) < 22]  # hands beside the head are not hair
    return float((xs.min() + xs.max()) / 2), top


def sheet(poses, clips, cell, pivot, cols, meta, path, colours=160, hands=None):
    """poses: {name: (image, pivot x in the image, lift px, extra per-frame keys)}; clips use pose names.
    hands: {name: painted looks} (hands.py), packed on <path>_hands.png."""
    names = list(poses)
    out = Image.new('RGBA', (cell[0] * cols, cell[1] * math.ceil(len(names) / cols)))
    where, spots = {}, {}
    for i, n in enumerate(names):
        im, px, lift, extra = poses[n]
        cx, cy = (i % cols) * cell[0], (i // cols) * cell[1]
        x, y = round(pivot[0] - px), pivot[1] - lift - im.height + 1
        assert x >= 0 and y >= 0 and x + im.width <= cell[0], f'{n} does not fit its cell: x {x} y {y} w {im.width}'
        out.paste(im, (cx + x, cy + y))
        spots[n] = (x - pivot[0], y - pivot[1])
        where[n] = {'x': cx, 'y': cy, **{k: [round((v[0] - px) / DENSITY, 1), round((v[1] - im.height + 1 - lift) / DENSITY, 1)] for k, v in extra.items()}}
    if hands:
        rects, w = P_HANDS.pack({n: (h, *spots[n]) for n, h in hands.items()}, path + '_hands.png', save, DENSITY)
        for n, r in rects.items(): where[n]['hands'] = r
        meta = {**meta, 'hands': os.path.basename(path) + '_hands.png', 'handsStep': w}
    anims = {}
    for clip, (loop, frames) in clips.items():
        anims[clip] = {'loop': loop, 'frames': [{**where[f[0]], 'ms': f[1], **({'event': f[2]} if len(f) > 2 else {})} for f in frames]}
    save(out, path + '.png', colours)
    head = {'image': os.path.basename(path) + '.png', 'density': DENSITY, 'frameSize': list(cell), 'pivot': list(pivot), **meta}
    lines = [f'  {json.dumps(c)}: {json.dumps(a)}' for c, a in anims.items()]
    with open(path + '.json', 'w') as f:
        f.write('{ "meta": ' + json.dumps(head) + ',\n"animations": {\n' + ',\n'.join(lines) + '\n} }\n')


def mirror(im):
    return im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)


if __name__ == '__main__':
    import importlib.util
    here = os.path.dirname(os.path.abspath(__file__))
    os.makedirs(OUT + '/sprites', exist_ok=True); os.makedirs(OUT + '/textures', exist_ok=True)
    for part in ('characters', 'props', 'textures', 'words', 'finale'):
        spec = importlib.util.spec_from_file_location(part, os.path.join(here, part + '.py'))
        mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
        mod.build(sys.modules[__name__], OUT)
