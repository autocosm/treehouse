// The trees: oaks sized from level decor, the stair tree (a tall tulip poplar, M9) as a repeating
// trunk strip with a root flare and a high canopy, limbs, foreground leaves; and the supports that
// hang off them (boards along a line, the cup hook). Trunks sample the bark texture, canopies are
// stamped from drawn oak-leaf clusters lit from the upper left, both tinted by the theme. Every
// image is baked once and cached. Milestone: M7, M9, art pass 2 (textures, thicker limbs).

import { mix, darkOf, vnoise, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { woodFill, bolt, FRAME } from './bake-props.js';
import { barkAt, barkTint, leafTones, stampLeaves } from './textures.js';
import { createRng } from '../engine.js';

export const STRIP_H = 128;      // px: the trunk strip repeats with the bark texture (256 buffer px)
export const LIMB_THICK = 1.6;   // limbs draw this much thicker than their def's r; the walk line stays
const INK = '#1c100c';
const TIP = 0.35;                // a limb's tip radius, as a share of its root (as entities/limb.js has it)

/** Poplar bark: the theme trunk colour pulled toward grey. */
const poplarTint = (A) => barkTint(mix(A.trunk, '#8a8478', 0.42));
const poplarLeaf = (A) => leafTones(mix(A.leaf, '#6a8a3a', 0.25));
/** Light round a trunk or limb: u is -1 (lit side) .. 1 (shade). */
const round = (u) => (u < -0.86 ? 0.72 : u < -0.25 ? 1.22 : u < 0.2 ? 1.02 : u < 0.62 ? 0.78 : 0.52);

/** Paint one trunk row set: bark wrapped round a width that varies with y. */
function trunk(pb, cx, y0, y1, half, tint, seed, wob = () => 0) {
  const s = pb.s;
  for (let j = Math.round(y0 * s); j < Math.round(y1 * s); j++) {
    const y = j / s, hw = half(y), c = cx + wob(y);
    for (let i = Math.round((c - hw) * s), i0 = i, i1 = Math.round((c + hw) * s); i < i1; i++) {
      const u = (i / s - c) / hw;
      pb.put(i, j, i === i0 || i === i1 - 1 ? INK : barkAt(Math.asin(Math.max(-1, Math.min(1, u))) * hw * 1.15 * s + seed, j, round(u), tint)); // wraps round
    }
  }
}

/** A tapered limb whose top edge runs from (x0, y0 - r0) to (x1, y1 - r1), drawn `LIMB_THICK` thicker downward. */
function barkLimb(pb, x0, y0, x1, y1, r0, r1, tint, seed, thick = LIMB_THICK) {
  const R0 = r0 * thick, R1 = r1 * thick, len = Math.hypot(x1 - x0, y1 - y0), s = pb.s;
  pb.limb(x0, y0 + R0 - r0, x1, y1 + R1 - r1, R0, R1, (v, u) => {
    const a = Math.abs(v), side = x1 > x0 ? v : -v; // v is across the limb; bark runs along it
    return a > 1 - 0.55 / (R0 + (R1 - R0) * u) ? INK : barkAt(side * R0 * s + seed, u * len * s, side < -0.35 ? 1.25 : side < 0.25 ? 1 : 0.68, tint);
  });
}

/** Leaf clusters over a blob list, back to front, brighter toward the upper left. */
function canopyOf(pb, blobs, table, rnd, { cx, cy, rx, ry, each = 210, scale = [0.55, 0.85] }) {
  const C = [];
  for (const [bx, by, br] of blobs) {
    const n = Math.max(4, Math.round((br * br * Math.PI) / each));
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * br; C.push({ x: bx + Math.cos(a) * r, y: by + Math.sin(a) * r * 0.85, n: (rnd() * 8) | 0, s: scale[0] + rnd() * (scale[1] - scale[0]), f: rnd() < 0.5 }); }
  }
  C.sort((a, b) => a.y - b.y); // lower clusters hang in front, in shade
  C.forEach((c, i) => {
    const lit = -(((c.x - cx) / rx) * 0.4 + ((c.y - cy) / ry) * 0.75);
    stampLeaves(pb, c.x, c.y, table, { n: c.n, scale: c.s, flip: c.f, light: Math.max(-0.3, Math.min(0.24, lit * 0.3 + 0.05)) - (i % 3 === 0 ? 0.08 : 0) });
  });
}

/**
 * Bake an oak from its decor def {x, y (ground), trunkW, canopyY, canopyW, canopyH}.
 * @returns {{trunk: HTMLCanvasElement, canopy: HTMLCanvasElement, x: number, y: number}}
 */
