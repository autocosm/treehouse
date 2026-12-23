"""Morning light on a set drawn for the evening, so a level that starts at sunset has a day after.

The same street, town and valley, so nothing moves overnight: each picture takes the colours of the
same layer from a set drawn at noon (mean and spread in Lab, per brightness band so the sunlit and
the shaded halves both land right), and the lamplit panes turn to pale glass."""
import numpy as np
from PIL import Image, ImageFilter

NOON = {'dusk': 'afternoon', 'lateautumn': 'autumn'}  # which set lends its light
KEEP = {'dusk': 0.10, 'lateautumn': 0.30}             # how much of the set's own colour stays: late autumn keeps its bare browns
LAMP = {'dusk': (205, 128, 178), 'lateautumn': (205, 128, 178)}  # red over, green over, blue under: light from a window or a lamp
GLASS = np.array([[96, 122, 148], [206, 224, 236]], float)  # dark and bright daylight in a pane


def _lab(rgb):
    c = rgb / 255; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    xyz = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]]) / np.array([0.9505, 1, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def _rgb(lab):
    fy = (lab[..., 0] + 16) / 116; f = np.stack([fy + lab[..., 1] / 500, fy, fy - lab[..., 2] / 200], -1)
    xyz = np.where(f > 0.2069, f ** 3, (f - 16 / 116) / 7.787) * np.array([0.9505, 1, 1.089])
    c = xyz @ np.array([[3.2406, -0.9689, 0.0557], [-1.5372, 1.8758, -0.2040], [-0.4986, 0.0415, 1.0570]])
    c = np.clip(c, 0, 1); c = np.where(c > 0.0031308, 1.055 * c ** (1 / 2.4) - 0.055, 12.92 * c)
    return c * 255


def _lit(rgb, theme):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; hi, mid, lo = LAMP[theme]
    core = (r > hi) & (g > mid) & (b < lo) & (r - b > 58)
    near = np.array(Image.fromarray((core * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(15))) > 0  # the pane round its bright heart
    return near & (r > 128) & (r - b > 48) & (g > r * 0.52)


def morning(theme, layer, im, noon, panes=None):
    """`im` relit by `noon` (the same layer of NOON[theme]); `panes` is a mask of its windows, or None."""
    a = np.array(im).astype(float); rgb, solid = a[..., :3], a[..., 3] > 128
    ref = np.array(noon).astype(float); ref = _lab(ref[..., :3][ref[..., 3] > 128][::7])
    lab = _lab(rgb); src = lab[solid]
    glow = _lit(rgb, theme) if layer != 'far' and panes is None else np.zeros(solid.shape, bool)
    # brightness: rank to rank, so darks stay dark and the picture spans what noon spans
    q = np.linspace(0, 100, 33); L = np.interp(lab[..., 0], np.percentile(src[::7, 0], q) + np.arange(33) * 1e-6, np.percentile(ref[:, 0], q))
    out = lab.copy(); out[..., 0] = lab[..., 0] * 0.25 + L * 0.75
    bands = 6; edges = np.percentile(src[::7, 0], np.linspace(0, 100, bands + 1)); mids = (edges[:-1] + edges[1:]) / 2
    redges = np.percentile(ref[:, 0], np.linspace(0, 100, bands + 1))
    for c in (1, 2):
        sm, rm, k = [], [], []
        for i in range(bands):
            s = src[(src[:, 0] >= edges[i]) & (src[:, 0] <= edges[i + 1])][:, c]; r = ref[(ref[:, 0] >= redges[i]) & (ref[:, 0] <= redges[i + 1])][:, c]
            sm.append(s.mean()); rm.append(r.mean()); k.append(min(1.25, r.std() / max(1, s.std())))
        x = lab[..., 0]
        moved = (lab[..., c] - np.interp(x, mids, sm)) * np.interp(x, mids, k) + np.interp(x, mids, rm)
        out[..., c] = moved * (1 - KEEP[theme]) + lab[..., c] * KEEP[theme]
    res = _rgb(out)
    if panes is not None: glow = panes & solid
    if glow.any():
        v = np.clip((lab[..., 0] - 40) / 55, 0, 1)[..., None]
        res = np.where(glow[..., None], GLASS[0] * (1 - v) + GLASS[1] * v, res)
    return Image.fromarray(np.dstack([np.clip(res, 0, 255), a[..., 3]]).astype('uint8'), 'RGBA')
