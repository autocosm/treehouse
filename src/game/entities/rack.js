// Lumber rack (M12): an extra built from a beam on a platform. It holds up to `rack.slots` items
// (L puts the carried item on it; empty hands take the top one), and what it holds is extra load on
// the platform under it (rack.loadPerWeight per load weight unit; systems/structure.js adds it).
// At night a raccoon under or beside the rack climbs up and knocks an item off every
// rack.knockEvery seconds. A collapse under the rack drops everything on it. Milestone: M12.

import { spawnItem } from './material.js';
import { stackWeight } from '../systems/loads.js';

const near = (fx, fy, r, reach) => fx >= r.x - reach && fx <= r.x + r.w + reach && Math.abs(fy - r.y) <= 40;

/** Addition spawn {type: 'rack', x, y, w, node}: `node` is the platform it stands on. */
export function spawnRack(sim, s, addition) {
  const r = { id: addition?.id ?? 'rack', x: s.x, y: s.y, w: s.w ?? 40, node: s.node, slots: s.slots ?? sim.T.rack.slots, items: [], load: 0, knockT: 0 };
  (sim.racks ??= []).push(r);
  return r;
}

/** Interaction pass hook (systems/carrying.js). @returns {boolean} handled */
export function rackInteract(sim, head, fx, fy, grounded) {
  const p = sim.player, I = sim.input;
  if (!grounded) return false;
  for (const r of sim.racks ?? []) {
    if (!near(fx, fy, r, sim.T.rack.reach)) continue;
    if (p.carry && sim.T.rack.holds[p.carry.kind] && r.items.length < r.slots) {
      sim.prompts.show('L', `Rack it (${r.items.length}/${r.slots})`, head);
      if (I.pressed('interact')) { r.items.push(p.carry); p.carry = null; sim.prompts.used(`Rack it (${r.items.length - 1}/${r.slots})`); }
      return true;
    }
    if (!p.carry && r.items.length) {
      sim.prompts.show('L', `Take ${r.items.at(-1).kind}`, head);
      if (I.pressed('interact')) p.carry = r.items.pop();
      return true;
    }
  }
  return false;
}

/** Knock the top item off a rack: it falls from the rack's edge. */
function knockOff(sim, r, dir) {
  const it = r.items.pop();
  if (!it) return;
  const id = spawnItem(sim.world, it.kind, r.x + (dir > 0 ? r.w + 10 : -10), r.y - 10, it.home);
  sim.world.get(id, 'body').vx = dir * 80;
  sim.events.emit('rackKnock', { kind: it.kind });
}

export const rackSystem = {
  name: 'rack',
  update(sim, dt) {
    const R = sim.T.rack;
    for (const r of sim.racks ?? []) {
      if (!sim.structure.has(r.id) || (r.node && !sim.structure.has(r.node))) { while (r.items.length) knockOff(sim, r, 1); continue; }
      r.load = stackWeight(sim.T, r.items) * R.loadPerWeight;
      const dark = (sim.values.light ?? 1) < R.nightLight;
      let pest = null;
      if (dark && r.items.length) for (const e of sim.world.query('raccoon')) {
        const c = sim.world.get(e, 'raccoon'), st = c.fsm.state;
        if (st === 'hidden' || st === 'flee' || st === 'retreat' || st === 'thwacked') continue;
        const cx = c.body.x + c.body.w / 2;
        if (cx >= r.x - R.raccoonReach && cx <= r.x + r.w + R.raccoonReach) pest = c;
      }
      r.knockT = pest ? r.knockT + dt : 0;
      if (pest && r.knockT >= R.knockEvery) { r.knockT = 0; knockOff(sim, r, pest.face ?? 1); sim.say(sim.player, 'The raccoon is in the rack!'); }
    }
    sim.racks = (sim.racks ?? []).filter((r) => sim.structure.has(r.id));
  },
};

/** Extra structure load per node from racks: {nodeId: load}. */
export function rackLoads(sim) {
  const out = {};
  for (const r of sim.racks ?? []) if (r.node) out[r.node] = (out[r.node] ?? 0) + r.load;
  return out;
}

/** Greybox: a frame with the items stacked on it. */
export function drawRacks(ctx, sim, view, colours) {
  for (const r of sim.racks ?? []) {
    const x = Math.round(r.x - view.x), y = Math.round(r.y - view.y);
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(x, y - 30, 3, 30); ctx.fillRect(x + r.w - 3, y - 30, 3, 30);
    for (let k = 0; k < 3; k++) ctx.fillRect(x, y - 8 - k * 10, r.w, 2);
    r.items.forEach((it, i) => { ctx.fillStyle = colours[it.kind] ?? '#c8a070'; ctx.fillRect(x + 2, y - 12 - i * 5, r.w - 4, 4); });
  }
}
