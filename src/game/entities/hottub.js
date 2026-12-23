// The hot tub on the cabin roof (Level 12, M21). Addition spawn {type: 'hottub', x, y, storey}; the garden hose is
// {type: 'hose', points}. With the hose run, L at the tub with empty hands turns the water on and off. It fills in
// hottub.fillTime s, and its water weighs hottub.water load units, shared by the decks it rests on: an old piece
// past its limit creaks and wears while the tub is on it, so he stops the water, braces or bolts, and goes on.
// When a piece under it gives way (systems/frame.js) the tub comes down a storey: the winch's line catches it, and
// it has to go up and be filled again. A full tub fills the socket marked `play: 'tub'`. Feel values:
// tunables.hottub. Debug: debugHottub. Milestone: M21.

import { spawnItem } from './material.js';

/** @param {object} sim @returns {Record<string, Function>} addition spawners */
export function hottubSpawners(sim) {
  sim.tub = null; sim.hose = null;
  sim.events.on('collapsed', ({ id }) => { if (id === sim.tub?.node) tubFell(sim); });
  return {
    hottub: (sp, add) => { sim.tub = { node: add.id, x: sp.x, y: sp.y, storey: sp.storey, water: 0, on: false, creakT: 0, straining: [] }; },
    hose: (sp) => { sim.hose = { points: sp.points }; },
  };
}

const fillSocket = (sim) => { for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (s.play === 'tub') return s; } return null; };

/** Is it full? */
export const tubFull = (sim) => (sim.tub?.water ?? 0) >= 1;
/** Extra load by addition id (systems/structure.js): the water, in the tub. */
export const waterLoad = (sim) => (sim.tub ? { [sim.tub.node]: sim.tub.water * sim.T.hottub.water } : {});

/** Every piece the tub's weight goes through on its way down: [node]. */
export function underTub(sim) {
  const S = sim.structure, out = new Map(), walk = (id) => { for (const s of S.get(id)?.supports ?? []) if (S.has(s) && !out.has(s)) { out.set(s, S.get(s)); walk(s); } };
  if (sim.tub) walk(sim.tub.node);
  return [...out.values()];
}
/** Pieces under it that are past their limit and wearing. A bolted piece takes any load. */
export const overloaded = (sim) => underTub(sim).filter((n) => !n.fixed && n.carried / n.capacity > sim.T.structure.wearAboveLoad);

/** The water ran out over the roof; the tub hangs in the winch's line one storey down (or lies at its foot). */
function tubFell(sim) {
  const t = sim.tub, w = sim.winch, s = fillSocket(sim);
  sim.tub = null;
  if (s) { s.filled = false; s.have = 0; sim.applied = sim.applied.filter((a) => a !== s.addition); }
  if (w && sim.structure.has(w.node)) { w.stack.push({ kind: 'hottub' }); w.y = Math.max(w.top, t.storey); } else spawnItem(sim.world, 'hottub', t.x, t.storey);
  sim.say(sim.player, sim.strings.get('l12.fell'));
  sim.events.emit('tubFell', { x: t.x, y: t.y });
}

/** Its part of the interaction pass (systems/carrying.js). @returns {boolean} handled */
export function hottubInteract(sim, head, fx, fy, grounded) {
  const t = sim.tub, p = sim.player;
  if (!t || !sim.hose || tubFull(sim) || p.carry || !grounded || Math.abs(fx - t.x) > sim.T.hottub.reach || Math.abs(fy - t.y) > 6) return false;
  const verb = t.on ? 'Water off' : t.water > 0 ? 'Water on' : 'Fill hot tub';
  sim.prompts.show('L', verb, head);
  if (sim.input.pressed('interact')) { sim.input.consume?.('interact'); t.on = !t.on; sim.prompts.used(verb); sim.events.emit(t.on ? 'waterOn' : 'waterOff', { x: t.x, y: t.y }); }
  return true;
}

export const hottubSystem = {
  name: 'hottub',
  update(sim, dt) {
    const t = sim.tub, H = sim.T.hottub;
    if (!t) return;
    if (t.on) t.water = Math.min(1, t.water + dt / H.fillTime);
    t.straining = overloaded(sim);
    t.creakT = Math.max(0, t.creakT - dt);
    if (t.straining.length && t.creakT <= 0) { // the warning comes well before anything gives
      t.creakT = H.creakEvery;
      sim.say(sim.player, sim.strings.get(t.on ? 'l12.creakStop' : 'l12.creak').replace('{piece}', worst(t.straining).meta.name));
      sim.events.emit('creak', { x: t.x, y: t.y });
    }
    const s = fillSocket(sim);
    if (!tubFull(sim) || !s || s.filled) return;
    t.on = false; s.have = s.need; s.filled = true;
    sim.applyAddition(s.addition, 1);
    sim.events.emit('socketFilled', { socket: s, x: t.x, y: t.y });
  },
};

const worst = (list) => list.reduce((a, b) => (b.carried / b.capacity > a.carried / a.capacity ? b : a));

/** Debug view: the water, and the load it puts on each piece on the way down, boxed by how near its limit it is. */
export function debugHottub(sim, overlay) {
  const t = sim.tub;
  if (!t) return;
  overlay.section('HOT TUB');
  overlay.meter('water', t.water, { color: '#5ab8e8', note: `${t.on ? 'running, ' : ''}+${(t.water * sim.T.hottub.water).toFixed(0)} load` });
  for (const n of underTub(sim)) {
    const u = n.carried / n.capacity, over = u > sim.T.structure.wearAboveLoad, color = n.fixed ? '#cfe6f4' : over ? '#ff5a4a' : '#8fe08a';
    overlay.meter(n.id, Math.min(1, u), { note: `${n.carried.toFixed(1)}/${n.capacity}${n.fixed ? ' bolted' : over ? ' WEARING' : ''}`, color });
    for (const r of n.meta.rects) overlay.box(r.x, r.y, r.w, 8, color);
  }
  overlay.box(t.x - sim.T.hottub.reach, t.y - 60, sim.T.hottub.reach * 2, 60, '#5ab8e8');
}
