// The old frame (Level 9, M18). A level's `frame` block says what winter left of earlier levels' decks:
// `tired` lowers a piece's capacity, `worn` starts it with loose boards that have to be fixed before the
// level ends (its line in the objectives, `line` for other words). An addition spawn {type: 'reinforce', pieces: {id: capacity}}
// makes pieces stronger for as long as it stands. New rooms rest on the old pieces, so one filled in
// before its frame is reinforced overloads it: it wears, and at 0 the new rooms on it come down while the
// old deck itself stays up, barely (frame.shed): there is no socket here to build it again. Feel values:
// tunables.frame. Debug: load against capacity before and after reinforcing. Milestone: M18.

import { underTub } from '../entities/hottub.js';

/** Frame state on the sim (null in a level without a `frame` block), and its addition spawner. Call before inherited additions go in. */
export function createFrame(sim) {
  const def = sim.level.def.frame;
  sim.frame = null;
  if (!def) return;
  const F = sim.frame = { def, base: {}, stronger: {}, mended: new Set(), sheds: 0 };
  sim.spawners.reinforce = (sp, add) => { F.stronger[add.id] = sp.pieces; };
}

/** After the inherited additions stand: what winter did to them. A bolted piece (bolts.js) took no harm. */
export function weatherFrame(sim) {
  const F = sim.frame;
  if (!F) return;
  for (const n of sim.structure.nodes()) F.base[n.id] = n.capacity;
  for (const [id, cap] of Object.entries(F.def.tired ?? {})) if (sim.structure.has(id)) F.base[id] = cap;
  for (const [id, integrity] of Object.entries(F.def.worn ?? {})) {
    const n = sim.structure.get(id);
    if (!n || n.fixed) F.mended.add(id); else { n.integrity = integrity; n.weak = integrity < sim.T.structure.weakAt; }
  }
  setCapacities(sim);
}

/** Capacity now: what winter left, plus every reinforcement that stands. */
function setCapacities(sim) {
  const F = sim.frame;
  for (const [id, base] of Object.entries(F.base)) {
    const n = sim.structure.get(id);
    if (!n) continue;
    n.capacity = base;
    for (const [add, pieces] of Object.entries(F.stronger)) if (sim.applied.includes(add)) n.capacity += pieces[id] ?? 0;
  }
}

/** Worn boards still to fix. */
export const boardsLeft = (sim) => (sim.frame ? Object.keys(sim.frame.def.worn ?? {}).length - sim.frame.mended.size : 0);

/**
 * An old piece gave way (structure.js): what this level built on it comes down, the piece itself holds on.
 * @param {(id: string) => void} collapse takes one piece down @returns {boolean} handled here
 */
export function shedLoad(sim, id, collapse) {
  if (!sim.frame || ownSocket(sim, id)) return false;
  const n = sim.structure.get(id);
  n.integrity = sim.T.frame.shed; n.weak = true; sim.frame.sheds++;
  if (sim.tub && underTub(sim).includes(n)) { collapse(sim.tub.node); return true; } // M21: the tub's weight went through it: that comes off, the rest stays
  const own = sim.structure.dependents(id).filter((d) => ownSocket(sim, d.id));
  for (const d of own) collapse(d.id);
  sim.say(sim.player, sim.strings.get(own.length ? 'l9.gave' : 'l9.sagging'));
  return true;
}

/** Was this piece built here (so its socket can open again)? */
const ownSocket = (sim, id) => [...sim.world.query('socket')].some((e) => sim.world.get(e, 'socket').addition === id);

export const frameSystem = {
  name: 'frame',
  update(sim) {
    const F = sim.frame;
    if (!F) return;
    setCapacities(sim);
    for (const id of Object.keys(F.def.worn ?? {})) if (!F.mended.has(id) && sim.structure.get(id)?.integrity >= sim.T.structure.weakAt) { F.mended.add(id); sim.events.emit('mended', { id }); }
  },
};

/** Objective line for the worn boards. */
export function frameLine(sim) {
  const total = Object.keys(sim.frame?.def.worn ?? {}).length;
  if (!total) return null;
  return { text: sim.strings.get(sim.frame.def.line ?? 'l9.line.boards').replace('{n}', sim.frame.mended.size).replace('{m}', total), done: boardsLeft(sim) === 0 };
}

/** Debug view: each tired or reinforced piece's load over its capacity, boxed green, amber (wearing) or red (weak). */
export function debugFrame(sim, overlay) {
  const F = sim.frame;
  if (!F) return;
  overlay.section('OLD FRAME');
  overlay.value('worn boards', `${boardsLeft(sim)} left`);
  overlay.value('rooms shed', F.sheds);
  for (const id of new Set([...Object.keys(F.def.tired ?? {}), ...Object.keys(F.def.worn ?? {})])) {
    const n = sim.structure.get(id);
    if (!n) continue;
    const u = n.carried / n.capacity, over = u > sim.T.structure.wearAboveLoad, color = n.weak ? '#ff5a4a' : over ? '#ffb45a' : '#8fe08a';
    overlay.meter(id, Math.min(1, u), { note: `${n.carried.toFixed(1)}/${n.capacity}${n.capacity > F.base[id] ? ` (was ${F.base[id]})` : ''}${over && !n.fixed ? ' WEARING' : ''}`, color });
    for (const r of n.meta.rects) overlay.box(r.x, r.y, r.w, 10, color);
  }
}
