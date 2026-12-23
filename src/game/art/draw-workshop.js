// Level 10 (Sound Check, M19) drawing: the workshop and the drum loft (walls, double doors that swing open
// as Luke or the cart comes near, the bench, the one-wheel's dock, quilts and the mattress on the walls,
// the drum kit), the chain hoist with its hatches, and the neighbor in the yard. Posts, beam, joists and
// flooring are drawn by their own spawns and tiles (draw-yard.js). With no kit (greybox) the same pieces
// are plain boxes. What stands is read from sim.applied and sim.drums. Milestone: M19.

import { blit, blitPart, stand, imgW, imgH, drawFrame } from '../engine.js';
import { box, cord } from './draw-lines.js';
import { frameAt } from './sprites.js';
import { FONTS } from '../ui/fonts.js';
import { drawCarried } from './draw-world.js';
import { roomWallImg, doorLeafImg, hatchImg, DOORWAY } from './bake-workshop.js';
import { yardClip, inChair } from '../entities/neighbor-yard.js';
import { kitReady } from '../entities/drums.js';

const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);
const onScreen = (x0, x1, view) => x1 >= view.x - 60 && x0 <= view.x + 700;
const DECK = 17, HATCH = 44, GANTRY = 66;   // px: a deck's depth, a hatch's width, the hoist's gantry over the top deck
const DOOR_FROM = 150, DOOR_OPEN = 80;      // px from the doorway's middle: the doors start to swing, stand open
const EDGE = 36;                            // px, a television's box seen from the end
const QUILTS = [26, 176], MATTRESS = 208;   // px from the loft's left wall: the quilts' middles, the mattress standing on its end
const PART_AT = { kick: [8, 0], toms: [-22, 0], cymbals: [32, 0] }; // px from the kit's middle, before it is one kit

/** Additions layer, behind everything in the rooms: the two walls and what hangs on them. */
export function drawWorkshop(ctx, kit, sim, view) {
  const n = sim.structure.get('l10-walls'), rects = n?.meta.rects.filter((r) => r.tile) ?? [];
  const has = (id) => sim.applied.includes(id);
  rects.forEach((r, i) => {
    if (!onScreen(r.x, r.x + r.w, view)) return;
    const x0 = X(r.x, view), floor = Y(r.y + r.h, view), top = Y(r.y, view) - 32 + DECK, h = floor - top, shop = i === 1;
    if (kit) blit(ctx, roomWallImg(shop ? 'shop' : 'loft', r.w, h), x0, top);
    else { box(ctx, x0, top, r.w, h, shop ? '#6a7264' : '#3f5668'); if (shop) { ctx.fillStyle = '#a8c8d8'; ctx.fillRect(x0 + DOORWAY[0], floor - DOORWAY[2], DOORWAY[1], DOORWAY[2]); } }
    if (shop) { if (has('l10-doors')) doors(ctx, kit, sim, x0 + DOORWAY[0], floor, r.x + DOORWAY[0] + DOORWAY[1] / 2); return; }
    if (kit) for (const dx of [2, r.w - 10]) blit(ctx, kit.timber(8, h, 1), x0 + dx, top); // the corner posts, in front of the boards
    if (has('l10-quilts')) for (const dx of QUILTS) if (kit) stand(ctx, kit.sprites.quilt, x0 + dx, top + 62); else box(ctx, x0 + dx - 22, top + 18, 44, 42, '#7a8ad0');
    if (has('l10-mattress')) upright(ctx, kit, x0 + MATTRESS, floor);
  });
  const B = sim.bench;
  if (B && onScreen(B.x - 40, B.x + 40, view)) { if (kit) stand(ctx, kit.sprites.workbench, X(B.x, view), Y(B.y + 1, view)); else box(ctx, X(B.x - 36, view), Y(B.y - 26, view), 72, 26, '#c08a4a'); }
  for (const o of sim.outlets) if (o.dock && onScreen(o.x - 30, o.x + 30, view)) {
    if (kit) stand(ctx, kit.sprites.dock, X(o.x, view), Y(o.y + 1, view)); else box(ctx, X(o.x - 16, view), Y(o.y - 14, view), 32, 14, '#4a5a6a');
    ctx.fillStyle = o.charging ? '#ffb45a' : sim.power?.gen?.running && !sim.power.tripped ? '#8fe08a' : '#5a3a3a'; ctx.fillRect(X(o.x, view) - 1, Y(o.y, view) - 15, 3, 2);
  }
}

/** How far open the doors stand, 0..1: nobody has to push them. */
function openness(sim, mid) {
  const b = sim.player.body, far = Math.min(Math.abs(b.x + b.w / 2 - mid), ...(sim.carts ?? []).map((c) => Math.abs(c.x - mid)));
  return Math.max(0, Math.min(1, (DOOR_FROM - far) / (DOOR_FROM - DOOR_OPEN)));
}

function doors(ctx, kit, sim, x, floor, mid) {
  const [, w, h] = DOORWAY, leaf = Math.round((w / 2) * (1 - 0.78 * openness(sim, mid))), top = floor - h;
  if (!kit) { box(ctx, x, top, leaf, h, '#a8443a'); box(ctx, x + w - leaf, top, leaf, h, '#a8443a'); return; }
  const img = doorLeafImg();
  blitPart(ctx, img, 0, 0, imgW(img), imgH(img), x, top, leaf, h);
  ctx.save(); ctx.translate(x + w, 0); ctx.scale(-1, 1); blitPart(ctx, img, 0, 0, imgW(img), imgH(img), 0, top, leaf, h); ctx.restore();
}

