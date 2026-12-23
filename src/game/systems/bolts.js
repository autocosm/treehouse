// Lag bolts (Mike, 2026-12-23: the screw-shaped tokens needed a purpose; they replace strength). A
// bolt is found once per save. Hold S + J on a built piece to drive one in: the piece is made good
// and never wears again (load, wind, rain, gnawing, a rushed build), in this level and every later
// one. It still stands on what holds it up: if that falls, the piece falls too and the bolt comes
// back. sim.bolts holds the ids found and the additions bolted; what is in hand is the difference,
// so the two lists are all the save needs. A bolted piece that has to be built again comes up bolted.

import { repair } from '../engine.js';

const verb = (n) => `Bolt (hold): ${n.meta.name}`; // names the piece: several can meet underfoot

/** @param {{found?: string[], set?: string[]}} [saved] save.bolts */
export function createBolts(saved = {}) {
  return { found: new Set(saved.found ?? []), set: new Set(saved.set ?? []), got: 0 };
}

/** Bolts in Luke's pocket. */
export const boltsInHand = (sim) => Math.max(0, sim.bolts.found.size - sim.bolts.set.size);

/** M20: does a socket's cost (nails, rope, tape, or `bolts`) fit what he has? @returns {[string, number]|null} what is short, for the prompt */
export function shortOf(sim, s) {
  const bolted = sim.bolts.set.has(s.addition); // built before and bolted then: the bolt is still in it
  return Object.entries(s.cost).find(([k, n]) => (k === 'bolts' ? !bolted && boltsInHand(sim) < n : sim.player.inv[k] < n)) ?? null;
}

/** Pay for a socket. A bolt goes into the piece itself: it comes up bolted. */
export function payFor(sim, s) {
  for (const [k, n] of Object.entries(s.cost)) {
    if (k !== 'bolts') sim.player.inv[k] -= n;
    else if (!sim.bolts.set.has(s.addition)) { sim.bolts.set.add(s.addition); sim.events.emit('boltSet', { id: s.addition }); }
  }
}

/** Luke walked over the bolt pickup `id`. */
export function findBolt(sim, id) {
  sim.bolts.found.add(id); sim.bolts.got++;
  sim.say(sim.player, 'Lag bolt! Hold S+J on a build.');
  sim.events.emit('boltFound', { id });
}

/** The unbolted piece under Luke that needs it most (lowest integrity, then heaviest load), or null. */
export function boltTarget(sim) {
  let best = null;
  for (const n of sim.structure.nodes()) {
    if (n.fixed || !n.load || !n.meta.underfoot) continue;
    if (!best || n.integrity < best.integrity || (n.integrity === best.integrity && n.load > best.load)) best = n;
  }
  return best;
}

/** Drive a bolt into a standing piece. @returns {boolean} false when there is no bolt or no such piece */
export function driveBolt(sim, id) {
  const n = sim.structure.get(id);
  if (!n || n.fixed || !boltsInHand(sim)) return false;
  sim.bolts.set.add(id);
  repair(sim.structure, id, 1, sim.T.structure.weakAt, sim.events);
  n.fixed = true;
  sim.say(sim.player, 'Bolted. Going nowhere.');
  sim.events.emit('boltSet', { id });
  return true;
}

/** A piece came down with what held it up: its bolt goes back in Luke's pocket. */
export function returnBolt(sim, id) {
  if (sim.bolts.set.delete(id)) sim.events.emit('boltBack', { id });
}

/**
 * S + J, called by the repair system with empty hands on the ground. A tap is still a swing: only a
 * hold past bolt.holdStart starts the job (S also braces on the bridge). @returns {boolean} it took the key
 */
export function boltInteract(sim, head, dt) {
  const p = sim.player, I = sim.input, B = sim.T.bolt;
  if (!I.held('down') || !boltsInHand(sim)) return false;
  const n = boltTarget(sim);
  if (!n) return false;
  sim.prompts.show('J', verb(n), head);
  if (!I.held('tool')) return false; // let go early: the swing code sees the tap
  p.toolHold += dt;
  if (p.toolHold >= B.holdStart) { p.toolHold = 0; p.repairing = { bolt: n.id, t: 0 }; p.locked = true; p.body.vx = 0; }
  return true;
}

/** The job in progress (repair.js counts its time). */
export function finishBolt(sim, id) {
  const n = sim.structure.get(id);
  if (driveBolt(sim, id)) sim.prompts.used(verb(n));
}

/** Two steel bolt heads on every bolted piece. */
export function drawBolts(ctx, sim, view) {
  for (const n of sim.structure.nodes()) {
    if (!n.fixed) continue;
    for (const r of n.meta.rects) {
      if (r.ramp) { head(ctx, r.ramp.x0 - view.x, r.ramp.y0 - view.y + 6); head(ctx, r.ramp.x1 - view.x, r.ramp.y1 - view.y + 6); continue; }
      head(ctx, r.x + 7 - view.x, r.y + 8 - view.y); head(ctx, r.x + r.w - 7 - view.x, r.y + 8 - view.y);
    }
  }
}

function head(ctx, x, y) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#2a2236'; ctx.fillRect(x - 4, y - 3, 8, 6); ctx.fillRect(x - 3, y - 4, 6, 8);
  ctx.fillStyle = '#9aa4b0'; ctx.fillRect(x - 3, y - 2, 6, 4); ctx.fillRect(x - 2, y - 3, 4, 6);
  ctx.fillStyle = '#e8edf2'; ctx.fillRect(x - 2, y - 2, 2, 2);
}

/** Debug: bolts in hand, found and set, the piece S + J would bolt, a box round each bolted piece. */
export function debugBolts(sim, overlay) {
  overlay.section('BOLTS');
  overlay.value('in hand', `${boltsInHand(sim)} (found ${sim.bolts.found.size}, set ${sim.bolts.set.size})`);
  overlay.value('S + J', boltTarget(sim)?.id ?? '-');
  for (const n of sim.structure.nodes()) if (n.fixed) for (const r of n.meta.rects) overlay.box(r.x, r.y, r.w, Math.max(8, r.h), '#cfe6f4');
}
