// Sprite drawing for the world with a baked art kit (kit.js): decor and oaks, stations and piles,
// loose items, pickups, raccoons, the neighbor and fence, slopes and stairs, the rope bridge, the
// pulley crate (M12: its stack, swinging), lumber racks, collapse debris, foreground bushes. Same inputs as the greybox draws in entities/.
// Milestone: M7. M9: the stair tree, limbs, supports and hung lights (draw-trees.js); stair posts
// reach down to the flight, deck or ground below.

import { drawNightItem } from './draw-night.js';
import { blit } from '../engine.js';
import { drawPoplarArt, drawPoplarCanopy, drawLimbArt, drawSupportArt, drawLightsArt } from './draw-trees.js';
export { drawBranchesArt } from './draw-trees.js';
import { drawBucketShape } from '../entities/bucket.js';

const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);
const onScreen = (x, w, view) => x + w > view.x - 40 && x < view.x + 680;

/**
 * Back decor (TREES layer): the stair tree and its limbs first, then the house, oak trunks and
 * canopies, playhouse, outlet, supports, string lights, sign, hammock.
 */
export function drawDecorArt(ctx, kit, world, view, sim = null) {
  const all = [...world.query('deco')].map((id) => world.get(id, 'deco'));
  for (const d of all) if (d.type === 'poplar') drawPoplarArt(ctx, kit, d, view);
  for (const d of all) if (d.type === 'limb') drawLimbArt(ctx, kit, d, view, sim);
  for (const d of all) if (d.type === 'poplar') drawPoplarCanopy(ctx, kit, d, view);
  for (const d of all) {
    if (d.type === 'support') { if (sim) drawSupportArt(ctx, kit, sim, d, view); }
    else if (d.type === 'house') { const h = kit.house(d); if (onScreen(h.x, h.img.width, view)) blit(ctx, h.img, h.x - view.x, h.y - view.y); }
    else if (d.type === 'oak') {
      const o = kit.oak(d);
      if (!onScreen(o.x, o.trunk.width, view)) continue;
      blit(ctx, o.trunk, o.x - view.x, o.y - view.y); blit(ctx, o.canopy, o.x - view.x, o.y - view.y);
    } else if (d.type === 'playhouse') blit(ctx, kit.sprites.playhouse, X(d.x - 6, view), Y(d.y - 113, view));
    else if (d.type === 'outlet') blit(ctx, kit.sprites.outlet, X(d.x - 7, view), Y(d.y - 20, view));
    else if (d.type === 'sign') blit(ctx, kit.sprites.sign, X(d.x - 26, view), Y(d.y - 45, view));
    else if (d.type === 'lights') drawLightsArt(ctx, kit, d, view);
    else if (d.type === 'hammock') drawHammock(ctx, d, view);
    else if (d.type === 'bench') drawBench(ctx, d, view); // M12 workbench
  }
}

function drawHammock(ctx, d, view) {
  const x0 = X(d.x, view), x1 = X(d.x + d.w, view), yt = Y(d.y - 40, view), yb = Y(d.y - 6, view);
  ctx.strokeStyle = '#d8c090'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x0, yt - 8); ctx.lineTo(x0, yt); ctx.moveTo(x1, yt - 8); ctx.lineTo(x1, yt); ctx.stroke();
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = ['#e07a6a', '#f0d070', '#6ab0c8', '#e07a6a'][k]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, yt + k); ctx.quadraticCurveTo((x0 + x1) / 2, yb + k * 2, x1, yt + k); ctx.stroke();
  }
  ctx.lineWidth = 1;
}

/** Front stations: lumber piles, the toolbox, the saw on its sawhorse. */
export function drawStationsArt(ctx, kit, world, view) {
  for (const id of world.query('pile')) {
    const p = world.get(id, 'pile');
    if (p.count <= 0) continue;
    const img = kit.pile(p);
    blit(ctx, img, X(p.x, view), Y(p.y - img.height + 1, view));
  }
  for (const id of world.query('station')) {
    const s = world.get(id, 'station');
    if (s.type === 'toolbox') blit(ctx, kit.sprites.toolbox, X(s.x - 1, view), Y(s.y - 22, view));
    else { blit(ctx, kit.sprites.sawhorse, X(s.x - 1, view), Y(s.y - 30, view)); blit(ctx, kit.sprites.saw, X(s.x + 13, view), Y(s.y - 50, view)); }
  }
}

/** Loose items on the ground. */
export function drawItemsArt(ctx, kit, world, view, colours) {
  for (const id of world.query('item', 'body')) {
    const b = world.get(id, 'body'), it = world.get(id, 'item');
    drawCarried(ctx, kit, it.kind, b.x + b.w / 2 - view.x, b.y + b.h - view.y, colours);
  }
}

/**
 * Draw an item centred on x with its bottom at y (screen px); used for loose and held items.
 */
