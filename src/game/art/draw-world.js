// Sprite drawing for the world with a baked art kit (kit.js): decor and oaks, stations and piles,
// loose items, pickups, raccoons, the neighbor and fence, slopes and stairs, the rope bridge, the
// pulley crate (M12: its stack, swinging), lumber racks, collapse debris. Same inputs as the greybox
// draws in entities/, and the same feet lines and spots: only the size of the art grew (art pass 2).
// Milestone: M7. M9: the stair tree, limbs, supports and hung lights (draw-trees.js); stair posts
// reach down to the flight, deck or ground below.

import { blit, blitPart, stand, drawFrame, imgW, imgH } from '../engine.js';
import { frameAt } from './sprites.js';
import { rope, wheel } from './draw-lines.js';
import { drawPoplarArt, drawPoplarCanopy, drawLimbArt, drawSupportArt, drawLightsArt } from './draw-trees.js';
import { drawWindlass } from './luke-props.js';
import { drawFoe } from './foe-alerts.js';
import { FONTS } from '../ui/fonts.js';
export { drawBranchesArt } from './draw-trees.js';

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
    else if (d.type === 'house') { if (onScreen(d.x - 14, imgW(kit.house), view)) building(ctx, kit, 'house', X(d.x + d.w / 2, view), Y(d.y + 1, view), sim); }
    else if (d.type === 'oak') {
      const o = kit.oak(d);
      if (!onScreen(o.x, imgW(o.trunk), view)) continue;
      blit(ctx, o.trunk, o.x - view.x, o.y - view.y); blit(ctx, o.canopy, o.x - view.x, o.y - view.y);
    } else if (d.type === 'playhouse') building(ctx, kit, 'playhouse', X(d.x + 55, view), Y(d.y + 1, view), sim);
    else if (d.type === 'outlet') stand(ctx, kit.outlet, X(d.x, view), Y(d.y - 4, view));
    else if (d.type === 'sign') drawSign(ctx, kit, X(d.x, view), Y(d.y + 1, view));
    else if (d.type === 'lights') drawLightsArt(ctx, kit, d, view);
    else if (d.type === 'hammock') drawHammock(ctx, d, view);
    else if (d.type === 'bench') drawBench(ctx, kit, d, view); // M12 workbench
  }
}

/** A building, with its windows lit as the light goes. */
function building(ctx, kit, name, x, bottom, sim) {
  stand(ctx, kit[name], x, bottom);
  const dusk = Math.min(1, Math.max(0, 1.6 - 2 * (sim?.values.light ?? 1)));
  if (dusk <= 0 || sim?.weather?.outage) return; // M17: the lightning took the street's power
  ctx.save(); ctx.globalAlpha = dusk; stand(ctx, kit.windows[name], x, bottom); ctx.restore();
}

/** The Keep Out sign: the blank board from the sheet, with painted lettering. */
function drawSign(ctx, kit, x, bottom) {
  const img = kit.sprites.sign, top = bottom - imgH(img);
  stand(ctx, img, x, bottom);
  FONTS.small.draw(ctx, 'KEEP OUT', x, top + 7, '#5a1410', 'center'); FONTS.small.draw(ctx, 'RACCOONS', x, top + 18, '#5a1410', 'center');
}

function drawHammock(ctx, d, view) {
  const x0 = X(d.x, view), x1 = X(d.x + d.w, view), yt = Y(d.y - 40, view), yb = Y(d.y - 4, view), mid = (x0 + x1) / 2;
  const curve = (dy, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0 + 6, yt + dy * 0.3); ctx.quadraticCurveTo(mid, yb + dy, x1 - 6, yt + dy * 0.3); ctx.stroke(); };
  rope(ctx, [[x0, yt - 8], [x0 + 6, yt + 1]], 1.5); rope(ctx, [[x1, yt - 8], [x1 - 6, yt + 1]], 1.5);
  curve(4, 11, '#3a1c1c');
  ['#c8503e', '#ecc65a', '#3f93ae', '#ecc65a', '#a83a30'].forEach((c, k) => curve(k * 2, 2, c));
  ctx.lineWidth = 1;
}

/** Front stations: lumber piles, the toolbox, the saw on its sawhorse (off it while Luke has lumber there: `busy` is that station). */
export function drawStationsArt(ctx, kit, world, view, busy = null) {
  for (const id of world.query('pile')) {
    const p = world.get(id, 'pile');
    if (p.count <= 0) continue;
    const img = kit.pile(p);
    blit(ctx, img, X(p.x, view), Y(p.y - imgH(img) + 1, view));
  }
  for (const id of world.query('station')) {
    const s = world.get(id, 'station');
    if (s.type === 'toolbox') stand(ctx, kit.sprites.toolbox, X(s.x + 15, view), Y(s.y + 1, view));
    else { stand(ctx, kit.sprites.sawhorse, X(s.x + 30, view), Y(s.y + 1, view)); if (s !== busy) stand(ctx, kit.sprites.saw, X(s.x + 32, view), Y(s.y - 30, view)); }
  }
}

