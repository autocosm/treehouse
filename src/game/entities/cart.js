// The lumber cart (Level 7, M16). A wheeled box that holds a mixed stack of items up to
// cart.capacity load units (load.weight). Near it, S + L hitches or unhitches it; L loads what is in
// hand, or takes the top item out. Hitched, it trails Luke on a tow bar (cart.hitch px), on foot (it
// tops out at cart.footMax px/s) or behind the board (top speed x boardTop and charge drain x
// boardDrain at a full cart). It rolls on tile tops and terrain ramps (engine surfaceY), falls off a
// lip, and its load tips on a spring: landings and hard stops kick it, and past cart.spill rad the
// load spills. A ladder, a stair, the zip or a big step up leaves it behind. This system also sets
// p.slow each step (mud from entities/track.js, bare joists (tile type frame), plus the tow), which carrying.js and board-ride.js
// read. M20: a ramp that `throws` (Level 11's return ramp) sends a cart off its lip at cart.kick x speed x slope. Milestone: M16.

import { surfaceY, approach, FLAG } from '../engine.js';
import { spawnItem } from './material.js';
import { mudAt } from './track.js';

const W = 44, H = 22, GAP = 22, ROLL = 300, SWING = 260; // body px, closest it rolls up, rolling friction, swing-round speed (art / feel-neutral)
const share = (sim, c) => cartLoad(sim, c) / sim.T.cart.capacity;

/** @param {object} sim @param {{x: number, y: number, load?: string[]}} def feet position, what is in it (bottom first) */
export function spawnCart(sim, def) {
  const c = { x: def.x, y: def.y, vx: 0, vy: 0, air: false, stack: (def.load ?? []).map((kind) => ({ kind })), hitched: false, tip: 0, tipV: 0, w: W, h: H, spills: 0, hit: 0, ramp: null };
  (sim.carts ??= []).push(c);
  return c;
}

/** Load units in the cart. */
export function cartLoad(sim, c) { return c.stack.reduce((n, it) => n + (sim.T.load.weight[it.kind] ?? 1), 0); }

/** Does an item of `kind` fit? */
export function cartFits(sim, c, kind) { return kind !== 'board' && kind !== 'toolbox' && cartLoad(sim, c) + (sim.T.load.weight[kind] ?? 1) <= sim.T.cart.capacity; }

/** The cart Luke is towing, if any. */
export const towedCart = (sim) => (sim.carts ?? []).find((c) => c.hitched) ?? null;

function unhitch(sim, c, line) { c.hitched = false; if (line) sim.say(sim.player, line); sim.events.emit('cartHitch', { on: false }); }

/**
 * The cart part of the interaction pass (systems/carrying.js), on foot.
 * @returns {boolean} handled
 */
export function cartInteract(sim, head, fx, fy, grounded) {
  if (!grounded) return false;
  const p = sim.player, I = sim.input, C = sim.T.cart;
  const c = (sim.carts ?? []).find((q) => Math.abs(fx - q.x) <= C.reach + W / 2 && Math.abs(fy - q.y) < 30);
  if (!c) return false;
  if (I.held('down') && p.carry?.kind !== 'board') {
    const verb = c.hitched ? 'Unhitch cart' : 'Hitch cart';
    sim.prompts.show('L', verb, head);
    if (I.pressed('interact')) { if (c.hitched) unhitch(sim, c); else { c.hitched = true; sim.events.emit('cartHitch', { on: true }); } sim.prompts.used(verb); }
    return true;
  }
  if (p.carry) {
    if (!cartFits(sim, c, p.carry.kind)) return false; // falls through to Drop
    sim.prompts.show('L', 'Load cart', head);
    if (I.pressed('interact')) { c.stack.push({ kind: p.carry.kind }); p.carry = null; sim.prompts.used('Load cart'); }
    return true;
  }
  if (!c.stack.length) return false; // empty: a board or an item beside it comes first (S + L still hitches)
  for (const id of sim.world.query('item', 'board')) { const bb = sim.world.get(id, 'body'); if (Math.abs(bb.x + bb.w / 2 - fx) < Math.abs(c.x - fx)) return false; } // the board at his feet: ride it
  sim.prompts.show('L', 'Unload (S+L hitch)', head);
  if (I.pressed('interact')) { const it = c.stack.pop(); p.carry = { kind: it.kind, weight: sim.T.materials[it.kind] ?? 0.5, home: null }; sim.prompts.used('Unload (S+L hitch)'); }
  return true;
}

function spill(sim, c) {
  const n = Math.ceil(c.stack.length / 2);
  for (let i = 0; i < n; i++) {
    const it = c.stack.pop(), id = spawnItem(sim.world, it.kind, c.x + (sim.rng.next() - 0.5) * 40, c.y - 30, null);
    const b = sim.world.get(id, 'body'); b.vx = c.vx * 0.5 + (sim.rng.next() - 0.5) * 160; b.vy = -200;
  }
  c.spills++; c.tip = 0; c.tipV = 0;
  sim.say(sim.player, 'The load! Easy on the cart.');
  sim.events.emit('cartSpill', { x: c.x, y: c.y, n });
}

