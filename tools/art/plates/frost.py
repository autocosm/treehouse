"""First frost, made from the late autumn pictures: the glow drained out, white on whatever faces up."""
import numpy as np
from PIL import Image, ImageFilter

RIME = np.array([226, 236, 246.0])
# raw px of late autumn pictures: (x0, y0, x1, y1) of the street's roofs, and the row its lawn starts at
ROOFS = [(84, 388, 342, 462), (532, 380, 806, 462), (1004, 388, 1272, 464), (1462, 394, 1712, 466)]
LAWN = {'near': 684}
DUST = {'far': 0.55, 'town': 0.25, 'near': 0.12}  # how white the open ground gets


def frosted(layer, im):
    """A frosty copy of a land picture."""
    a = np.array(im).astype(float); rgb, alpha = a[..., :3], a[..., 3] > 128
    lum = rgb @ [0.3, 0.59, 0.11]
    out = rgb * 0.66 + lum[..., None] * 0.34                              # most of the orange goes
    out = (out / 255) ** 0.76 * 255 * np.array([0.92, 1.0, 1.10])          # and a cold, higher sun comes in
    # rime: the upper edges of shapes, found where a pixel is lighter than what lies a few rows above it
    soft = np.array(Image.fromarray(np.where(alpha, lum, 0).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float)
    k = np.clip((lum - 45) / 110, 0, 1) * DUST[layer]
    k[4:] = np.maximum(k[4:], np.clip((soft[4:] - soft[:-4] - 5) / 38, 0, 1) * 0.66)
    if layer != 'far':
        sky = np.zeros(lum.shape, bool)
        for d in range(1, 6): sky[d:] |= ~alpha[:-d]                       # right under open sky
        k = np.maximum(k, sky * 0.55)
    if layer == 'near':
        for x0, y0, x1, y1 in ROOFS:
            v, red = lum[y0:y1, x0:x1], rgb[y0:y1, x0:x1, 0] - rgb[y0:y1, x0:x1, 2]
            fall = np.linspace(0.62, 0.30, y1 - y0)[:, None]               # thickest at the ridge
            k[y0:y1, x0:x1] = np.maximum(k[y0:y1, x0:x1], np.where((v < 105) & (red < 75), fall + np.clip((v - 45) / 200, -0.15, 0.2), 0))
        k[LAWN['near']:] = np.maximum(k[LAWN['near']:], 0.36 + np.clip((lum[LAWN['near']:] - 50) / 160, -0.1, 0.36))
    out = out * (1 - k[..., None]) + RIME * k[..., None]
    return Image.fromarray(np.dstack([np.clip(out, 0, 255), a[..., 3]]).astype('uint8'), 'RGBA')


def cold_sky(im):
    """A clear cold day from the autumn sky: paler blue, its warm clouds turned white."""
    a = np.array(im.convert('RGB')).astype(float); lum = a @ [0.3, 0.59, 0.11]
    warm = np.clip((a[..., 0] - a[..., 2] + 30) / 70, 0, 1)[..., None]
    white = np.clip(lum[..., None] * 0.55 + 118, 0, 252) * np.array([0.97, 0.99, 1.02])
    blue = a * 0.72 + lum[..., None] * 0.13 + np.array([30, 38, 42])
    return Image.fromarray(np.clip(blue * (1 - warm) + white * warm, 0, 255).astype('uint8'))
