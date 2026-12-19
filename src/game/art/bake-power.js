// Level 3 art, baked once: the garden shed, the generator, carried power items (gas can, cable
// reel, breaker box, work lamp, mini fridge), rubber gloves and the squirrel's frames (walk 4,
// busy/chew 2, idle 1, zapped 1, facing left). Same pixel-buffer style as bake-props.js.
// Milestone: Level 3.

import { ramp, mix, darkOf, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { woodFill } from './bake-props.js';

const { wood: WOOD, cedar: CEDAR, steel: STEEL } = MATERIALS;
const spr = (key, w, h, paint) => baked('pwr:' + key, () => { const pb = createPixelBuffer(w + 2, h + 2); paint(pb, 1, 1); pb.outline((p) => darkOf(p, 0.35)); return pb.canvas(); });

/** Garden shed: cedar boards, a dark doorway, a shingle roof. */
export const shedImg = (w, h) => baked(`pwr:shed:${w}:${h}`, () => {
  const pb = createPixelBuffer(w + 16, h + 30), roof = ramp('#5a4a52', 5, 0.08), ox = 8, oy = 28;
  for (let x = 0; x < w; x += 10) woodFill(pb, ox + x, oy, 10, h, CEDAR.map((c) => mix(c, '#5a3a2a', 0.2)), x + 3, 0, true);
  pb.fill(ox + 18, oy + 30, ox + 58, oy + h, (x, y) => (y < oy + 32 ? '#2a1a14' : '#1a1210'));
  pb.rect(ox + 16, oy + 28, 44, 2, WOOD[3]);
  pb.poly([[0, oy + 2], [ox + w / 2, 0], [w + 16, oy + 2]], (x, y) => roof[(Math.floor(y / 4) % 2 ? 2 : 3) - (x > ox + w / 2 ? 1 : 0)]);
  pb.rect(0, oy, w + 16, 3, roof[0]);
  pb.fill(ox + w - 44, oy + 24, ox + w - 14, oy + 44, (x, y) => (x === ox + w - 29 || y === oy + 34 ? WOOD[4] : '#9ac0d0'));
  pb.outline((p) => darkOf(p, 0.35));
  return pb.canvas();
});

/** Generator in a red frame: tank on top, engine, pull cord, exhaust. 50x34. */
export const GENERATOR = () => spr('gen', 50, 34, (pb, ox, oy) => {
  const red = ramp('#c8402a', 5, 0.08), eng = ramp('#5a5e68', 5, 0.08);
  pb.fill(ox + 6, oy + 2, ox + 40, oy + 12, (x, y) => red[y < oy + 4 ? 4 : x < ox + 9 ? 3 : 2]);
  pb.rect(ox + 30, oy, 6, 3, STEEL[2]);
  pb.fill(ox + 8, oy + 13, ox + 38, oy + 28, (x, y) => eng[y < oy + 15 ? 3 : (x + y) % 5 === 0 ? 1 : 2]);
  pb.disc(ox + 16, oy + 21, 5, (x, y, dx, dy) => (Math.hypot(dx, dy) < 0.5 ? STEEL[0] : STEEL[dx < 0 ? 3 : 2]));
  for (let i = 0; i < 4; i++) pb.rect(ox + 26, oy + 16 + i * 3, 10, 1, eng[0]);
  pb.rect(ox + 40, oy + 18, 8, 4, STEEL[1]); pb.rect(ox + 46, oy + 14, 3, 6, STEEL[0]);
  pb.rect(ox + 2, oy + 2, 3, 30, red[1]); pb.rect(ox + 41, oy + 2, 3, 12, red[1]); pb.rect(ox, oy + 30, 46, 3, red[0]);
  pb.rect(ox + 4, oy + 24, 4, 2, '#e8d070');
});

export const GASCAN = () => spr('gascan', 14, 16, (pb, ox, oy) => {
  const r = ramp('#d03a2a', 5, 0.08);
  pb.fill(ox, oy + 4, ox + 14, oy + 16, (x, y) => r[y < oy + 6 ? 4 : x < ox + 3 ? 3 : x > ox + 11 ? 1 : 2]);
  pb.rect(ox + 3, oy, 6, 2, r[1]); pb.rect(ox + 3, oy, 2, 5, r[1]); pb.rect(ox + 7, oy, 2, 5, r[1]);
  pb.rect(ox + 10, oy + 1, 3, 4, '#e8c040'); pb.rect(ox + 3, oy + 9, 8, 3, '#f0e0c0');
});

export const CABLE = () => spr('cable', 22, 18, (pb, ox, oy) => {
  const o = ramp('#e08a2a', 5, 0.09);
  pb.fill(ox + 2, oy + 2, ox + 20, oy + 16, (x, y) => (Math.abs(y - oy - 9) > 5 ? null : o[(x + (y >> 1)) % 3 + 1]));
  for (const x of [ox, ox + 19]) pb.fill(x, oy, x + 3, oy + 18, (xx, y) => WOOD[y < oy + 2 ? 4 : xx === x ? 3 : 1]);
  pb.rect(ox + 9, oy + 8, 4, 2, WOOD[0]);
});

/** Breaker box: grey steel with a row of switches and the main lever. Item and mounted. */
export const BREAKER = () => spr('breaker', 18, 24, (pb, ox, oy) => {
  const g = ramp('#9aa0a8', 5, 0.06);
  pb.fill(ox, oy, ox + 18, oy + 24, (x, y) => g[y === oy ? 4 : x === ox ? 3 : x === ox + 17 ? 1 : 2]);
  pb.rect(ox + 3, oy + 3, 12, 14, g[0]);
  for (let i = 0; i < 3; i++) pb.rect(ox + 4 + i * 4, oy + 5, 2, 3, '#e8e4dc');
  pb.rect(ox + 4, oy + 19, 10, 2, '#e0c040');
});

/** Clamp work lamp: aluminium shade on a clamp, a cord. */
export const LAMP = () => spr('lamp', 16, 16, (pb, ox, oy) => {
  pb.poly([[ox + 2, oy + 4], [ox + 14, oy + 4], [ox + 16, oy + 12], [ox, oy + 12]], (x, y) => STEEL[y < oy + 6 ? 4 : x < ox + 5 ? 3 : 2]);
  pb.rect(ox + 6, oy, 4, 4, '#2a2a30'); pb.rect(ox + 4, oy + 12, 8, 3, '#f8e8a0'); pb.rect(ox + 7, oy + 15, 2, 1, '#2a2a30');
});

export const FRIDGE = () => spr('fridge', 26, 34, (pb, ox, oy) => {
  const w = ramp('#e8ecf0', 5, 0.05);
  pb.fill(ox, oy, ox + 26, oy + 34, (x, y) => w[y === oy ? 4 : x < ox + 2 ? 3 : x > ox + 23 ? 1 : 2]);
  pb.rect(ox, oy + 11, 26, 1, w[0]); pb.rect(ox + 20, oy + 4, 2, 5, STEEL[1]); pb.rect(ox + 20, oy + 15, 2, 8, STEEL[1]);
  pb.rect(ox + 4, oy + 16, 8, 6, '#f0d070'); pb.rect(ox + 2, oy + 32, 22, 2, w[0]);
});

export const RUBBER = () => spr('rubber', 18, 9, (pb, ox, oy) => {
  const r = ramp('#f0a020', 5, 0.08);
  for (const gx of [ox, ox + 9]) { pb.fill(gx, oy + 2, gx + 8, oy + 9, (x, y) => r[y < oy + 3 ? 4 : x > gx + 6 ? 1 : 2]); pb.rect(gx + 1, oy, 2, 3, r[3]); pb.rect(gx, oy + 7, 8, 2, '#2a2a30'); }
});

const FUR = ramp('#b0602a', 5, 0.09), BELLY = '#f0d8b0', EYE = '#141018';
/**
 * @param {'walk'|'busy'|'idle'|'zapped'} kind @param {number} f
 * @returns {HTMLCanvasElement} 26x22, feet at y 20, facing left
 */
export function squirrelFrame(kind, f) {
  return baked(`sq:${kind}:${f}`, () => {
    const pb = createPixelBuffer(26, 22), by = 20, zap = kind === 'zapped';
    const F = zap ? FUR.map((c) => mix(c, '#2a2020', 0.6)) : FUR;
    const bob = kind === 'walk' ? [0, -1, 0, -1][f] : kind === 'busy' ? [0, 1][f] : 0;
    for (let i = 0; i < 10; i++) { // big bushy tail curling up behind
      const u = i / 9, tx = 18 + Math.sin(u * 2.6) * 4, ty = by - 3 - u * 14 + bob;
      pb.disc(tx, ty, 3.6 - u * 0.6 + (zap ? 0.8 : 0), (x, y, dx) => F[dx < 0 ? 3 : 2]);
    }
    pb.disc(11, by - 5 + bob, 5.5, (x, y, dx, dy) => (dy > 0.3 && dx < 0.2 ? BELLY : F[dy < -0.4 ? 4 : 2]));
    const ph = kind === 'walk' ? [1, 0, -1, 0][f] : 0;
    pb.rect(7 + ph, by - 1, 3, 2, F[1]); pb.rect(13 - ph, by - 1, 3, 2, F[1]);
    const hy = by - 10 + bob + (kind === 'busy' ? 2 : 0);
    pb.disc(6, hy, 3.8, (x, y, dx, dy) => F[dy < -0.3 ? 4 : 3]);
    pb.poly([[5, hy - 3], [7, hy - 7], [8, hy - 3]], F[2]);
    pb.set(4, hy - 1, zap ? '#ffffff' : EYE); pb.set(2, hy + 1, EYE);
    if (kind === 'busy') pb.rect(1, hy + 3, 3, 1, '#e08a2a'); // a bit of cable in its teeth
    if (zap) for (const [x, y] of [[4, hy - 6], [9, hy - 8], [14, hy - 9]]) pb.set(x, y, '#fff080');
    pb.outline((p) => darkOf(p, 0.3));
    return pb.canvas();
  });
}

/** Bake everything Level 3 draws (kit.js calls this). */
export function bakePower() {
  for (let f = 0; f < 4; f++) squirrelFrame('walk', f);
  squirrelFrame('busy', 0); squirrelFrame('busy', 1); squirrelFrame('idle', 0); squirrelFrame('zapped', 0);
  return {
    sprites: { generator: GENERATOR(), rubber: RUBBER(), breakerBox: BREAKER(), lampHung: LAMP(), fridgeBox: FRIDGE() },
    items: { gascan: GASCAN(), cable: CABLE(), breaker: BREAKER(), lamp: LAMP(), fridge: FRIDGE() },
    shed: (w, h) => shedImg(w, h),
    squirrel: (kind, f) => squirrelFrame(kind, f),
  };
}
