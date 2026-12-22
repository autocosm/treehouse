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

/**
 * @param {number} w @param {number} h
 */
export function createPixelBuffer(w, h) { return new PixelBuffer(w, h); }

export class PixelBuffer {
  constructor(w, h) { this.w = w | 0; this.h = h | 0; this.d = new Uint32Array(this.w * this.h); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = typeof c === 'string' ? pack(c) : c; }
  get(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  has(x, y) { return (this.get(x, y) >>> 24) > 0; }
  rect(x, y, w, h, c) {
    const p = typeof c === 'string' ? pack(c) : c;
    for (let j = Math.max(0, y | 0); j < Math.min(this.h, (y + h) | 0); j++) for (let i = Math.max(0, x | 0); i < Math.min(this.w, (x + w) | 0); i++) this.d[j * this.w + i] = p;
  }
  /** Fill a box with a per-pixel colour function (null leaves the pixel). */
  fill(x0, y0, x1, y1, fn) {
    for (let y = Math.max(0, y0 | 0); y < Math.min(this.h, y1 | 0); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(this.w, x1 | 0); x++) { const c = fn(x, y); if (c != null) this.set(x, y, c); }
  }
  disc(cx, cy, r, fn) {
    this.fill(cx - r - 1, cy - r - 1, cx + r + 2, cy + r + 2, (x, y) => {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
      return d <= r ? (typeof fn === 'string' ? fn : fn(x, y, dx / r, dy / r, d / r)) : null;
    });
  }
  poly(pts, fn) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; if ((y0 <= cy && cy < y1) || (y1 <= cy && cy < y0)) xs.push(x0 + ((cy - y0) / (y1 - y0)) * (x1 - x0)); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) { const c = typeof fn === 'string' ? fn : fn(x, y); if (c != null) this.set(x, y, c); }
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
      const px = x + 0.5 - ax, py = y + 0.5 - ay, u = clamp01((px * vx + py * vy) / L3), cx = px - u * vx, cy = py - u * vy, d = Math.hypot(cx, cy), r = lerp(r0, r1, u);
      return d <= r ? fn((cx * nx + cy * ny) / r, u, x, y) : null;
    });
  }
  /** 1px outline around everything opaque; col is a colour or a function of the neighbour's packed colour. */
  outline(col, onlyBelow = false) {
    const o = new Uint32Array(this.d), w = this.w, p = typeof col === 'string' ? pack(col) : null;
    const dirs = onlyBelow ? [[0, -1]] : [[0, -1], [-1, 0], [1, 0], [0, 1]];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) {
      if (this.d[y * w + x] >>> 24) continue;
      const n = dirs.find(([dx, dy]) => this.has(x + dx, y + dy));
      if (n) o[y * w + x] = p !== null ? p : pack(col(this.get(x + n[0], y + n[1])));
    }
    this.d = o;
    return this;
  }
  /** Count of opaque pixels (tests). */
  opaque() { let n = 0; for (const v of this.d) if (v >>> 24) n++; return n; }
  /** @returns {HTMLCanvasElement} */
  canvas() {
    const c = document.createElement('canvas');
    c.width = this.w; c.height = this.h;
    const cx = c.getContext('2d'), id = cx.createImageData(this.w, this.h);
    new Uint32Array(id.data.buffer).set(this.d);
    cx.putImageData(id, 0, 0);
    return c;
  }
}
