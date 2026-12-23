// The cabin in the storm (Level 8, M17): leaks, soaking, the snow on its roof, the shovel, the
// heater's warmth and the generator's tarp. While it rains, a leak opens every cabin.leakEvery s or
// so at one of the level's leak spots; J under it patches it (a nail), but not in the dark: a tripped
// breaker has to be reset first. Open leaks, and open sides, soak the cabin; soaked through, Luke is
// back at the checkpoint and the rain eases for a moment. Snow lies in drifts along the roof: its
// weight loads the roof (structure.js), so it caves in if nobody shovels it. J with the shovel in
// hand clears the drift underfoot. An untarped generator gets wet and trips. Feel values:
// tunables.cabin, shovel, storm. Debug: soak, leaks, drifts and roof load. Milestone: M17.

import { createRng } from '../engine.js';
import { trip, lampLit } from './power.js';
import { failObjective } from './objectives.js';

/** Cabin state, on the weather state `W`. */
export function createCabin(sim, W) {
  const { roof, cabin, seed } = W.def, w = (roof.x1 - roof.x0) / roof.drifts;
  Object.assign(W, { rng: createRng(seed + 1), soak: 0, soaks: 0, lull: 0, leakT: null, genWet: 0,
    leaks: cabin.leaks.map((x) => ({ x, y: cabin.floor, open: false, patched: 0 })),
    drifts: Array.from({ length: roof.drifts }, (_, i) => ({ x0: roof.x0 + i * w, x1: roof.x0 + (i + 1) * w, amount: 0 })) });
  sim.events.on('collapsed', ({ id }) => { if (id === roof.id) { for (const d of W.drifts) d.amount = 0; for (const l of W.leaks) l.open = false; } });
}

export const roofUp = (sim) => sim.applied.includes(sim.weather?.def.roof.id);
/** Roof, walls and door all standing. */
export const cabinClosed = (sim) => sim.weather.def.cabin.closed.every((id) => sim.applied.includes(id));
export const soakedPct = (W) => Math.round(100 * W.soak);
/** Snow on the roof, 0 bare .. 1 full. */
export const snowLeft = (W) => W.drifts.reduce((n, d) => n + d.amount, 0) / W.drifts.length;
/** Extra load per addition from lying snow. @returns {Record<string, number>} */
export const snowLoads = (sim) => (sim.weather && roofUp(sim) ? { [sim.weather.def.roof.id]: snowLeft(sim.weather) * sim.T.storm.snowLoad } : {});
/** The heater is in and running. */
export const heaterOn = (sim) => !!sim.power?.live && sim.power.devices.some((d) => d.kind === 'heater');
/** Too dark in there to find a leak: night, and neither the mains nor the battery bank to light the lamp. */
export const tooDark = (sim) => (sim.values.light ?? 1) < sim.T.cabin.darkBelow && !lampLit(sim);

/** The open leak Luke can reach from here, or null. */
export function leakNear(sim, fx, fy) {
  return sim.weather?.leaks.find((l) => l.open && Math.abs(l.x - fx) <= sim.T.cabin.leakReach && Math.abs(l.y - fy) < 20) ?? null;
}
export function patchLeak(sim, leak) { leak.open = false; leak.patched++; sim.events.emit('leak:patched', { x: leak.x }); }

/** A night's snow on every drift (less of it over a warm cabin). */
export function nightSnow(sim, W) {
  if (roofUp(sim)) for (const d of W.drifts) d.amount = Math.max(d.amount, sim.T.storm.overnight * (heaterOn(sim) ? 1 - sim.T.cabin.heatMelt : 1));
}

/** Clear the drift at x with one stroke. @returns {boolean} there was snow to move */
export function shovelAt(sim, x, y) {
  const W = sim.weather, S = sim.T.shovel;
  if (!W || !roofUp(sim) || Math.abs(y - W.def.roof.y) > 8) return false;
  const d = W.drifts.find((q) => q.amount > 0 && x >= q.x0 - S.reach && x <= q.x1 + S.reach);
  if (!d) return false;
  d.amount = d.amount - S.scoop < S.clean ? 0 : d.amount - S.scoop;
  sim.events.emit('shovel', { x: (d.x0 + d.x1) / 2, y: W.def.roof.y });
  return true;
}

