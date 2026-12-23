// Typed-array pixel buffer for baking procedural art once at load (no getImageData during play),
// plus a keyed bake cache. Ported from the sandbox PB class. Only canvas() needs a DOM. Milestone: M7.

import { pack, clamp01, lerp } from './palette.js';

// Keys must name everything the result depends on, position included: the cache outlives a level, and
// a taller level draws the same house or tree lower (Mike, 2026-12-22: a house baked in Level 1 drew
// 320 px too high in Level 5).
const cache = new Map();
let bakeMs = 0;
/** Bake once per key; later calls return the same canvas. */
export function baked(key, fn) {
  let v = cache.get(key);
  if (!v) { const t0 = globalThis.performance?.now() ?? 0; v = fn(); bakeMs += (globalThis.performance?.now() ?? 0) - t0; cache.set(key, v); }
  return v;
}
/** Total bake time so far, in ms (debug overlay). */
export const bakeStats = () => ({ ms: bakeMs, count: cache.size });

/** Canvas pixels per game pixel in baked art. The screen buffer uses the same (tunables VIEW.density). */
export const DENSITY = 2;

/**
 * A buffer w x h game pixels in size, holding `density` pixels per game pixel each way.
 * @param {number} w @param {number} h @param {number} [density]
 */
export function createPixelBuffer(w, h, density = DENSITY) { return new PixelBuffer(w, h, density); }

/**
 * Painters work in game pixels. Shapes (fill, disc, poly, limb, rect) rasterise at full density, and
 * their colour callbacks get fractional game coordinates; set() and line() paint one game pixel as a
 * block; put() writes a single buffer pixel.
 */
export class PixelBuffer {
  constructor(w, h, density = DENSITY) { this.s = density; this.w = w | 0; this.h = h | 0; this.W = this.w * density; this.H = this.h * density; this.d = new Uint32Array(this.W * this.H); }
  /** One buffer pixel, in buffer coordinates. */
  put(i, j, c) { if (i >= 0 && j >= 0 && i < this.W && j < this.H) this.d[(j | 0) * this.W + (i | 0)] = typeof c === 'string' ? pack(c) : c; }
  set(x, y, c) {
    const s = this.s, p = typeof c === 'string' ? pack(c) : c, i0 = Math.floor(x) * s, j0 = Math.floor(y) * s;
    for (let j = j0; j < j0 + s; j++) for (let i = i0; i < i0 + s; i++) this.put(i, j, p);
  }
  get(x, y) { const i = Math.floor(x * this.s), j = Math.floor(y * this.s); return i >= 0 && j >= 0 && i < this.W && j < this.H ? this.d[j * this.W + i] : 0; }
  has(x, y) { return (this.get(x, y) >>> 24) > 0; }
  rect(x, y, w, h, c) {
    const s = this.s, p = typeof c === 'string' ? pack(c) : c;
    for (let j = Math.max(0, Math.round(y * s)); j < Math.min(this.H, Math.round((y + h) * s)); j++) for (let i = Math.max(0, Math.round(x * s)); i < Math.min(this.W, Math.round((x + w) * s)); i++) this.d[j * this.W + i] = p;
  }
  /** Fill a box with a per-pixel colour function (null leaves the pixel). */
  fill(x0, y0, x1, y1, fn) {
    const s = this.s;
    for (let j = Math.max(0, Math.floor(y0) * s); j < Math.min(this.H, Math.floor(y1) * s); j++) for (let i = Math.max(0, Math.floor(x0) * s); i < Math.min(this.W, Math.floor(x1) * s); i++) { const c = fn(i / s, j / s); if (c != null) this.put(i, j, c); }
  }
  disc(cx, cy, r, fn) {
    const o = 0.5 / this.s;
    this.fill(cx - r - 1, cy - r - 1, cx + r + 2, cy + r + 2, (x, y) => {
      const dx = x + o - cx, dy = y + o - cy, d = Math.hypot(dx, dy);
      return d <= r ? (typeof fn === 'string' ? fn : fn(x, y, dx / r, dy / r, d / r)) : null;
    });
  }
  poly(pts, fn) {
    const s = this.s, P = pts.map(([x, y]) => [x * s, y * s]), ys = P.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0; i < P.length; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length]; if ((y0 <= cy && cy < y1) || (y1 <= cy && cy < y0)) xs.push(x0 + ((cy - y0) / (y1 - y0)) * (x1 - x0)); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) { const c = typeof fn === 'string' ? fn : fn(x / s, y / s); if (c != null) this.put(x, y, c); }
    }
  }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (let guard = 0; guard < 10000; guard++) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  /** Thick tapered stroke, shaded across its width by fn(u across -1..1, v along 0..1, x, y). */
  limb(ax, ay, bx, by, r0, r1, fn) {
    const m = Math.max(r0, r1), vx = bx - ax, vy = by - ay, L3 = vx * vx + vy * vy || 1e-6, len = Math.sqrt(L3), nx = -vy / len, ny = vx / len;
    this.fill(Math.min(ax, bx) - m - 1, Math.min(ay, by) - m - 1, Math.max(ax, bx) + m + 2, Math.max(ay, by) + m + 2, (x, y) => {
      const o = 0.5 / this.s, px = x + o - ax, py = y + o - ay, u = clamp01((px * vx + py * vy) / L3), cx = px - u * vx, cy = py - u * vy, d = Math.hypot(cx, cy), r = lerp(r0, r1, u);
      return d <= r ? fn((cx * nx + cy * ny) / r, u, x, y) : null;
    });
  }
  /** Outline one buffer pixel wide around everything opaque; col is a colour or a function of the neighbour's packed colour. */
  outline(col, onlyBelow = false) {
    const o = new Uint32Array(this.d), d = this.d, W = this.W, H = this.H, p = typeof col === 'string' ? pack(col) : null;
    const at = (i, j) => (i >= 0 && j >= 0 && i < W && j < H ? d[j * W + i] : 0);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (d[j * W + i] >>> 24) continue;
      const n = at(i, j - 1) || (onlyBelow ? 0 : at(i - 1, j) || at(i + 1, j) || at(i, j + 1));
      if (n >>> 24) o[j * W + i] = p !== null ? p : pack(col(n));
    }
    this.d = o;
    return this;
  }
  /** Opaque area in game pixels (tests). */
  opaque() { let n = 0; for (const v of this.d) if (v >>> 24) n++; return n / (this.s * this.s); }
  /** @returns {HTMLCanvasElement & {density: number}} */
  canvas() {
    const c = document.createElement('canvas');
    c.width = this.W; c.height = this.H; c.density = this.s;
    const cx = c.getContext('2d'), id = cx.createImageData(this.W, this.H);
    new Uint32Array(id.data.buffer).set(this.d);
    cx.putImageData(id, 0, 0);
    return c;
  }
}
