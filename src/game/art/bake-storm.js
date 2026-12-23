// Level 8's builds, painted once from the wood textures: the cabin wall with its window, and steel
// roofing (on the roof, in the hand and in a pile). The door, gutter, tarp, heater, shovel, lantern
// and battery bank are drawn sprites (assets/sprites/gear.png). Used by draw-storm.js and kit.items.
// Milestone: M17.

import { ramp, mix, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { PLANK, FRAME, EDGE, woodFill, nail } from './bake-props.js';

const { steel: STEEL, wood: WOOD } = MATERIALS;
const PINK = ramp('#e58aae', 5, 0.08), WHITE = ramp('#dfe3e6', 5, 0.07);
const BOARD = 13; // px, one wall board

const paint = (key, w, h, fn, ink = true) => baked(`storm:${key}:${w}:${h}`, () => { const pb = createPixelBuffer(w, h); fn(pb, w, h); if (ink) pb.outline(EDGE); return pb.canvas(); });

/** Upright boards with battens top and bottom, and a window at `win` (px from the wall's left and top). */
export const wallImg = (w, h, win) => paint(`wall:${win}`, w, h, (pb) => {
  const tones = [PLANK.map((c) => mix(c, '#7a4a34', 0.32)), PLANK.map((c) => mix(c, '#6a4030', 0.4)), WOOD.map((c) => mix(c, '#6a4030', 0.2))];
  for (let x = 0, k = 0; x < w; x += BOARD, k++) { woodFill(pb, x, 0, Math.min(BOARD, w - x), h, tones[(k * 7) % 3], k + 2, 0, true); nail(pb, x + 6, 8); nail(pb, x + 6, h - 9); }
  woodFill(pb, 0, 3, w, 6, FRAME, 4); woodFill(pb, 0, h - 10, w, 7, FRAME, 6);
  const [x, y, ww, hh] = win;
  woodFill(pb, x - 5, y - 5, ww + 10, hh + 10, WHITE, 3);
  pb.fill(x, y, x + ww, y + hh, (px, py) => ((px - x) + (py - y) * 0.8) % 21 < 4 ? '#8fa6bd' : mix('#6f88a4', '#465a78', (py - y) / hh));
  for (const [cx, dir] of [[x, 1], [x + ww, -1]]) pb.poly([[cx, y], [cx + dir * 11, y], [cx + dir * 4, y + hh * 0.7], [cx, y + hh * 0.8]], (px) => PINK[Math.floor(px * 0.8) % 2 ? 3 : 2]); // her old curtains
  pb.rect(x + ww / 2 - 1, y, 2, hh, WHITE[3]); pb.rect(x, y + hh / 2 - 1, ww, 2, WHITE[3]);
}, false);

/** Ribbed steel roofing, seen along its edge: a lit top and a rib every 8 px. */
export const steelImg = (w, h = 7) => paint('steel', w, h, (pb) => {
  pb.fill(1, 1, w - 1, h - 1, (x, y) => { const rib = Math.floor(x) % 8; return y < 2 ? STEEL[4] : rib === 0 ? STEEL[4] : rib === 1 ? STEEL[0] : y > h - 3 ? STEEL[1] : STEEL[3]; });
});

/** A stack of roofing panels, for a pile. */
export const panelPileImg = (w, n) => paint(`panels:${n}`, w + 4, n * 7 + 6, (pb, W, h) => {
  for (const x of [6, w - 10]) woodFill(pb, x, h - 6, 8, 5, FRAME, x);
  for (let i = 0; i < n; i++) { const y = h - 13 - i * 7, dx = i % 2 ? 3 : 1; pb.fill(dx, y, dx + w, y + 6, (x, py) => (py < y + 1 ? STEEL[4] : Math.floor(x) % 8 === 0 ? STEEL[4] : Math.floor(x) % 8 === 1 ? STEEL[0] : STEEL[3])); }
});

/** Item pictures by kind, for kit.items (the storm's other loads are on the gear sheet). */
export const stormItems = () => ({ panel: steelImg(56, 8) });