function stepCart(sim, c, dt) {
  const C = sim.T.cart, p = sim.player, b = p.body, fx = b.x + b.w / 2, feet = b.y + b.h;
  if (c.hitched) {
    const st = p.fsm.state, stair = (st === 'ramp' && p.ramp?.kind !== 'terrain') || p.riding?.surface?.kind === 'stair';
    if (st === 'climb' || st === 'zip' || st === 'lift' || st === 'pole' || stair || feet < c.y - C.unhitchRise) unhitch(sim, c, 'The cart stays here.');
  }
  const prevVx = c.vx, x0 = c.x;
  let x = c.x + approach(c.vx, 0, ROLL * dt) * dt;
  if (c.hitched) {
    const side = Math.sign(x - fx) || -p.facing, want = Math.abs(b.vx) > 30 ? -Math.sign(b.vx) : side;
    if (want !== side) x = approach(x, fx + want * C.hitch, (Math.abs(b.vx) + SWING) * dt); // he turned round: it swings behind him
    else if (Math.abs(x - fx) > C.hitch) x = fx + side * C.hitch;
    else if (Math.abs(x - fx) < GAP) x = fx + side * GAP;
  }
  const map = sim.level.map, wall = (wx) => map.flagsAtPx(wx, c.y - 8) & FLAG.SOLID;
  if (wall(x + Math.sign(x - x0) * W / 2)) x = x0; // into a wall: it stops (the tow bar holds Luke there too)
  c.vx = (x - x0) / dt; c.x = x;
  // wheels on the ground: follow it down small steps, fall off lips, land with a bump
  const g = surfaceY(map, sim.level.ramps, c.x, c.y, 20, 400);
  let bump = 0;
  if (!c.air && c.ramp?.throws && c.vx && (!g || g.y > c.y + 6)) c.vy = -Math.abs(c.vx) * Math.abs((c.ramp.y1 - c.ramp.y0) / (c.ramp.x1 - c.ramp.x0)) * C.kick; // M20: off a return ramp's lip it flies
  if (!c.air && g && g.y >= c.y - 20 && g.y <= c.y + 6) { c.y = g.y; c.vy = 0; c.ramp = g.ramp; }
  else {
    c.ramp = null;
    c.air = true; c.vy += C.gravity * dt; c.y += c.vy * dt;
    if (g && c.y >= g.y) { bump = c.vy; c.y = g.y; c.vy = 0; c.air = false; }
  }
  // the load on its spring
  const ax = (c.vx - prevVx) / dt, dir = Math.sign(c.vx || prevVx) || 1;
  c.tipV += (-C.spring * c.tip - C.damp * c.tipV) * dt;
  if (bump) c.tipV += dir * bump * C.bump;
  if (Math.abs(ax) > C.brakeFree) c.tipV -= Math.sign(ax) * (Math.abs(ax) - C.brakeFree) * C.brake * dt;
  c.tip += c.tipV * dt;
  c.hit = bump; // px/s it came down at this step (entities/television.js)
  c.lastBump = bump || c.lastBump * 0.98;
  if (Math.abs(c.tip) > C.spill) { if (c.stack.length) spill(sim, c); else { c.tip = Math.sign(c.tip) * C.spill; c.tipV = 0; } }
}

export const cartSystem = {
  name: 'cart',
  update(sim, dt) {
    for (const c of sim.carts ?? []) stepCart(sim, c, dt);
    const p = sim.player, C = sim.T.cart, M = sim.T.mud, b = p.body;
    const mud = p.onGround && mudAt(sim, b.x + b.w / 2, b.y + b.h), c = towedCart(sim);
    const frame = p.onGround && sim.level.map.typeAt(Math.floor((b.x + b.w / 2) / sim.level.map.tileSize), Math.floor((b.y + b.h + 1) / sim.level.map.tileSize)) === 'frame'; // bare joists: step by step
    const sh = c ? share(sim, c) : 0;
    const footCap = c ? (C.footMax * (1 - C.loadSlow * sh)) / sim.T.runSpeed : 1;
    p.slow = {
      foot: Math.min(1, footCap) * (mud ? M.foot : 1) * (frame ? M.frame : 1),
      board: (c ? 1 - (1 - C.boardTop) * (0.3 + 0.7 * sh) : 1) * (mud ? M.board : 1),
      drain: c ? C.emptyDrain + (C.boardDrain - C.emptyDrain) * sh : 1,
      mud,
    };
    if (c && p.fsm.state !== 'ride') { const cap = C.footMax * (1 - C.loadSlow * sh) * (mud ? M.foot : 1); if (Math.abs(b.vx) > cap) b.vx = Math.sign(b.vx) * cap; }
  },
};

/** Carts: tow bar, tip angle (against the spill line), load and the last bump, for the debug overlay. */
export function debugCarts(sim, overlay) {
  const C = sim.T.cart;
  for (const c of sim.carts ?? []) {
    overlay.box(c.x - W / 2, c.y - H, W, H, c.hitched ? '#9f9' : '#fc6');
    overlay.label(c.x - W / 2, c.y - H - 12, `cart ${cartLoad(sim, c)}/${C.capacity} tip ${c.tip.toFixed(2)}`);
  }
  const c = towedCart(sim) ?? sim.carts?.[0];
  if (!c) return;
  overlay.section('EXPRESS');
  overlay.meter('cart tip', Math.abs(c.tip) / C.spill, { note: c.air ? 'air' : c.hitched ? 'towed' : 'parked', color: Math.abs(c.tip) > C.spill * 0.7 ? '#f66' : null });
  overlay.value('cart load', `${cartLoad(sim, c)}/${C.capacity} (${c.stack.map((i) => i.kind[0]).join('') || 'empty'})`);
  overlay.value('cart speed', `${Math.round(Math.abs(c.vx))} px/s, bump ${Math.round(c.lastBump ?? 0)}`);
  overlay.value('spills', c.spills);
  const s = sim.player.slow;
  if (s) overlay.value('slow', `foot x${s.foot.toFixed(2)} board x${s.board.toFixed(2)} drain x${s.drain.toFixed(2)}`);
}