export function bakeOak(d, A) {
  return baked(`oak:${A.leaf}:${A.trunk}:${d.x}:${d.y}:${d.canopyY}:${d.canopyW}:${d.canopyH}:${d.trunkW}`, () => {
    const B = d.canopyW / 310, BY = d.canopyH / 170, G = d.y, otop = d.canopyY - 20 * BY, tint = barkTint(A.trunk);
    const ow = Math.ceil(360 * B), top = Math.floor(otop - 70 * BY), oh = G + 6 - top, cx = ow / 2, Y = (y) => y - top;
    const wood = createPixelBuffer(ow, oh), rnd = createRng(d.x | 0).next;
    // limbs reach out under the canopy (and under the decks that hang there)
    const limbs = [[0, otop + 120 * BY, -90 * B, otop + 56 * BY, 10 * B, 5], [0, otop + 110 * BY, 100 * B, otop + 46 * BY, 10 * B, 5],
      [-40 * B, otop + 86 * BY, -120 * B, otop + 70 * BY, 6, 3], [44 * B, otop + 80 * BY, 128 * B, otop + 62 * BY, 6, 3],
      [0, otop + 70 * BY, -14 * B, otop - 10 * BY, 9 * B, 4], [-50 * B, otop + 76 * BY, -64 * B, otop + 20 * BY, 6, 3]];
    limbs.forEach(([x0, y0, x1, y1, r0, r1], i) => barkLimb(wood, cx + x0, Y(y0), cx + x1, Y(y1), r0, r1, tint, i * 37, 1.3));
    const t0 = otop + 40, span = G - t0;
    trunk(wood, cx, Y(t0), Y(G + 3), (yy) => { const v = Math.min(1, (yy + top - t0) / span), root = Math.max(0, (v - 0.8) / 0.2); return (d.trunkW / 2) * (0.84 + 0.18 * v) + root * root * 26 * B; }, tint, d.x, (yy) => (vnoise(yy * 0.05, 2, 11) - 0.5) * 4);
    const kx = cx + d.trunkW * 0.12, ky = Y(otop + 150 * BY); // a knot hole
    wood.disc(kx, ky, 6 * B, (x, y, dx, dy, r) => (r > 0.72 ? barkAt(x * 2, y * 2, dy > 0 ? 1.5 : 0.8, tint) : dy < -0.2 ? '#120a08' : '#2a1810'));
    const blobs = [[0, 20, 70], [-70, 46, 50], [70, 40, 54], [-120, 70, 34], [118, 66, 36], [0, -20, 46], [-40, -6, 40], [44, -4, 42]].map(([bx, by, br]) => [cx + bx * B, Y(otop + by * BY), br * (B + BY) * 0.5 * 0.94]);
    const lo = Math.ceil(Math.max(...blobs.map((b) => b[1] + b[2])) + 40), canopy = createPixelBuffer(ow, Math.min(oh, lo)); // the canopy image stops where the leaves do
    canopyOf(canopy, blobs, leafTones(A.leaf), rnd, { cx, cy: Y(otop + 30 * BY), rx: 170 * B, ry: 110 * BY });
    return { trunk: wood.canvas(), canopy: canopy.canvas(), x: Math.round(d.x - cx), y: top };
  });
}

/**
 * Bake the stair tree from its decor def {x (trunk centre), y (ground), trunkW, canopyY (lowest leaves)}.
 * @returns {{strip: HTMLCanvasElement, base: HTMLCanvasElement, canopy: HTMLCanvasElement, sx: number, bx: number, by: number, cx: number, cy: number}}
 *   sx: strip left in world x; (bx, by) root flare top-left; (cx, cy) canopy top-left
 */
export function bakePoplar(d, A) {
  return baked(`poplar:${A.trunk}:${A.leaf}:${d.x}:${d.y}:${d.trunkW}:${d.canopyY}`, () => {
    const tint = poplarTint(A), w = d.trunkW, strip = createPixelBuffer(w, STRIP_H);
    trunk(strip, w / 2, 0, STRIP_H, () => w / 2, tint, 0);
    const bh = 56, bw = w + 56, base = createPixelBuffer(bw, bh + 4), mid = bw / 2, off = (STRIP_H - bh) % STRIP_H; // the flare picks the strip's bark up in phase
    const flare = createPixelBuffer(bw, STRIP_H + 4);
    trunk(flare, mid, off, STRIP_H + 3, (y) => w / 2 + Math.pow(Math.max(0, (y - off) / bh - 0.35) / 0.65, 2) * 24, tint, 0);
    for (let j = 0; j < base.H; j++) for (let i = 0; i < base.W; i++) base.d[j * base.W + i] = flare.d[(j + off * 2) * flare.W + i];
    // high canopy: only its lower fringe shows when Luke is high up; the rest is above the level
    const cw = 320, ch = 210, canopy = createPixelBuffer(cw, ch), cy = ch * 0.42, rnd = createRng(d.x | 0).next;
    canopyOf(canopy, [[cw / 2, cy, 66], [cw / 2 - 66, cy + 6, 50], [cw / 2 + 66, cy + 4, 52], [cw / 2 - 26, cy + 40, 44], [cw / 2 + 34, cy + 42, 42], [cw / 2, cy - 34, 44]], poplarLeaf(A), rnd, { cx: cw / 2, cy, rx: 140, ry: 92 });
    return { strip: strip.canvas(), base: base.canvas(), canopy: canopy.canvas(),
      sx: Math.round(d.x - w / 2), bx: Math.round(d.x - mid), by: d.y - bh, cx: Math.round(d.x - cw / 2), cy: Math.round(d.canopyY - ch * 0.9) };
  });
}

