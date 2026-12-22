// Procedural art for the trees that hold the treehouse up (M9): the stair tree (a tall tulip poplar)
// as a repeating trunk strip that runs above the top of the level, its root flare, a high canopy that
// sits mostly out of frame, dormant limbs, and the supports (posts, ledgers, braces, knee braces,
// cup hooks) as wood boards drawn along their line. Every image is baked once and cached.
// Milestone: M9.

import { ramp, mix, pack, darkOf, vnoise, h2, bayer, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { woodFill, nail } from './bake-props.js';
import { createRng } from '../engine.js';

const clampI = (v, a, b) => Math.max(a, Math.min(b, v));
export const STRIP_H = 64; // the trunk strip repeats every STRIP_H px (art only)

/** Poplar bark: the theme trunk colour pulled toward grey, lit from the left. */
const barkRamp = (A) => ramp(mix(A.trunk, '#8a8478', 0.45), 5, 0.08);

/**
 * Bake the stair tree from its decor def {x (trunk centre), y (ground), trunkW, canopyY (lowest leaves)}.
 * @param {{x:number, y:number, trunkW:number, canopyY:number}} d @param {{trunk:string, leaf:string}} A
 * @returns {{strip: HTMLCanvasElement, base: HTMLCanvasElement, canopy: HTMLCanvasElement, sx: number, bx: number, by: number, cx: number, cy: number}}
 *   sx: strip left in world x; (bx, by) root flare top-left; (cx, cy) canopy top-left
 */
export function bakePoplar(d, A) {
  return baked(`poplar:${A.trunk}:${A.leaf}:${d.x}:${d.y}:${d.trunkW}:${d.canopyY}`, () => {
    const TR = barkRamp(A), w = d.trunkW, strip = createPixelBuffer(w, STRIP_H);
    // interlacing vertical furrows (tulip poplar bark), periodic in y so the strip tiles
    for (let y = 0; y < STRIP_H; y++) for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w * 2 - 1, n = vnoise(x * 0.34, y / 8, 21, 8), f = vnoise(x * 0.9, y / 16, 5, 4);
      let t = u < -0.55 ? 3 : u < 0.2 ? 2 : u < 0.7 ? 1 : 0;
      if (n < 0.3 || f < 0.18) t -= 1; else if (n > 0.78 && u < 0.4) t += 1;
      if (u > 0.88 || u < -0.94) t = Math.min(t, 0);
      strip.set(x, y, TR[clampI(t, 0, 4)]);
    }
    // root flare: the strip widens into roots at the ground
    const bh = 40, bw = w + 56, base = createPixelBuffer(bw, bh + 4), mid = bw / 2;
    for (let y = 0; y < bh + 4; y++) {
      const v = y / bh, half = w / 2 + Math.pow(Math.max(0, v - 0.35) / 0.65, 2) * 26;
      for (let x = -half; x <= half; x++) {
        const u = x / half, n = vnoise((mid + x) * 0.3, y * 0.12, 9);
        let t = u < -0.55 ? 3 : u < 0.2 ? 2 : u < 0.7 ? 1 : 0;
        if (n < 0.3) t -= 1;
        if (y > bh - 2 && bayer(x | 0, y) < 0.5) t = 0;
        base.set(mid + x, y, TR[clampI(t, 0, 4)]);
      }
    }
    // high canopy: only its lower fringe shows when Luke is high up; the rest is above the level
    const LF = ramp(mix(A.leaf, '#6a8a3a', 0.25), 5, 0.085), rnd = createRng(d.x | 0).next;
    const cw = 300, ch = 200, canopy = createPixelBuffer(cw, ch), ccx = cw / 2;
    const clumps = [];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()), x = ccx + Math.cos(a) * r * 128, y = ch * 0.42 + Math.sin(a) * r * 92;
      clumps.push({ x, y, r: 5 + rnd() * 6, s: (rnd() * 1000) | 0 });
    }
    clumps.sort((a, b) => a.y - b.y);
    for (const k of clumps) canopy.disc(k.x, k.y, k.r + 2, (x, y, dx, dy) => {
      const rr = 0.74 + 0.26 * vnoise(Math.atan2(dy, dx) * 2.6 + k.s, k.s, 5), dd = (Math.hypot(dx, dy) * (k.r + 2)) / k.r;
      if (dd > rr) return null;
      const lit = -(dx * 0.55 + dy * 0.83), below = (k.y - ch * 0.42) / 92;
      let t = 2 + (lit > 0.42 ? 1 : lit < -0.3 ? -1 : 0) - (below > 0.4 ? 1 : 0);
      if (h2(x, y, k.s) < 0.08) t += 1;
      return LF[clampI(t, 0, 4)];
    });
    canopy.outline((p) => darkOf(p, 0.6, [20, 30, 20]), true);
    return { strip: strip.canvas(), base: base.canvas(), canopy: canopy.canvas(),
      sx: Math.round(d.x - w / 2), bx: Math.round(d.x - mid), by: d.y - bh, cx: Math.round(d.x - ccx), cy: Math.round(d.canopyY - ch * 0.9) };
  });
}

