// Level 10's builds (M19), painted once from the wood textures: the walls of the workshop and the drum
// loft over it, the workshop's double doors (one leaf), and the hatch the chain hoist runs through. The
// kit, the bench, the quilts and the rest come from the sheet assets/sprites/soundcheck.png. Used by
// draw-workshop.js. Milestone: M19.

import { ramp, mix, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { PLANK, FRAME, EDGE, woodFill, nail, bolt } from './bake-props.js';

const { steel: STEEL } = MATERIALS;
const RED = ramp('#a8443a', 5, 0.09), WHITE = ramp('#e4ded0', 5, 0.07);
const PAINTS = { shop: ramp('#8f9a80', 5, 0.07), loft: ramp('#4f7088', 5, 0.08) };
const BOARD = 14; // px, one wall board
/** The doorway in the workshop's back wall: px from the wall's left edge, its width and height (it stands on the ground). */
export const DOORWAY = [6, 82, 88];

const paint = (key, w, h, fn, ink = true) => baked(`shop:${key}:${w}:${h}`, () => { const pb = createPixelBuffer(w, h); fn(pb, w, h); if (ink) pb.outline(EDGE); return pb.canvas(); });

/** A boarded wall, in the shade of the deck over it: 'shop' has the doorway in it, 'loft' has none. */
export const roomWallImg = (room, w, h) => paint(`wall-${room}`, w, h, (pb) => {
  const tones = [0.34, 0.42, 0.28].map((k) => PAINTS[room].map((c) => mix(c, '#2c2a34', k)));
  for (let x = 0, k = 0; x < w; x += BOARD, k++) woodFill(pb, x, 0, Math.min(BOARD, w - x), h, tones[(k * 5) % 3], k + 3, 0, true);
  for (const y of [8, h - 16]) { woodFill(pb, 0, y, w, 6, FRAME.map((c) => mix(c, '#2c2a34', 0.25)), y); for (let x = 7; x < w; x += BOARD * 2) nail(pb, x, y + 3); }
  if (room !== 'shop') return;
  const [x, dw, dh] = DOORWAY;
  woodFill(pb, x - 5, h - dh - 6, dw + 10, 6, FRAME, 4);
  woodFill(pb, x - 5, h - dh, 5, dh, FRAME, 2, 0, true); woodFill(pb, x + dw, h - dh, 5, dh, FRAME, 5, 0, true);
  pb.rect(x, h - dh, dw, dh, 0); // open to the yard
}, false);

/** One leaf of the double doors: red boards, a pale frame and brace, two strap hinges on its left edge. */
export const doorLeafImg = (w = DOORWAY[1] / 2, h = DOORWAY[2]) => paint('leaf', w, h, (pb) => {
  for (let x = 1, k = 0; x < w - 1; x += 8, k++) woodFill(pb, x, 1, Math.min(8, w - 1 - x), h - 2, RED, k + 2, 0, true);
  const slope = (h / 2 - 8) / (w - 6);
  for (const [y0, dir] of [[h / 2 - 4, -1], [h / 2 + 4, 1]]) for (let x = 3; x < w - 3; x += 0.5) pb.rect(x, y0 + dir * (x - 3) * slope - 2, 0.5, 4, WHITE[dir < 0 ? 3 : 2]);
  for (const y of [1, h / 2 - 3, h - 6]) woodFill(pb, 1, y, w - 2, 5, WHITE, y);
  woodFill(pb, 1, 1, 4, h - 2, WHITE, 3, 0, true); woodFill(pb, w - 5, 1, 4, h - 2, WHITE, 5, 0, true);
  for (const y of [10, h - 14]) { pb.rect(0, y, 13, 3, '#2a2a32'); nail(pb, 4, y + 1.5); nail(pb, 10, y + 1.5); }
});

/** The hatch in a deck: a dark hole in a frame, under a steel grating that swings away for the load, as deep as the deck. */
export const hatchImg = (w, h) => paint('hatch', w, h, (pb) => {
  pb.rect(0, 0, w, h, '#1c1620');
  woodFill(pb, 0, 0, 4, h, PLANK, 2, 0, true); woodFill(pb, w - 4, 0, 4, h, PLANK, 5, 0, true);
  pb.rect(0, 0, w, 4, STEEL[1]); for (let x = 5; x < w - 5; x += 4) pb.rect(x, 1, 2, 2, STEEL[3]); // the grating he can stand on
  bolt(pb, 2, 7); bolt(pb, w - 2, 7);
});