/**
 * Bake a limb from its decor def {x0, y0 (at the trunk), x1, y1 (tip), r}, with leaves at the tip
 * (bare twigs on a dead one). Its top edge is the walk line of a live limb (entities/limb.js).
 * @returns {{img: HTMLCanvasElement, x: number, y: number}}
 */
export function bakeLimb(d, A) {
  return baked(`limb:${A.trunk}:${A.leaf}:${d.x0}:${d.y0}:${d.x1}:${d.y1}:${d.r}:${d.state}`, () => {
    const pad = 34, x = Math.min(d.x0, d.x1) - pad, y = Math.min(d.y0, d.y1) - pad, r = d.r ?? 6, dir = Math.sign(d.x1 - d.x0) || 1;
    const pb = createPixelBuffer(Math.abs(d.x1 - d.x0) + pad * 2, Math.abs(d.y1 - d.y0) + pad * 2), tint = poplarTint(A), tip = Math.max(1.5, r * TIP);
    const at = (u) => [d.x0 + (d.x1 - d.x0) * u - x, d.y0 + (d.y1 - d.y0) * u - y], rnd = createRng((d.x1 * 31 + d.y1) | 0).next;
    for (const u of [0.55, 0.78]) { const [px, py] = at(u), up = u > 0.6 ? -1 : 1; barkLimb(pb, px, py + 3, px + dir * (16 + rnd() * 8), py + up * (10 + rnd() * 6), r * 0.35, 1, tint, u * 90, 1.2); } // side twigs
    barkLimb(pb, ...at(0), ...at(1), r, tip, tint, d.x1 | 0);
    if (d.state !== 'dead') {
      const T = poplarLeaf(A);
      for (let i = 0; i < 6; i++) { const [px, py] = at(0.9 + rnd() * 0.12); stampLeaves(pb, px + (rnd() - 0.4) * 22 * dir, py + 6 + (rnd() - 0.3) * 18, T, { n: (rnd() * 8) | 0, scale: 0.4 + rnd() * 0.25, flip: rnd() < 0.5, light: 0.05 - i * 0.03 }); }
    }
    return { img: pb.canvas(), x: Math.round(x), y: Math.round(y) };
  });
}

/** Foreground leaf clusters (in front of everything, parallax 1.2), darker than the canopy. */
export function bakeBushes(A, count = 3) {
  return Array.from({ length: count }, (_, i) => baked(`bush:${A.fg}:${A.leaf}:${i}`, () => {
    const rnd = createRng(99 + i * 7).next, w = 170, h = 76, pb = createPixelBuffer(w, h), T = leafTones(mix(A.leaf, A.fg, 0.45));
    for (let k = 0; k < 11; k++) stampLeaves(pb, 26 + (k % 6) * 23 + rnd() * 12, h - 34 + rnd() * 12 - (k < 6 ? 8 : 0), T, { n: (rnd() * 8) | 0, scale: 0.6 + rnd() * 0.25, flip: rnd() < 0.5, light: k < 6 ? -0.08 : -0.22 });
    return pb.canvas();
  }));
}

/** Board thickness per support kind (px). */
export const SUPPORT_TH = { post: 10, ledger: 10, brace: 8, knee: 7 };

/** A framing timber `len` px long and `th` thick, bolted at each end; drawn rotated along a support's line. */
export function boardImg(len, th, k = 0) {
  return baked(`board:${len}:${th}:${k}`, () => {
    const pb = createPixelBuffer(len, th);
    woodFill(pb, 0, 0, len, th, k ? FRAME : FRAME.map((c) => mix(c, MATERIALS.wood[2], 0.25)), len + k * 7);
    if (len > 16) { bolt(pb, 5, th / 2); bolt(pb, len - 5, th / 2); }
    return pb.canvas();
  });
}

/** A steel cup hook (screwed into a trunk) and a gutter bracket, for hanging string lights. */
export function hookImg() {
  return baked('cuphook', () => {
    const pb = createPixelBuffer(9, 11), S = MATERIALS.steel;
    pb.line(1, 2, 4, 2, S[2]); pb.line(5, 2, 5, 7, S[3]); pb.line(2, 8, 4, 8, S[2]); pb.set(1, 7, S[3]);
    pb.outline((p) => darkOf(p, 0.35));
    return pb.canvas();
  });
}