/** Loose items on the ground. */
export function drawItemsArt(ctx, kit, world, view, colours) {
  for (const id of world.query('item', 'body')) {
    const b = world.get(id, 'body'), it = world.get(id, 'item');
    drawCarried(ctx, kit, it.kind, b.x + b.w / 2 - view.x, b.y + b.h - view.y, colours);
  }
}

/** Draw an item centred on x with its bottom at y (screen px); used for loose and held items. */
export function drawCarried(ctx, kit, kind, x, y, colours = {}) {
  const img = kit?.items[kind];
  if (img) { stand(ctx, img, x, y + 1); return; }
  ctx.fillStyle = colours[kind] ?? '#c8a070'; ctx.fillRect(Math.round(x - 10), Math.round(y - 10), 20, 10);
}

/** Pickups bob in place. */
export function drawPickupsArt(ctx, kit, world, view, t) {
  for (const id of world.query('pickup')) {
    const q = world.get(id, 'pickup');
    if (q.taken || q.kind === 'loot') continue; // M14: crow loot is drawn in draw-autumn.js
    stand(ctx, kit.sprites[q.kind] ?? kit.sprites.bolt, X(q.x, view), Y(q.y - 4, view) + Math.round(Math.sin(t * 3 + q.x) * 2));
  }
}

/** Which raccoon clip fits: its attacks (entities/raccoon-attacks.js), making off with nails, gnawing, running, sitting. */
function raccoonFrame(c, R, t) {
  const st = c.fsm.state, p = c.sim.player.body;
  if (st === 'crouch') return frameAt(R, 'crouch', t);
  if (st === 'leap') return frameAt(R, Math.abs(p.x + p.w / 2 - c.body.x - c.body.w / 2) < 34 ? 'swipe' : 'leap', 0);
  if (st === 'cling') return frameAt(R, 'cling', t);
  if (st === 'flee' && c.loot) return frameAt(R, 'loot', t);
  if (c.gnawing && st === 'gnaw') return frameAt(R, 'busy', t);
  return Math.abs(c.body.vx) > 5 ? frameAt(R, 'walk', t, st === 'flee' ? 1.5 : 0.9) : frameAt(R, 'idle', t);
}

/** Raccoons, or (clung) just the one on Luke's back, to draw over him; hit and spooked in foe-alerts.js. */
export function drawRaccoonsArt(ctx, kit, sim, view, t, clung = false) {
  const R = kit.raccoon, { world } = sim;
  for (const id of world.query('raccoon')) {
    const c = world.get(id, 'raccoon'), st = c.fsm.state;
    if (st === 'hidden' || (st === 'cling') !== clung) continue;
    const f = raccoonFrame(c, R, t);
    if (st === 'cling') { // drawn from Luke's back, where its claws are
      const b = sim.player.body, back = b.x + b.w / 2 - sim.player.facing * 7;
      drawFoe(ctx, sim, R, f, c, back - view.x, b.y + b.h - view.y - 4, c.face > 0); continue;
    }
    drawFoe(ctx, sim, R, f, c, c.body.x + c.body.w / 2 - view.x, c.body.y + c.body.h - view.y + 1, c.face > 0, st === 'thwacked');
  }
}

const PICKET = 12.9; // px between the fence sprite's pickets
/** The neighbor's fence, and the neighbor rising over it when cross. */
export function drawNeighborArt(ctx, kit, n, view, anger = 0) {
  if (!n) return;
  const w = PICKET * 9, h = imgH(kit.fence), fx = X(n.x, view) - Math.round(w / 2), fy = Y(n.y - h + 1, view);
  if (n.up > 0) {
    const rise = Math.min(1, n.up * 3, (3.5 - Math.min(3.5, n.up)) * 6 + 0.01);
    blit(ctx, kit.sprites[anger > 0.3 ? 'neighbor2' : 'neighbor1'], X(n.x - 21, view), fy + 12 - Math.round(52 * rise));
  }
  blitPart(ctx, kit.fence, 0, 0, w, h, fx, fy);
  if (n.up > 0) { blit(ctx, kit.sprites.handL, X(n.x - 40, view), fy + 2); blit(ctx, kit.sprites.handR, X(n.x + 23, view), fy + 2); }
  if (n.up > 0 && n.line && n.up < 3.3) {
    const tw = FONTS.body.measure(n.line) + 8, bx = X(n.x, view) - Math.round(tw / 2), by = fy - 60;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, tw, 14); FONTS.body.draw(ctx, n.line, bx + 4, by + 3, '#2a2236');
  }
}

/** Terrain wedges and stair ramps (the bridge draws itself). */
export function drawRampsArt(ctx, kit, ramps, view) {
  for (const r of ramps) {
    if (r.walkable || r.art) continue; // M16: the board track draws itself (draw-express.js)
    const b = r.kind === 'terrain' ? kit.wedge(r) : kit.stair(r);
    if (onScreen(b.x, imgW(b.img), view)) blit(ctx, b.img, b.x - view.x, b.y - view.y);
  }
}

