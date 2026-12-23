// Objectives: the main goal is "every required socket filled"; extras are optional sockets. The
// saw asks spareOf() first, so cutting can never cause a shortfall (only losing an item can). Emits
// levelComplete once. Objective failure (a required material lost with no spare left, or an
// in-world timer such as a gnawed rope in M5) sends Luke back to the checkpoint without costing a
// life, and restocks what was lost. Milestone: M3 (goals), M4 (failure).

import { respawn } from './checkpoints.js';
import { truckLine } from './deliveries.js';

/** Fail the objective: back to the checkpoint, no life lost. */
export function failObjective(sim, reason) {
  sim.events.emit('objectiveFailed', { reason });
  sim.failures = (sim.failures ?? 0) + 1;
  respawn(sim, { costNails: false });
  sim.say(sim.player, reason);
}

/** Material still needed by open required sockets, and what is left (piles, loose, carried, crate). */
function materialCounts(sim) {
  const need = {}, have = {};
  const { world, player: p } = sim;
  for (const id of world.query('socket')) {
    const s = world.get(id, 'socket');
    if (s.required && !s.filled && s.accepts) need[s.accepts] = (need[s.accepts] ?? 0) + s.need - s.have;
  }
  for (const id of world.query('pile')) { const pl = world.get(id, 'pile'); have[pl.kind] = (have[pl.kind] ?? 0) + pl.count; }
  for (const id of world.query('item')) { const it = world.get(id, 'item'); have[it.kind] = (have[it.kind] ?? 0) + 1; }
  if (p.carry) have[p.carry.kind] = (have[p.carry.kind] ?? 0) + 1;
  for (const it of [...(sim.pulley?.stack ?? []), ...(sim.tackle?.stack ?? []), ...(sim.winch?.stack ?? []), ...(sim.racks ?? []).flatMap((r) => r.items), ...(sim.carts ?? []).flatMap((c) => c.stack), ...(sim.truck?.stack ?? [])]) have[it.kind] = (have[it.kind] ?? 0) + 1; // M12: crate stack and racks; M14 tackle, M15 winch
  return { need, have };
}

/** How many of `kind` are left over after the required sockets are served (negative = short). */
export function spareOf(sim, kind) {
  const { need, have } = materialCounts(sim);
  return (have[kind] ?? 0) - (need[kind] ?? 0);
}

function materialShortfall(sim) {
  const { need, have } = materialCounts(sim);
  const saw = [...sim.world.query('station')].some((id) => sim.world.get(id, 'station').type === 'saw');
  const sawable = saw ? 2 * Math.max(0, (have.beam ?? 0) - (need.beam ?? 0)) : 0; // a spare beam is 2 planks at the saw
  for (const [k, n] of Object.entries(need)) {
    const got = (have[k] ?? 0) + (k === 'plank' ? sawable : 0);
    if (got < n) return [k, n - got];
  }
  return null;
}

export const objectivesSystem = {
  name: 'objectives',
  update(sim) {
    if (sim.complete) return;
    let required = 0, filled = 0;
    for (const id of sim.world.query('socket')) {
      const s = sim.world.get(id, 'socket');
      if (!s.required) continue;
      required++; if (s.filled) filled++;
    }
    sim.progress = { required, filled };
    const short = materialShortfall(sim);
    if (short) {
      const [kind, n] = short;
      for (const id of sim.world.query('pile')) { const pl = sim.world.get(id, 'pile'); if (pl.kind === kind) { pl.count += n; break; } }
      failObjective(sim, `Lost a ${kind}. Back to the checkpoint.`);
    }
    if (required > 0 && filled === required) { sim.complete = true; sim.events.emit('levelComplete', { applied: [...sim.applied] }); }
  },
};

/** Objective lines for the HUD: [{text, done, extra}] */
export function objectiveLines(sim) {
  const lines = [];
  const main = sim.level.def.objectives?.main;
  if (main) lines.push({ text: sim.strings.get(main), done: sim.complete, progress: sim.progress });
  const truck = truckLine(sim); // M16: the timed delivery
  if (truck) lines.push({ text: truck, done: false, extra: true, timer: true });
  for (const id of sim.world.query('socket')) {
    const s = sim.world.get(id, 'socket');
    if (!s.required) lines.push({ text: sim.strings.get(s.id), done: s.filled, extra: true });
  }
  return lines;
}