export function drawCarried(ctx, kit, kind, x, y, colours = {}) {
  const img = kit.items[kind];
  if (img) { blit(ctx, img, x - img.width / 2, y - img.height + (kind === 'sign' ? 0 : 1)); return; }
  if (kind === 'lights') { // a coil of string lights
    ctx.fillStyle = '#2a2230'; ctx.fillRect(Math.round(x - 9), Math.round(y - 9), 18, 8);
    const cols = ['#ffe7a0', '#ff9a8a', '#a0e0ff', '#b8f0a0'];
    for (let i = 0; i < 4; i++) { ctx.fillStyle = cols[i]; ctx.fillRect(Math.round(x - 8 + i * 4), Math.round(y - 8 + (i % 2) * 3), 3, 3); }
    return;
  }
  if (kind === 'bucket') { drawBucketShape(ctx, Math.round(x), Math.round(y), false); return; } // M12
  if (drawNightItem(ctx, kind, x, y)) return; // M15: the winch crate, the lunch cooler
  if (kind === 'hammock') {
    ctx.fillStyle = '#e07a6a'; ctx.fillRect(Math.round(x - 14), Math.round(y - 9), 28, 8);
    ctx.fillStyle = '#f0d070'; ctx.fillRect(Math.round(x - 14), Math.round(y - 6), 28, 2);
    return;
  }
  ctx.fillStyle = colours[kind] ?? '#c8a070'; ctx.fillRect(Math.round(x - 10), Math.round(y - 10), 20, 10);
}

/** Pickups bob in place. */
export function drawPickupsArt(ctx, kit, world, view, t) {
  for (const id of world.query('pickup')) {
    const q = world.get(id, 'pickup');
    if (q.taken || q.kind === 'loot' || q.kind === 'horn') continue; // M14: crow loot is drawn in draw-autumn.js, M15: the horn in draw-night.js
    const img = kit.sprites[q.kind] ?? kit.sprites.token, bob = Math.round(Math.sin(t * 3 + q.x) * 2);
    blit(ctx, img, X(q.x - img.width / 2, view), Y(q.y - img.height - 4, view) + bob);
  }
}

/** Raccoons: walk cycle while moving, busy frames while gnawing, idle otherwise. */
export function drawRaccoonsArt(ctx, kit, world, view, t) {
  for (const id of world.query('raccoon')) {
    const c = world.get(id, 'raccoon');
    if (c.fsm.state === 'hidden') continue;
    const moving = Math.abs(c.body.vx) > 5, busy = c.gnawing && c.fsm.state === 'gnaw';
    const img = busy ? kit.coon('busy', Math.floor(t * 6) % 2) : moving ? kit.coon('walk', Math.floor(t * (c.fsm.state === 'flee' ? 14 : 9)) % 4) : kit.coon('idle', 0);
    blit(ctx, img, X(c.body.x + c.body.w / 2 - 23, view), Y(c.body.y + c.body.h - 27, view), c.face > 0);
  }
}

/** The neighbor's fence, and the neighbor rising over it when cross. */
export function drawNeighborArt(ctx, kit, n, view, anger = 0) {
  if (!n) return;
  const fence = kit.fence(112), fx = X(n.x - 56, view), fy = Y(n.y - fence.height + 1, view);
  if (n.up > 0) {
    const rise = Math.min(1, n.up * 3, (3.5 - Math.min(3.5, n.up)) * 6 + 0.01);
    const img = kit.neighbor(anger > 0.3 ? 2 : 1);
    blit(ctx, img, X(n.x - 17, view), fy + 10 - Math.round(26 * rise));
  }
  blit(ctx, fence, fx, fy);
  if (n.up > 0) { blit(ctx, kit.sprites.hand, X(n.x - 20, view), fy + 6); blit(ctx, kit.sprites.hand, X(n.x + 10, view), fy + 6); }
  if (n.up > 0 && n.line && n.up < 3.3) {
    ctx.font = '8px monospace';
    const w = Math.ceil(ctx.measureText(n.line).width) + 8, bx = X(n.x, view) - Math.round(w / 2), by = fy - 44;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, w, 14); ctx.fillStyle = '#2a2236'; ctx.fillText(n.line, bx + 4, by + 10);
  }
}

/** Terrain wedges and stair ramps (the bridge draws itself). */
export function drawRampsArt(ctx, kit, ramps, view) {
  for (const r of ramps) {
    if (r.walkable || r.art) continue; // M16: the board track draws itself (draw-express.js)
    const b = r.kind === 'terrain' ? kit.wedge(r) : kit.stair(r);
    if (onScreen(b.x, b.img.width, view)) blit(ctx, b.img, b.x - view.x, b.y - view.y);
  }
}

