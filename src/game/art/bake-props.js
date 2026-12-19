// Procedural props and structures: wood boards with grain, beams, planks, lumber piles, stair ramps,
// rope-bridge planks, the playhouse, the neighbor's fence, toolbox, saw on its sawhorse, crate,
// board, outlet, hard hat, gloves, tokens, the Keep Out sign. Port of the sandbox art_props.js.
// Every sprite is baked once and cached. Milestone: M7.

import { ramp, mix, pack, darkOf, vnoise, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { createRng } from '../engine.js';

const { wood: WOOD, woodGrey: WOODG, cedar: CEDAR, steel: STEEL, rust: RUST } = MATERIALS;
const OUTL = '#1e1418';
const ci = (v) => Math.max(0, Math.min(4, v));

/** A board with grain along its length; dmg 0..1 darkens and splits it. */
export function woodFill(pb, x0, y0, w, h, rmp, seed, dmg = 0, vertical = false) {
  const len = vertical ? h : w, th = vertical ? w : h;
  for (let j = 0; j < th; j++) for (let i = 0; i < len; i++) {
    const x = vertical ? x0 + j : x0 + i, y = vertical ? y0 + i : y0 + j;
    const v = j / Math.max(1, th - 1), grain = vnoise(i * 0.06, j * 0.9 + seed, seed), streak = Math.sin(i * 0.11 + grain * 7 + j * 1.7);
    let t = v < 0.2 ? 3 : v > 0.8 ? 1 : 2;
    if (streak > 0.86) t -= 1; else if (streak < -0.94 && v < 0.6) t += 1;
    if (dmg > 0.45) t -= 1;
    if (j === 0) t = 4;
    if (j === th - 1) t = 0;
    pb.set(x, y, rmp[ci(t)]);
  }
  const rnd = createRng(seed * 13 + len).next;
  for (let k = 0; k < len / 70; k++) {
    const kx = 6 + rnd() * (len - 12), ky = th * 0.5;
    for (const [dx, dy, t] of [[0, 0, 0], [1, 0, 1], [-1, 0, 1], [0, -1, 1]]) pb.set(vertical ? x0 + ky + dy : x0 + kx + dx, vertical ? y0 + kx + dx : y0 + ky + dy, rmp[t]);
  }
  if (dmg > 0.3) for (let k = 9; k < len - 6; k += 29) for (let j = 1; j < th - 1; j++) pb.set(vertical ? x0 + j : x0 + k + (j % 2), vertical ? y0 + k + (j % 2) : y0 + j, '#24140c');
}
/** A nail head. */
export function nail(pb, x, y) { pb.set(x, y, STEEL[3]); pb.set(x + 1, y, STEEL[1]); pb.set(x, y + 1, STEEL[1]); }

/** Small sprite with a 1 px sel-out outline. paint(pb, ox, oy) draws inside a 1 px margin. */
function spr(key, w, h, paint, outline = true) {
  return baked('spr:' + key, () => { const pb = createPixelBuffer(w + 2, h + 2); paint(pb, 1, 1); if (outline) pb.outline((p) => darkOf(p, 0.35)); return pb.canvas(); });
}

/** A carried or dropped beam (4x4) or plank (2x4). */
export const beamImg = (w, h) => baked(`beam:${w}:${h}`, () => {
  const pb = createPixelBuffer(w, h + 1);
  woodFill(pb, 0, 0, w, h, WOOD, w);
  pb.rect(0, 0, 2, h, '#dcb87c'); pb.rect(w - 2, 0, 2, h, '#c49a5e'); pb.rect(0, h, w, 1, pack('#000000', 70));
  return pb.canvas();
});
/** A stacked lumber pile of n pieces. */
export const pileImg = (w, n, kind) => baked(`pile:${w}:${n}:${kind}`, () => {
  const th = kind === 'plank' ? 5 : 7, h = n * (th + 1) + 4, pb = createPixelBuffer(w + 6, h), R = kind === 'plank' ? ramp('#c8a070', 5, 0.08) : WOOD;
  for (let i = 0; i < n; i++) {
    const y = h - 3 - th - i * (th + 1), x = (i % 2) * 3;
    woodFill(pb, x, y, w, th, R, i * 3 + 1); pb.rect(x, y, 2, th, '#e0bc80'); pb.set(x, y + 3, '#a47a4a'); pb.rect(x + w - 1, y, 1, th, R[0]);
  }
  pb.rect(0, h - 2, w + 6, 2, pack('#000000', 70));
  return pb.canvas();
});

/** World x of a stair flight's two posts (a third and two thirds along). */
export function stairPostXs(r) {
  const xa = Math.min(r.x0, r.x1), w = Math.ceil(Math.max(r.x0, r.x1) - xa) + 1;
  return [xa + Math.round(w * 0.33) + 2, xa + Math.round(w * 0.66) + 2];
}
/**
 * Stair ramp between landings: a stringer, posts down to `base` (or each post's own base), treads
 * unless the flight is still `rough` (M10: a bare stringer), and a handrail when it has one (flights
 * an addition lays get theirs from the handrail extra; authored stairs keep theirs). M11: a `smooth`
 * flight (the board lane) gets a long plank over its treads.
 */
export function stairImg(r, base, postBases = null) {
  const rough = r.surface === 'rough', smooth = r.surface === 'smooth', rail = r.rail ?? !r.id;
  return baked(`stair:${r.x0}:${r.y0}:${r.x1}:${r.y1}:${base}:${postBases ?? ''}:${rough}:${rail}:${smooth}`, () => {
    const xa = Math.min(r.x0, r.x1), xb = Math.max(r.x0, r.x1), top = Math.min(r.y0, r.y1) - 24, w = Math.ceil(xb - xa) + 1;
    const h = Math.ceil(Math.max(base, ...(postBases ?? [])) - top) + 1;
    const pb = createPixelBuffer(w, h), yAt = (x) => r.y0 + ((r.y1 - r.y0) * (xa + x - r.x0)) / (r.x1 - r.x0 || 1) - top;
    const dark = WOOD.map((c) => mix(c, '#3a2418', 0.3));
    stairPostXs(r).forEach((wx, i) => { // M9: each post reaches the flight, deck or ground below it
      const px = Math.round(wx - xa) - 2, y = Math.round(yAt(px + 2)), b = Math.round((postBases?.[i] ?? base) - top);
      woodFill(pb, px, y + 6, 4, b - y - 6, dark, px, 0, true);
    });
    for (let x = 0; x < w; x++) {
      const y = Math.round(yAt(x));
      if (rough) { // bare stringer: one sloped beam a little below the walk line, no treads
        for (let k = 1; k < 7; k++) pb.set(x, y + k, dark[k === 1 ? 4 : k < 3 ? 3 : k > 5 ? 0 : 2]);
        if (x % 48 === 10) nail(pb, x, y + 3);
        continue;
      }
      for (let k = 0; k < 7; k++) pb.set(x, y + k, WOOD[k === 0 ? 4 : k < 2 ? 3 : k > 5 ? 0 : 2]);
      if (x % 14 === 0) for (let k = 0; k < 7; k++) pb.set(x, y + k, WOOD[0]);
      if (x % 14 === 4) nail(pb, x, y + 2);
      if (smooth) { // M11 board lane: one long plank laid over the treads
        const lane = WOOD.map((c) => mix(c, '#f0d8a8', 0.25));
        pb.set(x, y - 2, lane[4]); pb.set(x, y - 1, lane[3]); pb.set(x, y, lane[2]);
        if (x % 40 === 20) nail(pb, x, y - 1);
      }
    }
    if (!rail) return { img: pb.canvas(), x: Math.floor(xa), y: Math.floor(top) };
    for (let x = 4; x < w - 2; x += 36) { const y = Math.round(yAt(x)); woodFill(pb, x, y - 18, 3, 18, WOOD, x, 0, true); }
    for (let x = 4; x < w - 2; x++) { const y = Math.round(yAt(x) - 18); pb.set(x, y, WOOD[4]); pb.set(x, y + 1, WOOD[2]); pb.set(x, y + 2, WOOD[0]); }
    return { img: pb.canvas(), x: Math.floor(xa), y: Math.floor(top) };
  });
}
/** One rope-bridge plank (k picks a weathering shade). */
export const bridgePlankImg = (w, k) => baked(`bplank:${w}:${k}`, () => {
  const pb = createPixelBuffer(w, 6);
  woodFill(pb, 0, 0, w, 5, WOOD.map((c) => mix(c, '#5a4030', 0.2 + k * 0.1)), k * 5);
  pb.rect(0, 0, 1, 5, OUTL); pb.rect(w - 1, 0, 1, 5, OUTL); pb.rect(1, 5, w - 2, 1, pack('#000000', 60));
  return pb.canvas();
});

export const PLAYHOUSE = () => spr('playhouse', 122, 112, (pb, ox, oy) => {
  const x0 = ox + 10, base = oy + 112, wall = ramp('#ecd6c8', 5, 0.06), roof = ramp('#4a5670', 5, 0.08), pink = ramp('#d0507a', 5, 0.08), trim = '#fff4ea';
  pb.fill(x0, base - 70, x0 + 100, base, (x, y) => { const r = (y - (base - 70)) % 7; return wall[r === 6 ? 1 : r === 0 ? 3 : x < x0 + 6 ? 1 : 2]; });
  pb.rect(x0, base - 70, 3, 70, trim); pb.rect(x0 + 97, base - 70, 3, 70, wall[1]);
  pb.poly([[x0 - 10, base - 66], [x0 + 50, base - 104], [x0 + 110, base - 66], [x0 + 104, base - 62], [x0 + 50, base - 96], [x0 - 4, base - 62]], (x, y) => {
    const row = ((y - (base - 104)) / 5) | 0, off = row % 2 ? 4 : 0;
    return roof[(x + off) % 8 === 0 ? 0 : (y - (base - 104)) % 5 === 0 ? 3 : 2];
  });
  pb.poly([[x0 - 4, base - 62], [x0 + 50, base - 96], [x0 + 104, base - 62], [x0 + 98, base - 62], [x0 + 50, base - 90], [x0 + 2, base - 62]], wall[0]);
  pb.poly([[x0 + 2, base - 62], [x0 + 50, base - 90], [x0 + 98, base - 62]], (x, y) => wall[y % 6 === 0 ? 1 : 3]);
  pb.disc(x0 + 50, base - 74, 6, (x, y, dx, dy) => (Math.hypot(dx, dy) > 0.7 ? trim : '#8fb4d8'));
  pb.rect(x0 + 56, base - 54, 30, 54, trim);
  pb.fill(x0 + 58, base - 52, x0 + 84, base, (x) => pink[x < x0 + 61 ? 3 : x > x0 + 81 ? 1 : 2]);
  for (const [cx, cy] of [[x0 + 67, base - 38], [x0 + 75, base - 38]]) pb.disc(cx, cy, 4, '#6a1a34');
  pb.poly([[x0 + 63, base - 37], [x0 + 71, base - 28], [x0 + 79, base - 37]], '#6a1a34');
  pb.disc(x0 + 80, base - 24, 1.5, '#e8c860');
  pb.rect(x0 + 10, base - 54, 32, 26, trim);
  pb.fill(x0 + 12, base - 52, x0 + 40, base - 30, (x, y) => ((x + y) % 9 < 2 ? '#c8e0f0' : '#8fb4d8'));
  pb.rect(x0 + 25, base - 52, 2, 22, trim); pb.rect(x0 + 12, base - 42, 28, 2, trim);
  woodFill(pb, x0 + 8, base - 28, 36, 6, WOOD, 4);
  for (let i = 0; i < 9; i++) { const fx = x0 + 10 + i * 4; pb.set(fx, base - 31, ['#e05a8a', '#f2d24a', '#ffffff'][i % 3]); pb.set(fx + 1, base - 30, '#4a8a3a'); pb.set(fx, base - 29, '#3a6a2a'); }
  pb.rect(x0 + 52, base - 2, 38, 2, '#9a9088');
});
export const SAWHORSE = () => spr('sawhorse', 60, 28, (pb, ox, oy) => {
  const b = oy + 28; woodFill(pb, ox + 2, b - 28, 56, 5, WOOD, 7);
  for (const [x0, x1] of [[10, 2], [14, 20], [46, 40], [50, 58]]) pb.limb(ox + x0, b - 23, ox + x1, b - 1, 1.6, 1.6, (u) => WOOD[u < 0 ? 3 : 1]);
});
export const SAW = () => spr('saw', 34, 20, (pb, ox, oy) => {
  pb.disc(ox + 16, oy + 12, 8, (x, y, dx, dy, d) => (d > 0.9 && (x + y) % 2 ? STEEL[0] : dx < -0.2 && dy < 0 ? STEEL[4] : STEEL[2]));
  pb.disc(ox + 16, oy + 12, 2, STEEL[0]);
  pb.fill(ox + 4, oy + 2, ox + 24, oy + 10, (x, y) => RUST[y < oy + 4 ? 4 : y > oy + 8 ? 1 : 2]); pb.rect(ox + 6, oy + 4, 6, 2, '#2a2a30');
  pb.fill(ox + 22, oy, ox + 33, oy + 5, () => '#2a2a30'); pb.rect(ox + 23, oy + 1, 8, 1, '#4a4a52');
});
/** Cedar privacy fence, `len` px long. */
export const fenceImg = (len, tall = 58) => baked(`fence:${len}:${tall}`, () => {
  const pb = createPixelBuffer(len + 2, tall + 8);
  for (let x = 0; x < len; x += 14) {
    woodFill(pb, x, 8, 13, tall, CEDAR.map((c) => mix(c, '#6a4a3a', ((x * 7) % 5) * 0.04)), x, 0, true);
    pb.poly([[x, 8], [x + 6.5, 1], [x + 13, 8]], (px) => CEDAR[px < x + 6 ? 3 : 2]);
    pb.rect(x + 12, 8, 1, tall, CEDAR[0]); nail(pb, x + 6, 20); nail(pb, x + 6, tall - 6);
  }
  for (const ry of [20, tall - 6]) woodFill(pb, 0, ry - 1, len, 4, CEDAR.map((c) => mix(c, '#2a1a10', 0.35)), ry);
  return pb.canvas();
});
export const TOOLBOX = () => spr('toolbox', 30, 20, (pb, ox, oy) => {
  const g = ramp('#b8402e', 5, 0.08);
  pb.fill(ox, oy + 5, ox + 30, oy + 20, (x, y) => g[y < oy + 7 ? 4 : y > oy + 18 ? 0 : x < ox + 3 ? 3 : 2]); pb.rect(ox, oy + 9, 30, 1, g[0]);
  pb.rect(ox + 9, oy, 12, 2, STEEL[1]); pb.rect(ox + 9, oy, 2, 6, STEEL[1]); pb.rect(ox + 19, oy, 2, 6, STEEL[1]);
  for (const lx of [ox + 5, ox + 22]) { pb.rect(lx, oy + 8, 3, 4, '#d8c25a'); pb.set(lx, oy + 8, '#fff0a0'); }
});
export const HAT = () => spr('hat', 18, 9, (pb, ox, oy) => {
  const y = ramp('#f2c418', 5, 0.08);
  pb.disc(ox + 9, oy + 7, 7, (x, yy, dx, dy) => (dy > 0.05 ? null : y[dx < -0.3 && dy < -0.5 ? 4 : dx > 0.5 ? 1 : 2]));
  pb.rect(ox + 8, oy, 2, 7, y[3]); pb.rect(ox, oy + 7, 18, 2, y[1]); pb.rect(ox, oy + 7, 18, 1, y[3]);
});
export const GLOVES = () => spr('gloves', 18, 8, (pb, ox, oy) => {
  const l = ramp('#c89860', 5, 0.07);
  for (const gx of [ox, ox + 9]) { pb.fill(gx, oy + 2, gx + 8, oy + 8, (x, y) => l[y < oy + 3 ? 4 : x > gx + 6 ? 1 : 2]); pb.rect(gx + 1, oy, 2, 3, l[3]); pb.rect(gx, oy + 6, 8, 2, l[1]); }
});
/** Strength token: a big hex bolt with a purple glint. */
export const TOKEN = () => spr('token', 12, 12, (pb, ox, oy) => {
  pb.poly([[ox + 3, oy], [ox + 9, oy], [ox + 12, oy + 6], [ox + 9, oy + 12], [ox + 3, oy + 12], [ox, oy + 6]], (x, y) => (x < ox + 5 && y < oy + 6 ? '#e8c8f8' : x > ox + 8 ? '#8a5ab8' : '#c88ae0'));
  pb.disc(ox + 6, oy + 6, 2.2, '#4a2a6a');
});
export const HEART = () => spr('heart', 12, 11, (pb, ox, oy) => {
  pb.disc(ox + 3.5, oy + 3.5, 3.5, '#e05a6a'); pb.disc(ox + 8.5, oy + 3.5, 3.5, '#e05a6a');
  pb.poly([[ox, oy + 4], [ox + 6, oy + 11], [ox + 12, oy + 4]], '#e05a6a'); pb.rect(ox + 2, oy + 2, 2, 2, '#ffc0c8');
});
export const CRATE = (w = 26, h = 22) => spr(`crate:${w}:${h}`, w, h, (pb, ox, oy) => {
  woodFill(pb, ox, oy, w, h, WOOD.map((c) => mix(c, '#6a4a2a', 0.15)), 5);
  for (const y of [0, Math.floor(h / 2) - 1, h - 2]) woodFill(pb, ox, oy + y, w, 2, WOOD, y + 9);
  pb.limb(ox + 3, oy + h - 3, ox + w - 3, oy + 3, 1.3, 1.3, () => WOOD[3]);
  for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) nail(pb, ox + x, oy + y);
});
export const BOARD = () => spr('board', 44, 14, (pb, ox, oy) => {
  pb.fill(ox, oy + 2, ox + 44, oy + 6, (x, y) => (y === oy + 2 ? '#4a4a56' : '#1c1c22'));
  pb.rect(ox + 2, oy + 1, 12, 1, '#3a6a3a'); pb.rect(ox + 30, oy + 1, 12, 1, '#3a6a3a'); pb.rect(ox, oy + 4, 44, 1, '#e07a2a');
  pb.disc(ox + 22, oy + 7, 6.5, (x, y, dx, dy, d) => (d > 0.8 ? '#16161a' : d > 0.45 ? ((x + y) % 2 ? '#2a2a30' : '#34343c') : dx < 0 && dy < 0 ? STEEL[4] : STEEL[2]));
});
export const OUTLET = () => spr('outlet', 12, 18, (pb, ox, oy) => {
  pb.fill(ox, oy, ox + 12, oy + 18, (x, y) => (y === oy ? '#ffffff' : x === ox + 11 ? '#b8b4ac' : '#e8e4dc'));
  pb.rect(ox + 3, oy + 4, 2, 4, '#2a2a2a'); pb.rect(ox + 7, oy + 4, 2, 4, '#2a2a2a'); pb.rect(ox + 5, oy + 10, 2, 2, '#2a2a2a');
});
/** The Keep Out Raccoons sign on its post (lettering is drawn by the pixel font at runtime). */
export const SIGN = () => spr('sign', 50, 44, (pb, ox, oy) => {
  woodFill(pb, ox + 23, oy + 16, 4, 28, WOODG, 2, 0, true);
  woodFill(pb, ox, oy, 50, 18, ramp('#d8c8a0', 5, 0.07), 6);
  for (const [x, y] of [[2, 2], [46, 2], [2, 14], [46, 14]]) nail(pb, ox + x, oy + y);
  pb.rect(ox + 6, oy + 6, 38, 1, '#a03a2a'); pb.rect(ox + 6, oy + 11, 30, 1, '#a03a2a');
});
/** Scaffold tower (posts, cross braces, a plank top). */
export const scaffoldImg = (w, h) => baked(`scaf:${w}:${h}`, () => {
  const pb = createPixelBuffer(w, h);
  for (const px of [4, w - 8]) woodFill(pb, px, 6, 4, h - 6, WOODG, px, 0, true);
  pb.limb(6, h - 4, w - 6, 10, 1.4, 1.4, (u) => WOODG[u < 0 ? 3 : 1]); pb.limb(6, 10, w - 6, h - 4, 1.2, 1.2, (u) => WOODG[u < 0 ? 2 : 0]);
  woodFill(pb, 0, 0, w, 8, WOODG, 9);
  return pb.canvas();
});
