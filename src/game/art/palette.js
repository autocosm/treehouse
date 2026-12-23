// Colour helpers, hue-shifted ramps, value noise and ordered dithering for baked art. DOM-free.
// Ported from the sandbox (art_core.js). Milestone: M7.

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, u) => a + (b - a) * u;

/** @param {string} h '#rrggbb' @returns {[number, number, number]} */
export const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/** @returns {string} '#rrggbb' */
export const rgbHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** Pack a colour into the little-endian ABGR word an ImageData Uint32 view uses. */
export function pack(h, a = 255) { const [r, g, b] = typeof h === 'string' ? hexRGB(h) : h; return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0; }
/** @returns {[number, number, number]} */
export const unpack = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
/** Blend two hex colours. */
export function mix(a, b, u) { const A = hexRGB(a), B = hexRGB(b); return rgbHex(lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)); }
/** A darker, violet-tinted version of a packed colour (sel-out outlines). */
export function darkOf(p, k = 0.45, tint = [20, 12, 30]) { const [r, g, b] = unpack(p); return rgbHex(lerp(tint[0], r, k), lerp(tint[1], g, k), lerp(tint[2], b, k)); }

function rgb2hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  }
  return [h, s, l];
}
function hsl2hex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp01(s); l = clamp01(l);
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/**
 * Hue-shifted ramp: shadows drift toward blue-violet, lights toward warm yellow. n tones, base in the middle.
 * @param {string} base @param {number} [n] @param {number} [spread] @returns {string[]}
 */
export function ramp(base, n = 5, spread = 0.11) {
  const [h, s, l] = rgb2hsl(hexRGB(base)), mid = (n - 1) / 2, out = [];
  for (let i = 0; i < n; i++) {
    const k = i - mid, towards = k < 0 ? 250 : 55, dh = ((towards - h + 540) % 360) - 180;
    out.push(hsl2hex(h + dh * Math.min(0.5, Math.abs(k) * 0.12), s * (k < 0 ? 1 + 0.06 * -k : 1 - 0.05 * k), l + k * spread * (k < 0 ? 1 : 0.9)));
  }
  return out;
}

/** Integer hash to 0..1 (deterministic; bake code never uses the global random). */
export function h2(x, y, s = 0) { let n = (x | 0) * 374761393 + (y | 0) * 668265263 + s * 1442695041; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
/** Smooth value noise 0..1. With a period p (lattice cells), the noise wraps in x and y, for tiling textures. */
export function vnoise(x, y, s = 0, p = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const W = (i) => (p ? ((i % p) + p) % p : i);
  const H = (i, j) => h2(W(i), W(j), s);
  return lerp(lerp(H(xi, yi), H(xi + 1, yi), u), lerp(H(xi, yi + 1), H(xi + 1, yi + 1), u), v);
}
/** Fractal noise 0..1 (wraps when given a period, like vnoise). */
export function fbm(x, y, s = 0, oct = 4, p = 0) { let a = 0, w = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { a += w * vnoise(x * f, y * f, s + i * 17, p * f); t += w; w *= 0.5; f *= 2; } return a / t; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** 4x4 ordered-dither threshold. */
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
/** Pick from a ramp with ordered dithering between neighbouring tones (u in 0..1). */
export function dith(rampArr, u, x, y) { const f = clamp01(u) * (rampArr.length - 1), i = Math.floor(f); return rampArr[Math.min(rampArr.length - 1, i + (f - i > bayer(x, y) ? 1 : 0))]; }

/** Shared material ramps (wood, cedar, steel, rust) used by every prop painter. */
const earthy = (r) => r.map((c, i) => (i < 2 ? mix(c, '#3a2a1e', 0.45 - i * 0.2) : c)); // keep wood shadows brown, not red
export const MATERIALS = Object.freeze({
  wood: earthy(ramp('#be8546', 5, 0.105)),
  woodGrey: earthy(ramp('#9a8a76', 5, 0.09)),
  cedar: earthy(ramp('#a8643c', 5, 0.1)),
  steel: ramp('#8a96a4', 5, 0.12),
  rust: ramp('#a85a3a', 5, 0.1),
});
export { clamp01, lerp };
