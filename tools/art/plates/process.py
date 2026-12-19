"""Turn Figma-generated plates into game-ready parallax plates.
sky: full 640x360, opaque.  far/town/near: transparent silhouettes, scaled so the content sits at the
right height above the ground line, alpha thresholded (crisp edges), tinted toward the horizon haze
for depth, and reduced to a small palette (spec: plates are reduced to the shared palette)."""
import sys, json, base64, io
from PIL import Image
GROUND = 320
SPEC = {  # scale, colours, haze mix, bottom (y of plate bottom on screen)
    'far':  (0.27, 24, 0.40, GROUND - 4),
    'town': (0.26, 32, 0.22, GROUND - 2),
    'near': (0.33, 48, 0.06, GROUND + 4),
}
def crop_content(im):
    a = im.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    bb = a.getbbox(); return im.crop((0, bb[1], im.width, bb[3]))
def quant(im, n):
    rgb = im.convert('RGB').quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    out = rgb.convert('RGBA'); out.putalpha(im.getchannel('A')); return out
def process(theme, raw_dir, out_dir, haze):
    res = {}
    sky = Image.open(f'{raw_dir}/sky_{theme}.png').convert('RGBA'); sky.putalpha(255)
    sky = sky.resize((640, 360), Image.LANCZOS)
    sky = quant(sky, 40); sky.save(f'{out_dir}/sky_{theme}.png'); res['sky'] = {'y': 0}
    hz = Image.new('RGB', (1, 1), haze)
    for k, (sc, n, hm, bottom) in SPEC.items():
        im = Image.open(f'{raw_dir}/{k}_{theme}.png').convert('RGBA')
        im = crop_content(im)
        w, h = round(im.width * sc), round(im.height * sc)
        im = im.resize((w, h), Image.LANCZOS)
        a = im.getchannel('A').point(lambda v: 255 if v >= 140 else 0)
        rgb = Image.blend(im.convert('RGB'), hz.resize((w, h)), hm)
        im = rgb.convert('RGBA'); im.putalpha(a)
        im = quant(im, n)
        im.save(f'{out_dir}/{k}_{theme}.png'); res[k] = {'y': bottom - h, 'w': w, 'h': h}
    return res
if __name__ == '__main__':
    theme, raw, out, haze = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
    print(json.dumps(process(theme, raw, out, haze)))
