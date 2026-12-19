// Loads (M12): load weights for batches of material (tunables.load.weight: plank 1, beam 3, toolbox
// 3, gas can 2, fridge 5), the crate pulley's stack (up to its capacity in weight), crate sway in the
// wind, rushed loads that spill on the way up, rope wear while hoisting, the restock points (a
// toolbox station or a hauled-up tool bucket) and the debug view for all of it: stack contents and
// weight over each crate and rack, restock radii around the toolboxes and the bucket.
// Carry feel is unchanged: carrying still uses tunables.materials. Milestone: M12.

import { spawnItem } from '../entities/material.js';

/** Load weight of one item kind (crate and rack capacity units). */
export const loadWeight = (T, kind) => T.load.weight[kind] ?? 1;

/** Total load weight of a list of carried items ({kind}). */
export const stackWeight = (T, items) => items.reduce((w, it) => w + loadWeight(T, it.kind), 0);

/** Does an item of `kind` fit on a stack with `cap` weight units? */
export const fits = (T, items, cap, kind) => stackWeight(T, items) + loadWeight(T, kind) <= cap + 1e-9;

/** Restock points: toolbox stations, and a tool bucket hauled to the top with nails in it. */
export function restockPoints(sim) {
  const out = [];
  for (const id of sim.world.query('station')) { const s = sim.world.get(id, 'station'); if (s.type === 'toolbox') out.push({ kind: 'toolbox', x: s.x + s.w / 2, y: s.y, reach: sim.T.supplies.toolboxReach + s.w / 2 }); }
  const b = sim.bucket;
  if (b?.hung && b.y <= b.top + 0.5 && b.nails > 0) out.push({ kind: 'bucket', x: b.x, y: b.top, reach: sim.T.bucket.reach });
  return out;
}

/** The crate per step: sway with the wind (more when loaded), spill a loose item halfway up. */
export const loadsSystem = {
  name: 'loads',
  update(sim, dt) {
    const c = sim.pulley, L = sim.T.load;
    if (!c) return;
    const w = stackWeight(sim.T, c.stack);
    c.t = (c.t ?? 0) + dt;
    const target = (sim.values.wind ?? 0) * L.windSwing * Math.min(1, w / c.capacity) * Math.sin(c.t * L.swingRate);
    c.sway = (c.sway ?? 0) + (target - (c.sway ?? 0)) * Math.min(1, dt * 4);
    const mid = (c.top + c.ground) / 2;
    const i = c.stack.findIndex((it) => it.loose);
    if (i >= 0 && c.y <= mid && c.y < c.ground - 1) { // a rushed load slips out halfway up
      const [it] = c.stack.splice(i, 1);
      const id = spawnItem(sim.world, it.kind, c.x + c.sway, c.y - c.h, it.home);
      sim.world.get(id, 'body').vx = (c.sway >= 0 ? 1 : -1) * 60;
      sim.say(sim.player, `The ${it.kind} slipped out!`);
      sim.events.emit('spill', { kind: it.kind });
    }
  },
};

/** Debug: stack contents and weight over each crate and rack; restock radii. */
export function debugLoads(sim, overlay) {
  const T = sim.T, c = sim.pulley;
  if (c) overlay.label(c.x - 20, c.y - c.h - 22, `crate ${stackWeight(T, c.stack)}/${c.capacity} ${c.stack.map((it) => it.kind + (it.loose ? '!' : '')).join(',') || 'empty'}`);
  for (const r of sim.racks ?? []) overlay.label(r.x, r.y - 34, `rack ${r.items.length}/${r.slots} w${stackWeight(T, r.items)} +${r.load.toFixed(1)} on ${r.node}`);
  for (const q of restockPoints(sim)) overlay.box(q.x - q.reach, q.y - 30, q.reach * 2, 30, q.kind === 'bucket' ? '#6cf' : '#f80');
  if (sim.bucket) overlay.label(sim.bucket.x - 16, sim.bucket.y - 24, `bucket ${sim.bucket.nails} nails`);
  overlay.section('LOADS');
  if (c) overlay.meter('crate', Math.min(1, stackWeight(T, c.stack) / c.capacity), { note: `${stackWeight(T, c.stack)}/${c.capacity}` });
  for (const r of sim.racks ?? []) overlay.meter('rack', r.items.length / r.slots, { note: `${r.items.length}/${r.slots}` });
}
