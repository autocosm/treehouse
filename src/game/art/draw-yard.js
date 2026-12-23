// Level 7's back lot from the drawn sheets (gear.png) and the wood textures: the back fence and the
// gravel alley, the lumber truck with its load, the mud, the board track, the sycamore tower's
// framing, the zip line with its trolley and brake board, and the lumber cart with its load and tow
// bar. draw-express.js picks these when there is an art kit and draws its plain boxes when there is
// not: same inputs, same places. Milestone: art pass 2 for M16 (Mike, 2026-12-23).

import { blit, blitPart, stand, lineY, imgW, imgH } from '../engine.js';
import { cord, box } from './draw-lines.js';

const X = (x, v) => Math.round(x - v.x), Y = (y, v) => Math.round(y - v.y);
const POST = 9; // px, a 4x4 seen side on
const BED = { x: 6, w: 136, floor: 29 }; // px: the truck's bed on its sprite: from the tail, its length, floor above the wheels' line
const HEIGHT = { beam: 12, plank: 9, tv: 70, bricks: 31, hottub: 60 }, LENGTH = { beam: 76, plank: 44, tv: 113, bricks: 42, hottub: 97 };

/** Weathered pickets up to the gate, and the gate standing open, edge on. */
export function backFenceArt(ctx, kit, d, view) {
  const img = kit.sprites.backFence, x0 = d.x - (d.w ?? 300), w = Math.min(imgW(img), d.gate[0] - x0), y = Y(d.y, view) + 2;
  blitPart(ctx, img, 0, 0, w, imgH(img), X(x0, view), y - imgH(img));
  for (const gx of d.gate) blit(ctx, kit.timber(POST, 70, 2), X(gx, view) - 4, y - 71);
  blitPart(ctx, img, 15, 0, 6, imgH(img), X(d.gate[1], view) + 6, y - imgH(img)); // the leaf, swung back
}

/** Gravel from the curb to the edge of the level, every second length mirrored so it does not repeat. */
export function alleyArt(ctx, kit, d, view, right) {
  const img = kit.sprites.gravel, w = imgW(img) - 4, y = Y(d.y, view) - 4;
  for (let x = d.x, k = 0; x < right; x += w, k++) {
    const part = Math.min(w, right - x), sx = X(x, view);
    if (sx > 680 || sx + w < 0) continue;
    if (k % 2) { ctx.save(); ctx.translate(sx + part, y); ctx.scale(-1, 1); blitPart(ctx, img, 2, 0, part, imgH(img), 0, 0); ctx.restore(); } else blitPart(ctx, img, 2, 0, part, imgH(img), sx, y);
  }
  box(ctx, X(d.x, view) - 3, y, 6, 9, '#b9b3a6'); // the curb
}

/** Lay a stack of items in rows from the floor up, as many of a kind end to end as the bed is long. */
export function stackRows(stack, length) {
  const rows = [];
  for (const it of stack) {
    const len = LENGTH[it.kind] ?? 30, h = HEIGHT[it.kind] ?? 18, row = rows[rows.length - 1];
    if (row && row.kind === it.kind && row.used + len <= length) { row.used += len; row.n++; } else rows.push({ kind: it.kind, len, h, used: len, n: 1 });
  }
  let y = 0;
  return rows.flatMap((r) => { const at = y; y += r.h - 1; return Array.from({ length: r.n }, (_, i) => ({ kind: r.kind, x: i * r.len + r.len / 2, y: at })); });
}

/** The truck with its tailgate at x: the load stands in the bed, behind the stake sides. */
export function truckArt(ctx, kit, tr, x, y) {
  const load = [...tr.stack].sort((a, b) => (HEIGHT[b.kind] ?? 0) - (HEIGHT[a.kind] ?? 0)); // beams at the bottom, odd things on top
  for (const it of stackRows(load, BED.w)) if (kit.items[it.kind]) stand(ctx, kit.items[it.kind], x + BED.x + it.x, y - BED.floor - it.y);
  blit(ctx, kit.sprites.truck, x - 2, y - imgH(kit.sprites.truck) + 1);
}

/** Mud with standing water, over the ground. */
export function mudArt(ctx, kit, m, view) {
  const img = kit.sprites.mud, w = m.x1 - m.x0;
  blitPart(ctx, img, 0, 0, imgW(img), imgH(img), X(m.x0, view) - 2, Y(m.y, view) - 5, w + 4, imgH(img));
}

