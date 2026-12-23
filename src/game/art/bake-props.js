// Everything Luke builds with or climbs on, painted from the wood textures: boards, beams, planks,
// lumber piles, stair flights, bridge planks, crates of framing. The grain comes from textures.js,
// the colour from the material ramps. Every piece is baked once and cached. Items, creatures and
// buildings are drawn sprites (sprites.js). Milestone: M7, art pass 2 (textures, thicker lumber).

import { ramp, mix, pack, unpack, MATERIALS } from './palette.js';
import { createPixelBuffer, baked, DENSITY } from './pixelbuffer.js';
import { woodLight, toneTable, tone } from './textures.js';

const { wood: WOOD, woodGrey: WOODG, steel: STEEL } = MATERIALS;
export const PLANK = ramp('#d6a662', 5, 0.095);
/** Framing under the flooring: the same lumber in shade. */
export const FRAME = WOOD.map((c) => mix(c, '#4a2a1c', 0.24));
export const EDGE = '#22120e'; // ink line round lumber

/** Which texture suits a ramp: grey boards are weathered, the rest alternate between two pines. */
const kindOf = (rmp, seed) => { const [r, , b] = unpack(pack(rmp[2])); return r - b < 40 ? 'weathered' : r < 110 ? 'oak' : (Math.abs(seed | 0) % 2 ? 'knotty' : 'pine'); };

/**
 * A board: grain along its length, a lit top edge, a shaded underside, an ink line all round.
 * @param {import('./pixelbuffer.js').PixelBuffer} pb
 * @param {number} dmg 0..1 darkens and splits it
 * @param {{ink?: boolean, shift?: number}} [o] ink: draw the outline; shift: slides the grain (game px)
 */
export function woodFill(pb, x0, y0, w, h, rmp, seed, dmg = 0, vertical = false, { ink = true, shift = 0 } = {}) {
  const s = pb.s, len = Math.round((vertical ? h : w) * s), th = Math.round((vertical ? w : h) * s);
  const X0 = Math.round(x0 * s), Y0 = Math.round(y0 * s), T = toneTable(rmp), L = woodLight(kindOf(rmp, seed), th), slide = Math.floor(seed * 97 + shift * s), dark = pack(EDGE);
  for (let j = 0; j < th; j++) for (let i = 0; i < len; i++) {
    const edge = ink && (j === 0 || j === th - 1 || i === 0 || i === len - 1);
    const v = 0.14 + L(i + slide, j) * 0.62 + bevel(j, th, vertical) - (dmg > 0.45 ? 0.18 : 0);
    const c = edge ? dark : tone(T, v);
    if (vertical) pb.put(X0 + j, Y0 + i, c); else pb.put(X0 + i, Y0 + j, c);
  }
  if (dmg > 0.3) for (let k = 18; k < len - 12; k += 58) for (let j = 1; j < th - 1; j++) { const q = k + ((j * 3) % 5); if (vertical) pb.put(X0 + j, Y0 + q, dark); else pb.put(X0 + q, Y0 + j, dark); }
}
/** Light across a board: a bright arris on top (or the left), shade under it. */
const bevel = (j, th, vertical) => { const k = vertical ? 0.7 : 1; return j <= 1 ? 0.3 * k : j === 2 ? 0.12 * k : j >= th - 2 ? -0.3 * k : j >= th - 4 && th > 9 ? -0.13 * k : 0; };

/** A nail head: two buffer pixels of steel with a shadow. */
export function nail(pb, x, y) {
  const i = Math.round(x * pb.s), j = Math.round(y * pb.s);
  pb.put(i, j, STEEL[4]); pb.put(i + 1, j, STEEL[2]); pb.put(i, j + 1, STEEL[2]); pb.put(i + 1, j + 1, '#3a2418');
}
/** A carriage bolt head, about 3 px across. */
export function bolt(pb, x, y) { pb.disc(x, y, 1.9, '#241a20'); pb.disc(x, y, 1.35, (px, py, dx, dy) => (dx + dy < -0.3 ? STEEL[4] : dx + dy > 0.7 ? STEEL[0] : STEEL[2])); }