/**
 * Bake a limb from its decor def {x0, y0 (at the trunk), x1, y1 (tip), r} with a leaf tuft at the tip.
 * Dormant limbs are art only; later phases make them surfaces.
 * @returns {{img: HTMLCanvasElement, x: number, y: number}}
 */
export function bakeLimb(d, A) {
  return baked(`limb:${A.trunk}:${A.leaf}:${d.x0}:${d.y0}:${d.x1}:${d.y1}:${d.r}`, () => {
    const pad = 22, x = Math.min(d.x0, d.x1) - pad, y = Math.min(d.y0, d.y1) - pad;
    const pb = createPixelBuffer(Math.abs(d.x1 - d.x0) + pad * 2, Math.abs(d.y1 - d.y0) + pad * 2), TR = barkRamp(A);
    const LF = ramp(mix(A.leaf, '#6a8a3a', 0.25), 5, 0.085), r = d.r ?? 6;
    pb.limb(d.x0 - x, d.y0 - y, d.x1 - x, d.y1 - y, r, Math.max(1.5, r * 0.35), (u, v, px, py) => {
      let t = u < -0.3 ? 3 : u > 0.45 ? 1 : 2; if (vnoise(px * 0.3, py * 0.3, 4) < 0.25) t--; return TR[clampI(t, 0, 4)];
    });
    const rnd = createRng((d.x1 * 31 + d.y1) | 0).next;
    for (let i = 0; i < 9; i++) {
      const cx = d.x1 - x + (rnd() - 0.5) * 26, cy = d.y1 - y + (rnd() - 0.6) * 16, s = (rnd() * 999) | 0;
      pb.disc(cx, cy, 4 + rnd() * 4, (px, py, dx, dy) => LF[clampI(2 + (-(dx * 0.55 + dy * 0.83) > 0.4 ? 1 : 0) - (dy > 0.4 ? 1 : 0) + (h2(px, py, s) < 0.1 ? 1 : 0), 0, 4)]);
    }
    pb.outline((p) => darkOf(p, 0.55, [20, 26, 20]), true);
    return { img: pb.canvas(), x: Math.round(x), y: Math.round(y) };
  });
}

/** Board thickness per support kind (px). */
export const SUPPORT_TH = { post: 6, ledger: 6, brace: 4, knee: 4 };

/**
 * A wood board `len` px long and `th` thick with grain along its length and a nail at each end.
 * Drawn rotated along a support's line (draw-world.js).
 */
export function boardImg(len, th, k = 0) {
  return baked(`board:${len}:${th}:${k}`, () => {
    const pb = createPixelBuffer(len, th + 1), dark = MATERIALS.wood.map((c) => mix(c, '#3a2418', 0.22 + 0.06 * k));
    woodFill(pb, 0, 0, len, th, dark, len + k * 7);
    pb.rect(0, 0, 1, th, darkOf(pb.get(1, 1), 0.5)); pb.rect(len - 1, 0, 1, th, darkOf(pb.get(1, 1), 0.5));
    if (len > 10) { nail(pb, 3, (th / 2) | 0); nail(pb, len - 5, (th / 2) | 0); }
    pb.rect(1, th, len - 2, 1, pack('#000000', 60));
    return pb.canvas();
  });
}

/** A steel cup hook (screwed into a trunk) and a gutter bracket, for hanging string lights. */
export function hookImg() {
  return baked('cuphook', () => {
    const pb = createPixelBuffer(7, 9), S = MATERIALS.steel;
    pb.rect(0, 1, 3, 2, S[1]); pb.rect(3, 1, 2, 6, S[3]); pb.set(4, 7, S[2]); pb.rect(1, 7, 3, 1, S[2]); pb.set(1, 6, S[3]); pb.set(5, 1, S[4]);
    return pb.canvas();
  });
}
