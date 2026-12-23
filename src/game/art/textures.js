// Material textures for the art painters: wood grain at several board heights, bark and oak leaf
// clusters (assets/textures/, made by tools/art/sprites/). They hold light levels; the painters lay
// a theme's colours over them, so one texture serves every level. Pixels are read once at load, never
// during play. If they don't load, `ready()` stays false and the scenes draw the greybox.
// Milestone: art pass 2.

import { hexRGB, ramp, mix } from './palette.js';

let wood = null, bark = null, leaves = null;

/** Load the textures once. @param {ReturnType<import('../engine.js').createLoader>} assets */
export async function loadTextures(assets) {
  if (ready()) return;
  const def = await assets.json('tex:def', 'assets/textures/textures.json');
  if (!def) return;
  const [w, b, l] = await Promise.all(['wood', 'bark', 'leaves'].map((n) => assets.image(`tex:${n}`, `assets/textures/${n}.png`)));
  if (w.width !== def.wood.width) return; // a missing file loads as a small fallback box
  const W = pixels(w);
  wood = { w: W.w, rows: def.wood.rows, lum: normalised(W, def.wood.rows) };
  bark = pixels(b);
  leaves = { ...pixels(l), cw: def.leaves.cell[0], ch: def.leaves.cell[1], cols: def.leaves.cols, count: def.leaves.count };
}
export const ready = () => !!(wood && bark && leaves);

function pixels(img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
}

/** Light 0..1 per pixel, stretched per wood kind so every kind spans the same range. */
function normalised(P, rows) {
  const out = new Float32Array(P.w * P.h);
  for (const [y, h] of Object.values(rows)) {
    const v = [];
    for (let i = y * P.w; i < (y + h) * P.w; i++) v.push(P.d[i * 4]);
    const s = [...v].sort((a, b) => a - b), lo = s[(s.length * 0.02) | 0], hi = s[(s.length * 0.98) | 0];
    v.forEach((q, i) => { out[y * P.w + i] = Math.max(0, Math.min(1, (q - lo) / (hi - lo || 1))); });
  }
  return out;
}

const HEIGHTS = [6, 8, 10, 14, 20, 28];
/**
 * A sampler of wood light for a board `th` buffer pixels thick.
 * @param {'pine'|'knotty'|'oak'|'weathered'} kind
 * @returns {(i: number, j: number) => number} light 0..1 at i along, j across (buffer pixels)
 */
export function woodLight(kind, th) {
  const h = HEIGHTS.find((k) => k >= th) ?? 28, [y, rows] = wood.rows[`${kind}:${h}`], W = wood.w, L = wood.lum;
  return (i, j) => {
    let u = Math.floor(i) % (W * 2); if (u < 0) u += W * 2; if (u >= W) u = W * 2 - 1 - u; // mirrored, so it never seams
    return L[(y + Math.min(rows - 1, Math.floor(((j + 0.5) * rows) / th))) * W + u];
  };
}

const tones = new Map();
/** 64 steps through a colour ramp, packed for a pixel buffer. */
export function toneTable(rampArr) {
  const key = rampArr.join();
  let t = tones.get(key);
  if (!t) {
    const C = rampArr.map(hexRGB), n = C.length - 1;
    t = new Uint32Array(64);
    for (let k = 0; k < 64; k++) {
      const f = (k / 63) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, [r, g, b] = C[i].map((v, q) => Math.round(v + (C[i + 1][q] - v) * u));
      t[k] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
    tones.set(key, t);
  }
  return t;
}
/** Colour at light v (0..1, clamped) in a tone table. */
export const tone = (table, v) => table[v <= 0 ? 0 : v >= 1 ? 63 : (v * 63) | 0];

/**
 * Bark at buffer pixel (i, j) with a light multiplier, tinted to a trunk colour. Tiles every 256.
 * @param {number[]} tint r, g, b multipliers (see barkTint)
 */
export function barkAt(i, j, light, tint) {
  const p = ((Math.floor(j) & 255) * 256 + (Math.floor(i) & 255)) * 4, d = bark.d, q = (k) => Math.max(0, Math.min(255, d[p + k] * light * tint[k])) | 0;
  return ((255 << 24) | (q(2) << 16) | (q(1) << 8) | q(0)) >>> 0;
}
/** Multipliers that turn the brown bark texture into the trunk colour `hex`. */
export function barkTint(hex) { const [r, g, b] = hexRGB(hex); return [r / 92, g / 62, b / 38]; }

/** Leaf colours from deep shade to sunlit, richer than a plain ramp. */
export const leafTones = (hex) => { const R = ramp(hex, 5, 0.1); return toneTable([mix(R[0], '#0c1a20', 0.45), R[0], R[1], R[2], R[3], mix(R[4], '#f0e070', 0.12)]); };

/**
 * Stamp a leaf cluster centred on (cx, cy) in game pixels.
 * @param {import('./pixelbuffer.js').PixelBuffer} pb @param {Uint32Array} table leafTones
 * @param {{n: number, scale?: number, light?: number, flip?: boolean}} o n picks the cluster; light shifts it
 */
export function stampLeaves(pb, cx, cy, table, { n, scale = 1, light = 0, flip = false }) {
  const L = leaves, k = n % L.count, ox = (k % L.cols) * L.cw, oy = Math.floor(k / L.cols) * L.ch;
  const w = Math.round(L.cw * scale), h = Math.round(L.ch * scale), x0 = Math.round(cx * pb.s - w / 2), y0 = Math.round(cy * pb.s - h / 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = Math.floor((flip ? w - 1 - i : i) / scale), v = Math.floor(j / scale), p = ((oy + v) * L.w + ox + u) * 4;
    if (L.d[p + 3] < 128) continue;
    pb.put(x0 + i, y0 + j, tone(table, (L.d[p] / 255 - 0.08) * 1.55 + light));
  }
}