/** End grain: a sawn face with growth rings. */
export function endGrain(pb, x, y, w, h, rmp = PLANK) {
  const T = toneTable(rmp), s = pb.s, X = Math.round(x * s), Y = Math.round(y * s), W = Math.round(w * s), H = Math.round(h * s);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const edge = i === 0 || j === 0 || i === W - 1 || j === H - 1, r = Math.hypot(i - W * 0.42, (j - H * 1.15) * 0.9);
    pb.put(X + i, Y + j, edge ? pack(EDGE) : tone(T, 0.72 + (Math.floor(r / 1.7) % 2 ? 0.1 : -0.12) - (j / H) * 0.12));
  }
}

/** A carried or dropped beam (4x4) or plank (2x6). */
export const beamImg = (w, h) => baked(`beam:${w}:${h}`, () => {
  const pb = createPixelBuffer(w, h), R = h < 10 ? PLANK : WOOD;
  woodFill(pb, 0, 0, w, h, R, w);
  endGrain(pb, 0, 0, 4, h); endGrain(pb, w - 4, 0, 4, h, WOOD);
  return pb.canvas();
});
/** A stacked lumber pile of n pieces on two bearers. */
export const pileImg = (w, n, kind) => baked(`pile:${w}:${n}:${kind}`, () => {
  const plank = kind === 'plank', th = plank ? 7 : 10, h = n * th + 5, pb = createPixelBuffer(w + 8, h), R = plank ? PLANK : WOOD;
  for (const x of [6, w - 8]) woodFill(pb, x, h - 5, 8, 5, FRAME, x);
  for (let i = 0; i < n; i++) {
    const y = h - 5 - th * (i + 1), x = [0, 4, 1, 3, 0][i % 5];
    woodFill(pb, x, y, w + 2, th, i % 2 ? R : R.map((c) => mix(c, '#8a5a34', 0.14)), i * 3 + 1, 0, false, { shift: i * 41 });
    endGrain(pb, x, y, 4, th, R);
  }
  return pb.canvas();
});

/** World x of a stair flight's two posts (a third and two thirds along). */
export function stairPostXs(r) {
  const xa = Math.min(r.x0, r.x1), w = Math.ceil(Math.max(r.x0, r.x1) - xa) + 1;
  return [xa + Math.round(w * 0.33) + 2, xa + Math.round(w * 0.66) + 2];
}
const POST = 8, TREAD = 14, STRINGER = 11; // px: post width, tread run, stringer depth
/** A sloped board under a line y = yAt(x): top edge `d0` px below it, `th` px deep, grain along the slope, sawn level at `foot`. */
function slopeBoard(pb, yAt, x0, x1, d0, th, rmp, seed, foot = Infinity) {
  const s = pb.s, T = toneTable(rmp), n = Math.round(th * s), L = woodLight(kindOf(rmp, seed), n), dark = pack(EDGE);
  for (let i = Math.round(x0 * s), a = i, b = Math.round(x1 * s); i < b; i++) {
    const y = Math.round((yAt(i / s) + d0) * s), end = Math.min(n, Math.round(foot * s) - y);
    for (let j = 0; j < end; j++) pb.put(i, y + j, j === 0 || j === end - 1 || i === a || i === b - 1 ? dark : tone(T, 0.14 + L(i + seed * 131, j) * 0.62 + bevel(j, n, false)));
  }
}
/**
 * Stair ramp between landings: a stringer under level treads, posts down to `base` (or each post's
 * own base), and a handrail when it has one (flights an addition lays get theirs from the handrail
 * extra; authored stairs keep theirs). `rough` (M10) is the bare stringer; `smooth` (M11, the board
 * lane) lays a long plank over the treads. The treads step along the walk line, never far off it.
 */