/** Called by the weather system each step. */
export function updateCabin(sim, W, dt) {
  const C = sim.T.cabin, rain = W.sky.rain, has = (id) => sim.applied.includes(id), up = roofUp(sim);
  if (up && W.phase === 'snow' && !W.slept) for (const d of W.drifts) d.amount = Math.min(1, d.amount + W.sky.snow * sim.T.storm.roofRate * dt);
  // the generator, out in the rain
  if (!has(W.def.tarp) && sim.power?.energized && rain > 0.2) {
    W.genWet += rain * dt;
    if (W.genWet >= C.genSoak) { W.genWet = 0; trip(sim, sim.strings.get('l8.wetGen')); }
  }
  W.lull = Math.max(0, W.lull - dt);
  if (W.phase === 'storm') W.sky.front({ intensity: W.lull > 0 ? C.lullRain : 1 });
  if (!up) { W.soak = 0; return; }
  // leaks: one at a time, more often through a rushed roof, less with gutters
  if (W.phase === 'storm' && rain > 0.3) {
    const q = sim.structure.get(W.def.roof.id)?.meta.quality ?? 1, every = C.leakEvery * (has(W.def.gutters) ? C.gutterGain : 1) * (1 - C.rushedLeaks * (1 - q));
    W.leakT ??= every * 0.5;
    W.leakT -= dt;
    if (W.leakT <= 0) {
      W.leakT = every * (0.7 + 0.6 * W.rng.next());
      const dry = W.leaks.filter((l) => !l.open), l = dry[Math.floor(W.rng.next() * dry.length)];
      if (l) { l.open = true; sim.events.emit('leak', { x: l.x, y: l.y }); }
    }
  }
  const open = W.leaks.filter((l) => l.open).length, sides = W.def.cabin.closed.filter((id) => !has(id)).length;
  W.soak += rain * (open * C.leakSoak + sides * C.sideSoak) * dt;
  if (!open && !sides) W.soak -= C.dry * (heaterOn(sim) ? C.heatDry : 1) * dt;
  W.soak = Math.max(0, W.soak);
  if (W.phase !== 'storm') W.soak = Math.min(W.soak, 0.99);
  if (W.soak >= 1) { // lost this round
    W.soaks++; W.soak = C.after; W.lull = C.lull;
    failObjective(sim, sim.strings.get('l8.soaked'));
  }
}

/** Debug view: soak, leaks and their timer, snow per drift, the load it puts on the roof, the tarp. */
export function debugCabin(sim, overlay) {
  const W = sim.weather;
  if (!W) return;
  const { roof, cabin } = W.def, n = sim.structure.get(roof.id);
  overlay.section('CABIN');
  overlay.meter('soak', W.soak, { color: W.soak > 0.6 ? '#ff5a4a' : '#5aa8f0', note: W.soaks ? `lost x${W.soaks}` : '' });
  overlay.value('leaks', `${W.leaks.filter((l) => l.open).length} open${W.leakT != null ? `, next ${W.leakT.toFixed(1)} s` : ''}${tooDark(sim) ? ', too dark' : ''}`);
  overlay.meter('roof snow', snowLeft(W), { color: '#ffffff', note: n ? `${n.carried.toFixed(1)}/${n.capacity}` : 'no roof' });
  overlay.value('generator', sim.applied.includes(W.def.tarp) ? 'tarped' : `bare, wet ${W.genWet.toFixed(0)}/${sim.T.cabin.genSoak} s`);
  overlay.value('heater', heaterOn(sim) ? 'on' : 'off');
  overlay.box(roof.x0, roof.y, roof.x1 - roof.x0, cabin.floor - roof.y, cabinClosed(sim) ? '#6f6' : '#fa4');
  for (const l of W.leaks) overlay.box(l.x - 4, roof.y + 34, 8, cabin.floor - roof.y - 34, l.open ? '#4af' : '#345');
  for (const d of W.drifts) if (d.amount > 0) { overlay.box(d.x0, roof.y - 20 * d.amount, d.x1 - d.x0, 20 * d.amount, '#fff'); overlay.label(d.x0 + 4, roof.y - 34, d.amount.toFixed(2)); }
}
