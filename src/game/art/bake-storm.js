// Level 8's builds and items, painted once from the wood textures and flat colours: the cabin wall
// with its window, the pink door, steel roofing, the gutter, the tarp, the heater, the shovel, the
// lantern and the battery bank. Used by draw-storm.js, and as item pictures through kit.items.
// Milestone: M17.

import { ramp, mix, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { PLANK, FRAME, EDGE, woodFill, nail, bolt } from './bake-props.js';

const { steel: STEEL, wood: WOOD } = MATERIALS;
const PINK = ramp('#e58aae', 5, 0.08), TARP = ramp('#3f7cc0', 5, 0.09), WHITE = ramp('#dfe3e6', 5, 0.07), RED = ramp('#c8483a', 5, 0.09), GREEN = ramp('#3f8f72', 5, 0.08);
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

/** The playhouse's pink door: planks, a heart cut in it, a brass knob. */
export const doorImg = (w, h) => paint('door', w, h, (pb) => {
  for (let k = 0; k < 3; k++) woodFill(pb, 1 + (k * (w - 2)) / 3, 1, (w - 2) / 3, h - 2, PINK, k, 0, true);
  woodFill(pb, 2, 14, w - 4, 7, PINK, 5); woodFill(pb, 2, h - 24, w - 4, 7, PINK, 6);
  const cx = w / 2, cy = 34;
  for (const dx of [-3, 3]) pb.disc(cx + dx, cy, 3.6, '#5a2a44');
  pb.poly([[cx - 6.4, cy + 1.4], [cx + 6.4, cy + 1.4], [cx, cy + 9]], '#5a2a44');
  pb.disc(w - 6, h * 0.55, 2, '#e8c050');
});

/** Ribbed steel roofing, seen along its edge: a lit top and a rib every 8 px. */
export const steelImg = (w, h = 7) => paint('steel', w, h, (pb) => {
  pb.fill(1, 1, w - 1, h - 1, (x, y) => { const rib = Math.floor(x) % 8; return y < 2 ? STEEL[4] : rib === 0 ? STEEL[4] : rib === 1 ? STEEL[0] : y > h - 3 ? STEEL[1] : STEEL[3]; });
});
export const gutterImg = (w) => paint('gutter', w, 7, (pb) => { pb.fill(1, 1, w - 1, 6, (x, y) => WHITE[y < 2 ? 4 : y < 4 ? 3 : 1]); for (let x = 10; x < w - 4; x += 28) pb.rect(x, 1, 1, 5, WHITE[0]); });
/** Folded, with a rope round it. */
const tarpImg = () => paint('tarp', 30, 14, (pb) => { pb.fill(1, 2, 29, 13, (x, y) => TARP[(Math.floor(y / 3) + (x > 24 ? 1 : 0)) % 2 ? 3 : 1]); pb.rect(9, 2, 1.5, 11, '#d9c08a'); pb.rect(20, 2, 1.5, 11, '#d9c08a'); });
/** Thrown over a machine w x h, tied down. */
export const drapeImg = (w, h) => paint('drape', w, h, (pb) => {
  pb.poly([[7, 2], [w * 0.4, 1], [w - 9, 3], [w - 1, h - 2], [w * 0.7, h - 5], [w * 0.45, h - 1], [w * 0.2, h - 5], [1, h - 2]], (x, y) => TARP[y < 5 ? 4 : Math.sin(x * 0.42 + y * 0.06) > 0.75 - y / h ? 2 : 1 + (y < h * 0.4 ? 1 : 0)]); // folds that open toward the hem
  for (let x = 3; x < w - 3; x += 1) pb.rect(x, h * 0.62 + Math.sin(x * 0.3) * 1.2, 1, 1, '#e0c890');
});
const heaterImg = () => paint('heater', 24, 23, (pb) => {
  pb.fill(1, 1, 23, 20, (x, y) => RED[y < 3 ? 4 : x > 20 ? 1 : 2]); pb.fill(4, 5, 20, 16, () => '#2a1a1c');
  for (let y = 6; y < 16; y += 3) pb.rect(5, y, 14, 1.5, '#8a6a5a');
  for (const x of [3, 18]) pb.rect(x, 20, 3, 2, '#2a2a30');
});
const shovelImg = () => paint('shovel', 40, 13, (pb) => { woodFill(pb, 6, 5, 22, 3, PLANK, 2); pb.rect(1, 2, 2.5, 9, RED[1]); pb.rect(3, 5, 4, 3, RED[2]); pb.fill(26, 1, 39, 12, (x, y) => (x > 37 ? STEEL[4] : RED[y < 4 ? 4 : y > 9 ? 1 : 3])); });
const lanternImg = () => paint('lantern', 14, 20, (pb) => {
  pb.line(4, 1, 9, 1, STEEL[1]); pb.line(3, 2, 3, 5, STEEL[1]); pb.line(10, 2, 10, 5, STEEL[1]);
  pb.fill(2, 5, 12, 8, () => PINK[2]); pb.fill(3, 8, 11, 16, (x, y) => (Math.hypot(x - 7, y - 12.5) < 2.6 ? '#fffbe0' : '#ffd878')); pb.fill(2, 16, 12, 19, () => PINK[1]);
});
/** Four cells on a tray, terminals up. */
const batteryImg = () => paint('battery', 34, 22, (pb) => {
  for (let k = 0; k < 3; k++) { const x = 2 + k * 10; pb.fill(x, 5, x + 10, 19, (px, y) => GREEN[y < 7 ? 4 : px > x + 8 ? 0 : 2]); pb.rect(x + 2, 2.5, 2, 3, '#d0503a'); pb.rect(x + 6, 2.5, 2, 3, '#2a2a30'); pb.rect(x + 2, 11, 5, 3, '#f0e8c8'); }
  pb.rect(1, 18.5, 32, 2.5, STEEL[1]); bolt(pb, 4, 19.5); bolt(pb, 30, 19.5);
});
/** The door as a load: flat, face up. */
const doorFlatImg = () => paint('doorflat', 40, 11, (pb) => { woodFill(pb, 1, 1, 38, 9, PINK, 3); pb.disc(33, 5, 1.6, '#e8c050'); });

/** A stack of roofing panels, for a pile. */
export const panelPileImg = (w, n) => paint(`panels:${n}`, w + 4, n * 7 + 6, (pb, W, h) => {
  for (const x of [6, w - 10]) woodFill(pb, x, h - 6, 8, 5, FRAME, x);
  for (let i = 0; i < n; i++) { const y = h - 13 - i * 7, dx = i % 2 ? 3 : 1; pb.fill(dx, y, dx + w, y + 6, (x, py) => (py < y + 1 ? STEEL[4] : Math.floor(x) % 8 === 0 ? STEEL[4] : Math.floor(x) % 8 === 1 ? STEEL[0] : STEEL[3])); }
});

/** Item pictures by kind, for kit.items. */
export const stormItems = () => ({ panel: steelImg(56, 8), door: doorFlatImg(), tarp: tarpImg(), gutter: gutterImg(50), heater: heaterImg(), shovel: shovelImg(), lantern: lanternImg(), battery: batteryImg() });