export function stairImg(r, base, postBases = null) {
  const rough = r.surface === 'rough', smooth = r.surface === 'smooth', rail = r.rail ?? !r.id;
  return baked(`stair:${r.x0}:${r.y0}:${r.x1}:${r.y1}:${base}:${postBases ?? ''}:${rough}:${rail}:${smooth}`, () => {
    const xa = Math.min(r.x0, r.x1), xb = Math.max(r.x0, r.x1), top = Math.min(r.y0, r.y1) - 34, w = Math.ceil(xb - xa) + 1;
    const h = Math.ceil(Math.max(base, ...(postBases ?? []), Math.max(r.y0, r.y1) + 18) - top) + 1;
    const pb = createPixelBuffer(w, h), yAt = (x) => r.y0 + ((r.y1 - r.y0) * (xa + x - r.x0)) / (r.x1 - r.x0 || 1) - top;
    stairPostXs(r).forEach((wx, i) => { // M9: each post reaches the flight, deck or ground below it
      const px = Math.round(wx - xa) - POST / 2, y = Math.round(yAt(px + 2)) + 5, b = Math.round((postBases?.[i] ?? base) - top);
      woodFill(pb, px, y, POST, b - y, FRAME, px, 0, true);
    });
    slopeBoard(pb, yAt, 0, w, rough ? 1 : 3, STRINGER, rough ? WOOD : FRAME, (xa | 0) % 7, Math.max(r.y0, r.y1) - top + 2);
    stairPostXs(r).forEach((wx) => { const x = wx - xa; bolt(pb, x, yAt(x) + (rough ? 6.5 : 9)); });
    if (!rough) for (let x = 0; x < w; x += TREAD) { // level treads with a nosing, centred on the slope
      const len = Math.min(TREAD + 1, w - x), y = yAt(x + len / 2);
      woodFill(pb, x, Math.round(y * pb.s) / pb.s, len, 4, PLANK, x, 0, false, { shift: x });
      if (len > 8) { nail(pb, x + 3, y + 1.2); nail(pb, x + len - 4, y + 1.2); }
    }
    if (smooth) { slopeBoard(pb, yAt, 0, w, -2, 4, PLANK.map((c) => mix(c, '#fff0c8', 0.2)), 3); for (let x = 20; x < w; x += 40) nail(pb, x, yAt(x) - 0.8); }
    if (rail) {
      for (let x = 4; x < w - 2; x += 36) { const y = Math.round(yAt(x)); woodFill(pb, x - 1, y - 28, 5, 32, WOOD, x, 0, true); }
      slopeBoard(pb, yAt, 1, w - 1, -31, 5, WOOD, 5);
      slopeBoard(pb, yAt, 1, w - 1, -16, 3, FRAME, 6);
    }
    return { img: pb.canvas(), x: Math.floor(xa), y: Math.floor(top) };
  });
}
/** One rope-bridge plank (k picks a weathering shade), seen end on. */
export const bridgePlankImg = (w, k) => baked(`bplank:${w}:${k}`, () => {
  const pb = createPixelBuffer(w, 8);
  woodFill(pb, 0, 0, w, 8, WOOD.map((c) => mix(c, '#5a3a2a', 0.08 + k * 0.1)), k * 5 + 1);
  nail(pb, 3, 2); nail(pb, w - 4, 2);
  return pb.canvas();
});
/** A plain timber for posts, arms and frames drawn in place; vertical runs down. */
export const timberImg = (w, h, seed = 0) => baked(`timber:${w}:${h}:${seed}`, () => {
  const pb = createPixelBuffer(w, h);
  woodFill(pb, 0, 0, w, h, FRAME, seed + w, 0, h > w);
  return pb.canvas();
});
export { WOODG, DENSITY };

/** The outdoor outlet on the house wall that charges the board. */
export const outletImg = () => baked('outlet', () => {
  const pb = createPixelBuffer(16, 22), ink = '#4a4640';
  pb.fill(1, 1, 15, 21, (x, y) => (y < 2 ? '#ffffff' : x > 13.4 ? '#a8a49c' : y > 19.4 ? '#b8b4ac' : '#e8e4dc'));
  for (const y of [4, 12]) { pb.fill(4, y, 12, y + 6, (x, yy) => (yy < y + 0.5 ? '#c8c4bc' : '#f6f3ec')); pb.rect(6, y + 1.5, 1, 2.5, ink); pb.rect(9, y + 1.5, 1, 2.5, ink); pb.rect(7.5, y + 4.5, 1, 1, ink); }
  pb.rect(7.5, 10.5, 1, 1, STEEL[2]);
  pb.outline(EDGE);
  return pb.canvas();
});