/** Rope bridge: ropes along the chain, a plank per link, the railing rope and the stake. */
export function drawBridgeArt(ctx, kit, sim, view) {
  const A = sim.bridgeAnchor;
  if (!A) return;
  const br = sim.bridge, at = (q, dy) => [X(q.x, view), Y(q.y, view) + dy];
  const P = br ? br.chain.points : [{ x: A.ax, y: A.ay }, { x: (A.ax + A.bx) / 2, y: (A.ay + A.by) / 2 + 30 }, { x: A.bx, y: A.by }];
  rope(ctx, P.map((q) => at(q, 6)), 2.5);
  if (A.stake) {
    const sx = X(A.stake.x, view), sy = Y(A.stake.y, view);
    rope(ctx, [at({ x: A.bx, y: A.by }, 2), [sx, sy - 12]], 2);
    blit(ctx, kit.timber(9, 18, 3), sx - 4, sy - 17);
  }
  if (!br) return;
  if (br.railing) for (let i = 0; i < P.length; i += 2) rope(ctx, [at(P[i], 2), at(P[i], -34)], 1.5);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], w = Math.max(4, Math.round(Math.hypot(b.x - a.x, b.y - a.y)) - 1), img = kit.bridgePlank(w, i % 3);
    ctx.save(); ctx.translate(X((a.x + b.x) / 2, view), Y((a.y + b.y) / 2, view)); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    ctx.drawImage(img, -w / 2, -1, w, imgH(img)); ctx.restore();
  }
  if (br.railing) rope(ctx, P.map((q) => at(q, -34)), 2.5);
}

/** Pulley: post and arm, wheel, rope, the crate and its load. */
export function drawPulleyArt(ctx, kit, sim, view) {
  const c = sim.pulley;
  if (!c || c.chain) return; // M19: the chain hoist draws itself (draw-workshop.js)
  const px = X(c.x - 24, view), top = Y(c.top, view), wx = X(c.x, view), rim = Y(c.y - c.h, view);
  blit(ctx, kit.timber(9, 68), px - 5, top - 66); blit(ctx, kit.timber(40, 9), px - 7, top - 70);
  drawWindlass(ctx, kit, c, view, sim.T, sim.player.cranking === c);
  wheel(ctx, wx, top - 56, 5.5);
  const sx = X(c.x + (c.sway ?? 0), view); // M12: a loaded crate swings in the wind; the stack shows above its rim
  rope(ctx, [[wx + 0.5, top - 51], [sx + 0.5, rim - 12]], 2);
  rope(ctx, [[sx - 17, rim - 4], [sx + 0.5, rim - 13], [sx + 17, rim - 4]], 1.5);
  c.stack.forEach((it, i) => drawCarried(ctx, kit, it.kind, sx, rim + 5 - i * 9));
  stand(ctx, kit.sprites.crate, sx, Y(c.y + 1, view));
}

/** The tool bucket (M12) on its rope from a wheel on a bracket. */
export function drawBucketArt(ctx, kit, sim, view) {
  const b = sim.bucket;
  if (!b) return;
  const x = X(b.x, view), top = Y(b.top, view), foot = Y(b.hung ? b.y : b.ground, view) - (b.hung ? 19 : 12);
  blit(ctx, kit.timber(7, 44, 2), x - 12, top - 43); blit(ctx, kit.timber(18, 7, 1), x - 12, top - 46);
  rope(ctx, [[x, top - 36], [x, foot]], 1.5);
  wheel(ctx, x, top - 38, 4.5);
  if (b.hung) stand(ctx, kit.items.bucket, x, Y(b.y + 1, view));
}

/** Lumber racks (M12): two uprights and three rails, with the racked items on it. */
export function drawRackArt(ctx, kit, sim, view) {
  for (const r of sim.racks ?? []) {
    const x = X(r.x, view), y = Y(r.y, view);
    for (const dx of [-1, r.w - 6]) blit(ctx, kit.timber(7, 40), x + dx, y - 40);
    for (let k = 0; k < 3; k++) blit(ctx, kit.timber(r.w + 8, 5, k), x - 4, y - 11 - k * 12);
    r.items.forEach((it, i) => drawCarried(ctx, kit, it.kind, x + r.w / 2, y - 11 - i * 9));
  }
}

/** Collapse debris: tumbling planks. */
export function drawDebrisArt(ctx, kit, sim, view) {
  for (const d of sim.debris) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, d.life);
    ctx.translate(Math.round(d.x + d.w / 2 - view.x), Math.round(d.y + d.h / 2 - view.y));
    ctx.rotate(d.a);
    ctx.drawImage(kit.items.beam, -d.w / 2, -d.h * 0.75, d.w, d.h * 1.5);
    ctx.restore();
  }
}

/** M12 workbench: a plank top on two trestles (the toolbox sits on it). */
function drawBench(ctx, kit, d, view) {
  const x = X(d.x, view), y = Y(d.y, view), w = d.w ?? 44;
  for (const dx of [3, w - 10]) blit(ctx, kit.timber(7, 18), x + dx, y - 17);
  blit(ctx, kit.timber(w + 4, 7, 1), x - 2, y - 22);
}