/** The board track and the kicker: planks on a stringer and posts (the board lane's own ramp), with a painted lip where it throws. */
export function boardwalkArt(ctx, kit, r, view) {
  const b = kit.stair(r);
  blit(ctx, b.img, b.x - view.x, b.y - view.y);
  if (!r.lip) return;
  const up = r.y0 < r.y1, hx = X(up ? r.x0 : r.x1, view), hy = Y(Math.min(r.y0, r.y1), view);
  for (let i = 0; i < 3; i++) box(ctx, hx + (up ? i * 5 : -5 - i * 5), hy - 2 + i, 5, 3, i % 2 ? '#f4ead0' : '#d8402e');
}

/** A tower's framing in Luke's order: posts, beam, joists (the flooring is tiles). */
export function framingArt(ctx, kit, d, view, ground) {
  const x0 = X(d.x0, view), x1 = X(d.x1, view), y = Y(d.y, view), w = x1 - x0;
  if (d.stage === 'posts') for (const x of [x0 + 5, x1 - 5 - POST]) blit(ctx, kit.timber(POST, ground - d.y - 8, 1), x, y + 8);
  else if (d.stage === 'beam') blit(ctx, kit.timber(w, 9, 3), x0, y + 8);
  else if (d.stage === 'joists') { for (let x = x0 + 3; x < x1 - 5; x += 13) blit(ctx, kit.timber(5, 9, x % 3), x, y); } // joist ends every 13 px, like every deck's
}

/** The steel rope between its anchor blocks, the trolley (Luke hangs from it when he rides) and the padded brake board. */
export function zipArt(ctx, kit, sim, z, view) {
  const L = z.line, pts = [];
  for (let i = 0; i <= 24; i++) { const x = L.x0 + ((L.x1 - L.x0) * i) / 24; pts.push([x - view.x, lineY(L, x) - view.y]); }
  for (const [x, y] of [[L.x0, L.y0], [L.x1, L.y1]]) blit(ctx, kit.timber(10, 16, 4), X(x, view) - 5, Y(y, view) - 8);
  cord(ctx, pts, 1.5, '#aab2bd', '#23242c');
  if (z.brake) blit(ctx, kit.sprites.brake, X(L.x1, view) - 16, Y(z.bottom, view) - imgH(kit.sprites.brake), L.x1 < L.x0);
  const p = sim.player, lo = Math.min(L.x0, L.x1), hi = Math.max(L.x0, L.x1), dir = Math.sign(L.x1 - L.x0);
  const tx = p.zip ? p.zip.x : z.trolley === 'bottom' ? L.x1 - dir * 14 : z.trolley === 'top' ? L.x0 + dir * 12 : null;
  if (tx == null) return;
  ctx.save();
  ctx.translate(tx - view.x, lineY(L, Math.max(lo, Math.min(hi, tx))) - view.y);
  ctx.rotate(Math.atan2(L.y1 - L.y0, L.x1 - L.x0) + (dir < 0 ? Math.PI : 0));
  const img = kit.sprites.trolley; blitPart(ctx, img, 0, 0, imgW(img), imgH(img), -imgW(img) / 2, -6);
  ctx.restore();
}

/** The lumber cart: its load tips on the springs behind the side board, and the tow bar runs to Luke's hand. */
export function cartArt(ctx, kit, sim, c, view) {
  const x = X(c.x, view), y = Y(c.y, view), img = kit.sprites.cart;
  ctx.save(); ctx.translate(x, y - 10); ctx.rotate(c.tip * 0.5);
  let h = 0;
  for (const it of c.stack) { const pic = kit.items[it.kind]; if (!pic) continue; blitPart(ctx, pic, 0, 0, imgW(pic), imgH(pic), -imgW(pic) / 2, -4 - h - imgH(pic)); h += (HEIGHT[it.kind] ?? imgH(pic)) - 1; }
  ctx.restore();
  if (c.hitched) {
    const p = sim.player, hx = p.body.x + p.body.w / 2, side = Math.sign(c.x - hx) || 1;
    cord(ctx, [[x - side * 22, y - 14], [x - side * 29, y - 14], [X(hx, view) + side * 8, Y(p.body.y + p.body.h, view) - 24]], 2, '#8b929c', '#1d1c22');
    box(ctx, X(hx, view) + side * 8 - 2, Y(p.body.y + p.body.h, view) - 27, 4, 6, '#2c2c34'); // the grip
  }
  stand(ctx, img, x, y + 1);
}
