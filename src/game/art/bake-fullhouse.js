// Level 9's builds (M18), painted once from the wood textures: the bunk room's wall with the hole its
// window goes in, the window, the bunks, a flower box, the elevator car (back and front), its motor, and
// the guard rails. Used by draw-fullhouse.js, and by kit.items for what Luke carries. Milestone: M18.

import { ramp, mix, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { PLANK, FRAME, EDGE, woodFill, nail, bolt } from './bake-props.js';

const { steel: STEEL, wood: WOOD } = MATERIALS;
const WHITE = ramp('#dfe3e6', 5, 0.07), BRASS = ramp('#d8aa3c', 5, 0.12), PAINT = ramp('#4a86a0', 5, 0.09), TEAL = ramp('#5f9a8c', 5, 0.08);
const LEAVES = ramp('#4f8a3a', 5, 0.1), CLAY = ramp('#b0603c', 5, 0.09), BLOOMS = ['#f06a8c', '#ffd24a', '#ffffff', '#c86ad8', '#f08a3c'];
const BOARD = 13; // px, one wall board
/** The window in the bunk room's wall: px from the wall's left and top, and its size. */
export const BUNK_WINDOW = [46, 30, 32, 32];

const paint = (key, w, h, fn, ink = true) => baked(`full:${key}:${w}:${h}`, () => { const pb = createPixelBuffer(w, h); fn(pb, w, h); if (ink) pb.outline(EDGE); return pb.canvas(); });

/** Boarded wall painted sea green inside, a battened frame round the hole the window goes in. */
export const bunkWallImg = (w, h) => paint('wall', w, h, (pb) => {
  const tones = [TEAL.map((c) => mix(c, '#3a4a4a', 0.3)), TEAL.map((c) => mix(c, '#3a4a4a', 0.38)), TEAL.map((c) => mix(c, '#4a5a50', 0.24))];
  for (let y = 0, k = 0; y < h; y += BOARD, k++) woodFill(pb, 0, y, w, Math.min(BOARD, h - y), tones[(k * 5) % 3], k + 3);
  for (let x = 0; x < w; x += 42) { woodFill(pb, x, 0, 6, h, FRAME, x + 1, 0, true); nail(pb, x + 2.5, 9); nail(pb, x + 2.5, h - 10); }
  woodFill(pb, 0, h - 7, w, 7, FRAME, 6);
  const [x, y, ww, hh] = BUNK_WINDOW;
  woodFill(pb, x - 5, y - 5, ww + 10, hh + 10, FRAME, 3);
  pb.rect(x, y, ww, hh, 0); // open to the yard till the window goes in
}, false);

const pane = (pb, x, y, w, h) => {
  pb.fill(x, y, x + w, y + h, (px, py) => ((px - x) + (py - y) * 0.8) % 19 < 4 ? '#cfe6f2' : mix('#a8d0e8', '#7fb0d4', (py - y) / h));
  pb.rect(x + w / 2 - 1, y, 2, h, WHITE[3]); pb.rect(x, y + h / 2 - 1, w, 2, WHITE[3]);
};
/** The sash as carried, and as it sits in the wall. */
export const windowImg = (w = 34, h = 34) => paint('window', w, h, (pb) => { woodFill(pb, 1, 1, w - 2, h - 2, WHITE, 2); pane(pb, 4, 4, w - 8, h - 8); });

/** Two bunks on their posts, each with a quilt and a pillow, and a ladder at the foot. */
export const bunksImg = (w = 50, h = 74) => paint('bunks', w, h, (pb) => {
  const quilts = [['#e58aae', '#f4d06a'], ['#5a8ad0', '#f2efe4']];
  for (const x of [1, w - 6]) woodFill(pb, x, 1, 5, h - 2, WOOD, x + 2, 0, true);
  [26, 60].forEach((y, i) => {
    const [a, b] = quilts[i];
    woodFill(pb, 2, y, w - 4, 6, PLANK, y);
    pb.fill(5, y - 8, w - 6, y, (x, py) => ((Math.floor(x / 5) + Math.floor((py - y + 8) / 4)) % 2 ? a : b));
    pb.fill(w - 18, y - 12, w - 7, y - 7, (x, py) => (py > y - 8.5 ? '#c8ccd4' : '#f4f4f0'));
  });
  for (const x of [8, 17]) woodFill(pb, x, 28, 3, h - 30, PLANK, x, 0, true);
  for (let y = 36; y < h - 6; y += 9) woodFill(pb, 8, y, 12, 3, PLANK, y);
});

/** A long clay-red box spilling over with spring flowers. */
export const flowerBoxImg = (w = 40, h = 22) => paint('flowers', w, h, (pb) => {
  for (let x = 3; x < w - 2; x += 3) pb.disc(x, 9 + ((x * 7) % 4), 3.4, (px, py, dx, dy) => LEAVES[dx + dy < -0.4 ? 4 : dy > 0.4 ? 1 : 2]);
  for (let k = 0, x = 4; x < w - 3; k++, x += 5) { const y = 6 + ((k * 5) % 7), c = BLOOMS[(k * 3) % BLOOMS.length]; pb.disc(x, y, 2.3, c); pb.put(Math.round(x * pb.s), Math.round(y * pb.s), '#8a5a1c'); }
  woodFill(pb, 1, h - 10, w - 2, 9, CLAY, 4);
  nail(pb, 4, h - 6); nail(pb, w - 6, h - 6);
});

/** The car behind Luke: a slatted back, side posts, a plank roof with its lifting eye, the floor. */
export const carBackImg = (w, h) => paint('car', w, h + 6, (pb) => {
  for (let x = 4; x < w - 6; x += 9) woodFill(pb, x, 8, 3, h - 10, FRAME.map((c) => mix(c, '#2a1a18', 0.25)), x, 0, true);
  woodFill(pb, 2, 34, w - 4, 4, FRAME, 5);
  for (const x of [1, w - 6]) woodFill(pb, x, 6, 5, h - 4, WOOD, x + 1, 0, true);
  woodFill(pb, 0, 2, w, 7, PLANK, 8); woodFill(pb, 0, h, w, 6, PLANK, 2);
  pb.rect(w / 2 - 4, 0, 8, 3, STEEL[2]);
  for (const x of [3.5, w - 3.5]) { bolt(pb, x, 6); bolt(pb, x, h + 3); }
});
/** The gate in front of him: knee-high boards, painted. */
export const carFrontImg = (w) => paint('gate', w, 24, (pb) => {
  for (let x = 3; x < w - 6; x += 10) woodFill(pb, x, 2, 7, 20, PAINT, x, 0, true);
  woodFill(pb, 0, 4, w, 5, WOOD, 3); woodFill(pb, 0, 15, w, 5, WOOD, 4);
  for (const x of [4, w - 5]) { nail(pb, x, 6); nail(pb, x, 17); }
});

/** The motor: a finned barrel on its skid, with the cable drum on the end of its shaft. */
export const motorImg = (w = 34, h = 26) => paint('motor', w, h, (pb) => {
  woodFill(pb, 1, h - 6, w - 2, 5, FRAME, 3);
  pb.fill(3, 4, w - 13, h - 6, (x, y) => { const v = (y - 4) / (h - 10), fin = Math.floor(x) % 4 === 0; return PAINT[Math.max(0, Math.min(4, Math.round(4 - v * 4) - (fin ? 1 : 0)))]; });
  pb.rect(8, 1, 9, 4, STEEL[1]); pb.rect(w - 13, 11, 4, 4, STEEL[3]);
  pb.disc(w - 6, 13, 5.5, (x, y, dx, dy) => STEEL[dy < -0.3 ? 4 : dy > 0.4 ? 1 : 2]); pb.disc(w - 6, 13, 3.4, '#6a5236'); pb.disc(w - 6, 13, 1.2, STEEL[4]);
});

/** The fire pole: polished brass, lit from the left. `lying` for the one in his arms. */
export const poleImg = (len, lying = false) => paint(`pole:${lying}`, lying ? len : 6, lying ? 6 : len, (pb, w, h) => {
  pb.fill(1, 1, w - 1, h - 1, (x, y) => { const u = lying ? y - 1 : x - 1; return BRASS[u < 1 ? 3 : u < 2 ? 4 : u < 3 ? 2 : 1]; });
});

/** A run of guard rail: posts every 32 px, a cap, a mid rail and pickets. */
export const railImg = (w, h) => paint('rail', w, h, (pb) => {
  for (let x = 6; x < w - 4; x += 8) woodFill(pb, x, 5, 2.5, h - 8, PLANK, x, 0, true);
  woodFill(pb, 0, h - 9, w, 3, FRAME, 5);
  for (let x = 0; x < w; x += 32) woodFill(pb, Math.min(x, w - 5), 2, 5, h - 2, WOOD, x + 1, 0, true);
  if (w > 12) woodFill(pb, w - 5, 2, 5, h - 2, WOOD, 7, 0, true);
  woodFill(pb, 0, 0, w, 5, PLANK, 6);
}, false);

/** What Luke carries in Level 9, for kit.items. */
export const fullhouseItems = () => ({ motor: motorImg(), window: windowImg(), pole: poleImg(60, true), flowers: flowerBoxImg() });
