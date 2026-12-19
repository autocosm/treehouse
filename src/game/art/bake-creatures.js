// Characters other than Luke: raccoon frames (4 walk, 2 busy/gnaw, 1 idle, at native resolution,
// facing left) and the neighbor's head and hands over the fence (mood 0 calm, 1 cross, 2 furious).
// Port of the sandbox's art_props.js characters. Milestone: M7.

import { ramp, darkOf } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';

const FUR = ramp('#7c7a88', 5, 0.085), MASK = '#24202a', WHITE = '#ece8e2', NOSE = '#141018';

/**
 * @param {'walk'|'busy'|'idle'} kind @param {number} f frame index
 * @returns {HTMLCanvasElement} 46x30, feet at y 26, facing left
 */
export function coonFrame(kind, f) {
  return baked(`coon:${kind}:${f}`, () => {
    const pb = createPixelBuffer(46, 30), F = FUR, by = 26, bob = kind === 'walk' ? [0, -1, 0, -1][f] : kind === 'busy' ? [0, 1][f] : 0;
    for (let i = 0; i < 14; i++) { // ringed tail curling up behind
      const u = i / 13, tx = 39 - u * 2 + Math.sin(u * 3 + f) * 1.5, ty = by - 8 - u * 10 + bob;
      pb.disc(tx + i * 0.1, ty, 3.2 - u * 0.8, (x, y, dx, dy) => (((i / 2) | 0) % 2 ? MASK : F[dy < -0.2 ? 3 : 2]));
    }
    pb.disc(22, by - 9 + bob, 11, (x, y, dx, dy) => (dy > 0.75 ? null : F[dy < -0.5 && dx < 0.2 ? 4 : dy < -0.1 ? 3 : dy > 0.4 ? 1 : 2]));
    const ph = kind === 'walk' ? [[0, 2], [2, 0], [0, -2], [-2, 0]][f] : [0, 0];
    const legs = [[14, ph[0]], [19, -ph[0]], [27, ph[1]], [32, -ph[1]]];
    for (const [lx, sw] of legs) pb.rect(lx + sw, by - 4 + bob, 3, 5 - bob, F[lx > 25 ? 0 : 1]);
    for (const [lx, sw] of legs) pb.rect(lx + sw, by, 4, 1, MASK);
    const hx = 9, hy = by - 13 + bob + (kind === 'busy' ? 2 + f : 0);
    for (const ex of [hx - 3, hx + 4]) { pb.poly([[ex - 2, hy - 5], [ex + 1, hy - 11], [ex + 3, hy - 5]], F[1]); pb.set(ex + 1, hy - 8, WHITE); }
    pb.disc(hx, hy, 7, (x, y, dx, dy) => (dy > 0.35 && Math.abs(dx) < 0.5 ? WHITE : F[dy < -0.4 ? 4 : 3]));
    pb.fill(hx - 8, hy - 2, hx + 7, hy + 2, (x) => (Math.abs(x - hx) < 7 ? MASK : null));
    pb.rect(hx - 9, hy - 4, 18, 1, WHITE);
    for (const ex of [hx - 4, hx + 2]) { pb.set(ex, hy - 1, '#f4e8a0'); pb.set(ex + 1, hy - 1, '#ffffff'); }
    pb.disc(hx - 7, hy + 3, 2, NOSE);
    if (kind === 'busy') pb.rect(hx - 9, hy + 4, 4, 1, '#ffffff');
    pb.outline((p) => darkOf(p, 0.3));
    return pb.canvas();
  });
}

/** Neighbor's head in a red cap; brows and mouth by mood (0..2). 34x30. */
export function neighborImg(mood) {
  return baked('nbr:' + mood, () => {
    const pb = createPixelBuffer(34, 30), sk = ramp('#e0b090', 5, 0.08), cap = ramp('#c0402a', 5, 0.08);
    pb.disc(17, 18, 9.5, (x, y, dx) => sk[dx < -0.4 ? 3 : dx > 0.5 ? 1 : 2]);
    pb.disc(7, 19, 2.5, sk[1]); pb.disc(27, 19, 2.5, sk[1]);
    pb.disc(17, 12, 9, (x, y, dx, dy) => (dy > 0.15 ? null : cap[dx < -0.3 && dy < -0.5 ? 4 : 2]));
    pb.fill(17, 11, 33, 14, (x, y) => cap[y === 11 ? 3 : 1]);
    pb.rect(10, 11, 14, 1, cap[0]); pb.rect(15, 5, 4, 3, '#ffffff');
    for (const [ex, dir] of [[12, 1], [21, -1]]) {
      pb.rect(ex, 17, 3, 2, '#ffffff'); pb.set(ex + 1, 18, '#2a1a1a');
      pb.line(ex - 1, 15 - (mood ? -dir : 0), ex + 3, 15 + (mood ? dir : 0) * (mood > 1 ? 2 : 1), '#4a2a1a');
    }
    pb.rect(14, 24, 7, 1, mood > 1 ? '#7a2a2a' : '#9a5a4a');
    if (mood > 1) { pb.rect(15, 25, 5, 1, '#ffffff'); for (const [x, y] of [[26, 8], [28, 6], [27, 4]]) pb.set(x, y, '#ff6a5a'); }
    pb.set(17, 21, sk[0]); pb.set(18, 21, sk[1]);
    pb.outline((p) => darkOf(p, 0.35));
    return pb.canvas();
  });
}

/** One of the neighbor's hands gripping the fence top. 10x8. */
export function handImg() {
  return baked('nhand', () => {
    const pb = createPixelBuffer(10, 8), sk = ramp('#e0b090', 5, 0.08);
    pb.fill(1, 1, 9, 7, (x, y) => sk[y === 1 ? 3 : 2]);
    for (let i = 1; i < 4; i++) pb.set(1 + i * 2, 2, sk[1]);
    pb.outline((p) => darkOf(p, 0.35));
    return pb.canvas();
  });
}