/** The mattress on its end against the wall on the neighbor's side. */
function upright(ctx, kit, x, floor) {
  if (!kit) { box(ctx, x - 15, floor - 76, 30, 76, '#d8d0e8'); return; }
  const img = kit.sprites.mattress, w = imgW(img), h = imgH(img);
  ctx.save(); ctx.translate(x, floor + 1); ctx.rotate(-Math.PI / 2); ctx.drawImage(img, 0, -h / 2, w, h); ctx.restore();
}

/** Additions layer, over the walls: the stool and the kit, or the parts of it that are up. */
export function drawDrums(ctx, kit, sim, view) {
  const d = sim.drums, parts = d ? Object.keys(d.parts) : [];
  if (!parts.length || !onScreen(d.x - 60, d.x + 60, view)) return;
  const x = X(d.x, view), y = Y(d.y, view) + 1, hit = d.playing && Math.floor(sim.t * 9) % 2 ? 1 : 0; // it jumps to the beat
  if (kitReady(sim)) {
    if (kit) { stand(ctx, kit.sprites.stool, X(d.seat, view), y); stand(ctx, kit.sprites.drumkit, x + hit * 0.5, y - hit * 0.5); } else { box(ctx, X(d.seat - 8, view), y - 22, 16, 22, '#3a3a44'); box(ctx, x - 40, y - 40 - hit, 80, 40, '#b8323a'); }
    return;
  }
  for (const k of parts) { const [dx, dy] = PART_AT[k]; if (kit) stand(ctx, kit.sprites[k], x + dx, y + dy); else box(ctx, x + dx - 14, y - 34, 28, 34, '#b8323a'); }
}

/** Additions layer: the chain hoist's gantry on the top deck, the hatches, the hoist, its chain and the pallet. */
export function drawChainHoist(ctx, kit, sim, view) {
  const c = sim.pulley;
  if (!c?.chain || !onScreen(c.x - 40, c.x + 40, view)) return;
  const x = X(c.x, view), top = Y(c.top, view), y = Y(c.y, view), head = top - GANTRY;
  for (const deck of [c.top, ...c.stops]) if (kit) blit(ctx, hatchImg(HATCH, DECK), x - HATCH / 2, Y(deck, view)); else box(ctx, x - HATCH / 2, Y(deck, view), HATCH, DECK, '#1c1620');
  for (const dx of [-HATCH / 2 - 3, HATCH / 2 - 4]) if (kit) blit(ctx, kit.timber(7, GANTRY), x + dx, head); else box(ctx, x + dx, head, 6, GANTRY, '#8a6a44');
  if (kit) blit(ctx, kit.timber(HATCH + 20, 9, 2), x - HATCH / 2 - 10, head - 6); else box(ctx, x - HATCH / 2 - 10, head - 6, HATCH + 20, 8, '#8a6a44');
  const sway = c.sway ?? 0, rim = y - 24;
  cord(ctx, [[x, head + 26], [x + sway, rim]], 1.5, '#8a94a0', '#1c1a20');
  ctx.setLineDash([2, 2]); ctx.strokeStyle = '#d6dde6'; ctx.beginPath(); ctx.moveTo(x, head + 30); ctx.lineTo(x + sway, rim); ctx.stroke(); ctx.setLineDash([]);
  cord(ctx, [[x + sway - 17, y - 5], [x + sway, rim], [x + sway + 17, y - 5]], 1.5, '#8a94a0', '#1c1a20');
  if (kit) stand(ctx, kit.sprites.hoist, x, head + 4 + imgH(kit.sprites.hoist)); else box(ctx, x - 6, head + 4, 12, 20, '#d8a030');
  let up = 0;
  for (const it of c.stack) {
    const big = kit && it.kind === 'tv' ? kit.items.tv : null; // M20: it only fits the hatch edge on
    if (big) ctx.drawImage(big, x + sway - EDGE / 2, y - 5 - up - imgH(big), EDGE, imgH(big)); else drawCarried(ctx, kit, it.kind, x + sway, y - 5 - up);
    up += 9;
  }
  if (kit) blit(ctx, kit.timber(40, 6, 3), x + sway - 20, y - 5); else box(ctx, x + sway - 20, y - 5, 40, 5, '#9a7040');
}

/** Entities layer, behind Luke: the neighbor, the lawn chair, the glass, and what they have to say. */
export function drawYardNeighbor(ctx, kit, sim, view) {
  const n = sim.neighbor?.yard;
  if (!n) return;
  const cx = X(n.chair.x, view), cy = Y(n.chair.y, view) + 1, x = X(n.x, view), y = Y(n.y, view) + 1;
  if (onScreen(n.chair.x - 40, n.chair.x + 40, view)) {
    if (!inChair(n)) { if (kit) stand(ctx, kit.sprites.lawnchair, cx, cy, true); else box(ctx, cx - 14, cy - 18, 28, 18, '#3f8f62'); }
    if (n.lemonade && kit) stand(ctx, kit.sprites.lemonade, cx - 32, cy);
  }
  if (!onScreen(n.x - 40, n.x + 40, view)) return;
  if (kit) drawFrame(ctx, kit.neighbor, frameAt(kit.neighbor, yardClip(n), n.fsm.time), x, y, n.face < 0);
  else { box(ctx, x - 10, y - (inChair(n) ? 40 : 60), 20, inChair(n) ? 40 : 60, '#d8c06a'); box(ctx, x - 9, y - (inChair(n) ? 46 : 66), 18, 6, '#c8302a'); }
  if (n.lineT <= 0 || !n.line) return;
  const w = FONTS.body.measure(n.line) + 8, bx = x - Math.round(w / 2), by = y - 94;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, w, 14); FONTS.body.draw(ctx, n.line, bx + 4, by + 3, '#2a2236');
}
