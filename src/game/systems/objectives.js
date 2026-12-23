// Objectives: everything in the top-left list must be done before the level ends (Mike, 2026-12-23).
// `required` sockets make up the main goal; the rest (level `objectives.extras`) are listed on their own
// lines and count just the same. The saw asks spareOf() first, so cutting can never cause a shortfall
// (only losing an item can). Emits levelComplete once. Objective failure (a required material lost with no spare left, or an
// in-world timer such as a gnawed rope in M5) sends Luke back to the checkpoint without costing a
// life, and restocks what was lost. Milestone: M3 (goals), M4 (failure).

import { respawn } from './checkpoints.js';
import { spawnItem } from '../entities/material.js';
import { truckLine } from './deliveries.js';
import { stormLine } from './weather.js';
import { neighborLine } from '../entities/neighbor-yard.js';
import { boardsLeft, frameLine } from './frame.js';
import { movieLine } from './movie.js';
import { inspectionLine } from './inspection.js';

/** Fail the objective: back to the checkpoint, no life lost. */
export function failObjective(sim, reason) {
  sim.events.emit('objectiveFailed', { reason });
  sim.failures = (sim.failures ?? 0) + 1;
  respawn(sim, { costNails: false });
  sim.say(sim.player, reason);
}

/** Does this socket hold the level open? Main-goal sockets always; the others in any level that lists objectives (not the test rooms). */
export const counts = (sim, s) => s.required || !!sim.level.def.objectives;

/** M19: what a crow is flying off with is not lost. */
function crowLoot(sim) { const out = []; for (const id of sim.world.query('crow')) { const kind = sim.world.get(id, 'crow').loot?.item; if (kind) out.push({ kind }); } return out; }

const MADE = new Set(['pizza', 'permit']); // M20: things the treehouse makes, never lost for good; M21: the inspector brings the permit

/** Material still needed by the open objectives, and what is left (piles, loose, carried, crate). */
function materialCounts(sim) {
  const need = {}, have = {};
  const { world, player: p } = sim;
  for (const id of world.query('socket')) {
    const s = world.get(id, 'socket');
    if (counts(sim, s) && !s.filled && s.accepts && !MADE.has(s.accepts)) need[s.accepts] = (need[s.accepts] ?? 0) + s.need - s.have;
  }
  for (const id of world.query('pile')) { const pl = world.get(id, 'pile'); have[pl.kind] = (have[pl.kind] ?? 0) + pl.count; }
  for (const id of world.query('item')) { const it = world.get(id, 'item'); have[it.kind] = (have[it.kind] ?? 0) + 1; }
  for (const id of world.query('station')) if (world.get(id, 'station').type === 'toolbox') have.toolbox = (have.toolbox ?? 0) + 1; // the workbench takes one
  if (p.carry) have[p.carry.kind] = (have[p.carry.kind] ?? 0) + 1;
  for (const it of [...(sim.pulley?.stack ?? []), ...(sim.tackle?.stack ?? []), ...(sim.winch?.stack ?? []), ...(sim.racks ?? []).flatMap((r) => r.items), ...(sim.carts ?? []).flatMap((c) => c.stack), ...(sim.truck?.stack ?? []), ...(sim.truck?.orders ?? []), ...crowLoot(sim)]) have[it.kind] = (have[it.kind] ?? 0) + 1; // M12: crate stack and racks; M14 tackle, M15 winch
  return { need, have };
}

/** How many of `kind` are left over after every open objective is served (negative = short). */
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
    let required = 0, filled = 0, extras = 0, extrasFilled = 0;
    for (const id of sim.world.query('socket')) {
      const s = sim.world.get(id, 'socket');
      if (s.required) { required++; if (s.filled) filled++; } else if (counts(sim, s)) { extras++; if (s.filled) extrasFilled++; }
    }
    sim.progress = { required, filled, extras, extrasFilled };
    const short = materialShortfall(sim);
    if (short) {
      const [kind, n] = short;
      let pile = null;
      for (const id of sim.world.query('pile')) { const pl = sim.world.get(id, 'pile'); if (pl.kind === kind) { pile = pl; break; } }
      if (pile) pile.count += n;
      else for (let i = 0; i < n; i++) spawnItem(sim.world, kind, sim.checkpoint.x + 30, sim.checkpoint.y); // one of a kind (the hammock, the fridge): back at the checkpoint
      failObjective(sim, `Lost a ${kind}. Back to the checkpoint.`);
    }
    if (required > 0 && filled === required && extrasFilled === extras && !boardsLeft(sim)) { // M18: the worn boards too
      sim.complete = true; sim.events.emit('levelComplete', { applied: [...sim.applied] }); }
  },
};

/** Debug view: what still holds the level open. */
export function debugObjectives(sim, overlay) {
  const open = [];
  for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (counts(sim, s) && !s.filled) open.push(s.id); }
  const P = sim.progress;
  overlay.section('OBJECTIVES');
  overlay.value('main goal', `${P.filled}/${P.required}`);
  overlay.value('also listed', `${P.extrasFilled ?? 0}/${P.extras ?? 0}`);
  if (sim.frame) overlay.value('worn boards', `${boardsLeft(sim)} left`);
  overlay.value('open', open.length > 3 ? `${open.slice(0, 3).join(' ')} +${open.length - 3}` : open.join(' ') || 'none');
}

/** Objective lines for the HUD: [{text, done, extra}] (extra: listed on its own line, still needed to finish) */
export function objectiveLines(sim) {
  const lines = [];
  const main = sim.level.def.objectives?.main;
  if (main) lines.push({ text: sim.strings.get(main), done: sim.complete || (sim.progress.required > 0 && sim.progress.filled === sim.progress.required), progress: sim.progress });
  const truck = truckLine(sim); // M16: the timed delivery
  if (truck) lines.push({ text: truck, done: false, extra: true, timer: true });
  const storm = stormLine(sim); // M17
  if (storm) lines.push({ ...storm, extra: true, timer: !storm.done });
  const boards = frameLine(sim); // M18
  if (boards) lines.push({ ...boards, extra: true });
  const nap = neighborLine(sim); // M19
  if (nap) lines.push({ ...nap, extra: true, timer: true });
  const movie = movieLine(sim); // M20
  if (movie) lines.push({ ...movie, extra: true, timer: true });
  const visit = inspectionLine(sim); // M21
  if (visit) lines.push({ ...visit, extra: true, timer: true });
  for (const id of sim.world.query('socket')) {
    const s = sim.world.get(id, 'socket');
    if (!s.required) lines.push({ text: sim.strings.get(s.id), done: s.filled, extra: true });
  }
  return lines;
}