/** Rope bridge: ropes along the chain, a plank per link, the railing rope and the stake. */
export function drawBridgeArt(ctx, kit, sim, view) {
  const A = sim.bridgeAnchor;
  if (!A) return;
  const br = sim.bridge;
  const pts = br ? br.chain.points : [{ x: A.ax, y: A.ay }, { x: (A.ax + A.bx) / 2, y: (A.ay + A.by) / 2 + 30 }, { x: A.bx, y: A.by }];
  ctx.strokeStyle = '#c8b080'; ctx.lineWidth = 1;
  ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(X(q.x, view), Y(q.y, view) + 3) : ctx.moveTo(X(q.x, view), Y(q.y, view) + 3))); ctx.stroke();
  if (A.stake) {
    ctx.beginPath(); ctx.moveTo(X(A.bx, view), Y(A.by, view)); ctx.lineTo(X(A.stake.x, view), Y(A.stake.y, view) - 10); ctx.stroke();
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(X(A.stake.x, view) - 3, Y(A.stake.y, view) - 12, 6, 12); ctx.fillStyle = '#8a6a44'; ctx.fillRect(X(A.stake.x, view) - 3, Y(A.stake.y, view) - 12, 2, 12);
  }
  if (!br) return;
  const P = br.chain.points;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], w = Math.max(4, Math.round(Math.hypot(b.x - a.x, b.y - a.y)) - 1);
    ctx.save(); ctx.translate(X((a.x + b.x) / 2, view), Y((a.y + b.y) / 2, view)); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    ctx.drawImage(kit.bridgePlank(w, i % 3), -w / 2, -1); ctx.restore();
  }
  if (br.railing) {
    ctx.strokeStyle = '#e0cc98';
    ctx.beginPath(); P.forEach((q, i) => (i ? ctx.lineTo(X(q.x, view), Y(q.y, view) - 34) : ctx.moveTo(X(q.x, view), Y(q.y, view) - 34))); ctx.stroke();
    ctx.strokeStyle = '#a89068';
    for (let i = 0; i < P.length; i += 2) { const q = P[i]; ctx.beginPath(); ctx.moveTo(X(q.x, view) + 0.5, Y(q.y, view)); ctx.lineTo(X(q.x, view) + 0.5, Y(q.y, view) - 34); ctx.stroke(); }
  }
}

/** Pulley: post and arm, wheel, rope, the crate and its load. */
export function drawPulleyArt(ctx, kit, sim, view) {
  const c = sim.pulley;
  if (!c) return;
  const px = X(c.x - 24, view), top = Y(c.top, view);
  ctx.fillStyle = '#5a3e2a'; ctx.fillRect(px - 2, top - 64, 5, 64); ctx.fillRect(px - 2, top - 64, 30, 4);
  ctx.fillStyle = '#8a6a44'; ctx.fillRect(px - 2, top - 64, 2, 64); ctx.fillRect(px - 2, top - 64, 30, 1);
  ctx.fillStyle = '#9aa4b0'; ctx.fillRect(X(c.x, view) - 4, top - 63, 8, 8); ctx.fillStyle = '#3a3e48'; ctx.fillRect(X(c.x, view) - 1, top - 60, 2, 2);
  ctx.strokeStyle = '#d8c090';
  const sx = c.x + (c.sway ?? 0); // M12: a loaded crate swings in the wind; the stack shows above its rim
  ctx.beginPath(); ctx.moveTo(X(c.x, view) + 0.5, top - 56); ctx.lineTo(X(sx, view) + 0.5, Y(c.y - c.h, view)); ctx.stroke();
  c.stack.forEach((it, i) => drawCarried(ctx, kit, it.kind, X(sx, view), Y(c.y - c.h, view) + 2 - i * 6));
  blit(ctx, kit.sprites.crate, X(sx - c.w / 2 - 1, view), Y(c.y - c.h - 1, view));
}

/** Lumber racks (M12): two uprights and three rails, with the racked items on it. */
export function drawRackArt(ctx, kit, sim, view) {
  for (const r of sim.racks ?? []) {
    const x = X(r.x, view), y = Y(r.y, view);
    ctx.fillStyle = '#5a3e2a'; ctx.fillRect(x, y - 32, 4, 32); ctx.fillRect(x + r.w - 4, y - 32, 4, 32);
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(x, y - 32, 1, 32); ctx.fillRect(x + r.w - 4, y - 32, 1, 32);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = '#6a4a30'; ctx.fillRect(x - 2, y - 10 - k * 10, r.w + 4, 2); }
    r.items.forEach((it, i) => drawCarried(ctx, kit, it.kind, x + r.w / 2, y - 11 - i * 5));
  }
}

/** Collapse debris: tumbling planks. */
export function drawDebrisArt(ctx, kit, sim, view) {
  for (const d of sim.debris) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, d.life);
    ctx.translate(Math.round(d.x + d.w / 2 - view.x), Math.round(d.y + d.h / 2 - view.y));
    ctx.rotate(d.a);
    ctx.drawImage(kit.items.beam, -d.w / 2, -d.h / 2, d.w, d.h);
    ctx.restore();
  }
}

/** M12 workbench: a plank top on two trestles (the toolbox sits on it). */
export function drawBench(ctx, d, view) {
  const x = X(d.x, view), y = Y(d.y, view), w = d.w ?? 44;
  ctx.fillStyle = '#5a3e2a'; ctx.fillRect(x + 3, y - 16, 3, 16); ctx.fillRect(x + w - 6, y - 16, 3, 16);
  ctx.fillStyle = '#a07a4a'; ctx.fillRect(x, y - 19, w, 4); ctx.fillStyle = '#c89a5a'; ctx.fillRect(x, y - 19, w, 1);
}
