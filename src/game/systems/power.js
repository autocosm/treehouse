// Power (Level 4, electrification). The generator burns fuel (faster under load) and is noisy at
// night. Cable runs carry its power along the level's `power.route` to the breaker box; once the
// breaker is switched on, devices (the work lamp, the string lights, the mini fridge) draw load.
// Values: fuel 0..1, load 0..capacity, fray 0..1 per cable run. Load over capacity for
// power.tripAfter s trips the breaker (so does a dead short: a run frayed to 1 while energized); L at
// the breaker box (or at the generator before the box is up) resets it. A run frayed past
// power.frayAt sparks: it adds load and shocks Luke when he is near it, unless he wears rubber
// gloves. Tape (J at the spark) patches a fray. Rushed cable runs start frayed; squirrels chew them.
// M15 (Level 6): the electric winch draws power.loads.winch while it hauls, and the motion
// floodlight (addition spawn {type: 'floodlight', x, y, x0, x1, groundY}) lights for flood.hold s after
// motion in its cone at night (Luke, or the coyote, which it scares off), drawing loads.floodlight.
// M17 (Level 8): the space heater draws power.loads.heater all the time but in eco mode, so hauling on the
// winch beside it trips the breaker. The battery bank (Mike, 2026-12-23) comes with a bigger breaker, and covers load over the breaker's capacity
// until it is flat, charges from what is spare, and keeps the lamp lit while the power is out. M18 (Level 9): the elevator's motor draws power.loads.elevator while it runs. M19 (Level 10): the drum loft's light (loads.loftLight), and the neighbor who switches the generator off (entities/neighbor-yard.js). M20 (Level 11): the television draws loads.tv while it is on, close to the breaker's limit. Feel values: tunables.power, battery, flood. Milestone: Level 4, M15.

import { hurt } from './damage.js';
import { elevatorRunning } from '../entities/elevator.js';

/** Power state on the sim, and the addition spawners that build it. */
export function createPower(sim) {
  const P = { gen: null, runs: {}, breaker: null, on: false, tripped: false, devices: [], load: 0, over: 0, surgeT: 0, surge: 0, energized: false, live: false, lastTrip: '' };
  sim.power = P;
  Object.assign(sim.spawners, {
    fuel: () => { if (P.gen) P.gen.fuel = 1; },
    genStart: () => { if (P.gen) { P.gen.running = P.gen.fuel > 0; P.gen.started = true; } },
    cable: (sp) => { P.runs[sp.run] = { id: sp.run, pts: sp.points, fray: 0, x: null, y: null }; },
    breaker: (sp) => { P.breaker = { x: sp.x, y: sp.y }; },
    switchOn: () => { P.on = true; P.tripped = false; },
    lamp: (sp) => { P.devices.push({ kind: 'lamp', x: sp.x, y: sp.y, wire: sp.wire ?? null }); },
    fridge: (sp) => { P.devices.push({ kind: 'fridge', x: sp.x, y: sp.y }); },
    floodlight: (sp) => { P.devices.push({ kind: 'floodlight', x: sp.x, y: sp.y, x0: sp.x0, x1: sp.x1, groundY: sp.groundY, lit: 0 }); }, // M15
    battery: (sp) => { P.battery = { x: sp.x, y: sp.y, charge: sim.T.battery.start, using: false }; }, // M17
    heater: (sp) => { P.devices.push({ kind: 'heater', x: sp.x, y: sp.y }); }, // M17
  });
  sim.events.on('additionApplied', ({ def, quality }) => {
    for (const sp of def.spawns ?? []) {
      const run = sp.type === 'cable' && P.runs[sp.run];
      if (!run) continue;
      let sock = null;
      for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (s.addition === def.id) sock = s; }
      const mid = run.pts.filter(Array.isArray)[1] ?? run.pts[0];
      run.x = sock ? sock.x + sock.w / 2 : mid[0]; run.y = sock ? sock.y : mid[1];
      run.fray = Math.min(0.95, (1 - (quality ?? 1)) * sim.T.power.rushedFray); // a rushed run starts frayed
    }
  });
  return P;
}

/** Spawn the generator from a level object. */
export function spawnGenerator(sim, o) { sim.power.gen = { x: o.x, y: o.y, fuel: o.fuel ?? 0, running: false, started: false }; }

/** Are the level's cable runs all laid? */
export const connected = (sim) => (sim.level.def.power?.route ?? []).every((id) => sim.power.runs[id]);
/** Can the switch go on: the generator is live and the cable reaches the breaker. */
export const powerReady = (sim) => !!sim.power?.energized && connected(sim);

/** Frayed, sparking runs (markers, taping, shocks): [{id, x, y, fray}]. */
export function fraySpots(sim) {
  const out = [];
  for (const r of Object.values(sim.power?.runs ?? {})) if (r.x != null && r.fray >= sim.T.power.frayAt) out.push({ id: r.id, x: r.x, y: r.y, fray: r.fray });
  return out;
}

/** Patch a fray (repair.js calls this when the tape hold finishes). */
export function tapeFray(sim, id) { const r = sim.power.runs[id]; if (r) r.fray = 0; }

/** Trip the breaker: everything past the generator goes dark until Luke resets it. */
export function trip(sim, why) {
  const P = sim.power;
  if (P.tripped) return;
  P.tripped = true; P.over = 0; P.lastTrip = why;
  sim.say(sim.player, why);
  sim.events.emit('power:trip', { why });
}

/** Wear on a cable run from a chewing squirrel; a dead short when it frays through while energized. @returns {boolean} true if it shorted */
export function chewRun(sim, id, amount) {
  const P = sim.power, r = P.runs[id];
  if (!r) return false;
  r.fray = Math.min(1, r.fray + amount);
  if (r.fray >= 1 && P.energized) { trip(sim, 'Short circuit!'); sim.events.emit('power:short', { id, x: r.x, y: r.y }); return true; }
  return false;
}

/** Device loads while the power is on. */
function deviceLoad(sim) {
  const L = sim.T.power.loads;
  let n = 0;
  const eco = sim.power.surge > 0 || sim.power.devices.some((d) => d.kind === 'floodlight' && d.lit > 0); // M17: the heater's eco mode gives way to those two, not to the winch
  for (const d of sim.power.devices) n += d.kind === 'floodlight' ? (d.lit > 0 ? L.floodlight : 0) : (d.kind === 'heater' && eco) || (d.kind === 'tv' && !d.on) ? 0 : L[d.kind] ?? 0;
  if (sim.winch?.hoisting) n += L.winch; // M15: the winch's motor while it hauls
  if (elevatorRunning(sim)) n += L.elevator; // M18
  for (const o of sim.outlets ?? []) if (o.power && o.charging) n += L.outlet; // M16: the shed outlet charging a board
  for (const id of sim.world.query('deco')) if (sim.world.get(id, 'deco').type === 'lights') n += L.lights;
  return n;
}

/**
 * Generator and breaker interactions, from carrying.js: refuel with a gas can, pull-start a stalled
 * generator (a hold), reset a tripped breaker. @returns {boolean} true when it took the interaction
 */
export function powerInteract(sim, head, fx, fy, grounded) {
  const P = sim.power, p = sim.player, T = sim.T, I = sim.input;
  if (!P?.gen || !grounded) return false;
  const near = (x, y, r) => Math.abs(fx - x) <= r && Math.abs(fy - y) <= 40;
  const resetAt = P.breaker ?? P.gen;
  if (P.tripped && near(resetAt.x, resetAt.y, T.power.reach)) {
    sim.prompts.show('L', 'Reset', head);
    if (I.pressed('interact')) { P.tripped = false; P.over = 0; P.surge = 0; sim.say(p, 'Breaker reset.'); sim.events.emit('power:reset', {}); }
    return true;
  }
  if (!near(P.gen.x, P.gen.y, T.power.reach) || !P.gen.started) return false;
  if (p.carry?.kind === 'gascan' && P.gen.fuel < T.power.refuelBelow) {
    sim.prompts.show('L', 'Refuel', head);
    if (I.pressed('interact')) { p.carry = null; P.gen.fuel = 1; sim.say(p, 'Topped up.'); }
    return true;
  }
  if (!p.carry && !P.gen.running && P.gen.fuel > 0) {
    sim.prompts.show('L', 'Pull start', head);
    if (I.pressed('interact')) { p.action = { type: 'pull', t: 0, dur: T.power.pullTime, target: P.gen }; p.locked = true; p.body.vx = 0; p.facing = Math.sign(P.gen.x - fx) || p.facing; }
    return true;
  }
  return false;
}

/** The pull-start hold finished (carrying.js). */
export function finishPull(sim) {
  const g = sim.power.gen;
  g.running = g.fuel > 0;
  sim.player.stamina = Math.max(0, sim.player.stamina - sim.T.power.pullStamina);
  sim.say(sim.player, g.running ? 'She runs!' : 'No gas.');
}

export const powerSystem = {
  name: 'power',
  update(sim, dt) {
    const P = sim.power, T = sim.T, W = T.power, g = P?.gen;
    if (!g) return;
    if (g.running && g.fuel <= 0) { g.running = false; sim.say(sim.player, 'Out of gas.'); sim.events.emit('power:out', {}); }
    P.energized = g.running && !P.tripped;
    P.live = P.energized && connected(sim) && !!P.breaker && P.on;
    P.backup = !P.live && P.on && P.battery?.charge > 0; // M17: the battery keeps the lamp lit while the breaker or the generator is out
    // the fridge's compressor kicks in now and then
    const fridge = P.live && P.devices.some((d) => d.kind === 'fridge');
    P.surgeT = fridge ? P.surgeT + dt : 0;
    if (fridge && P.surgeT >= W.surgeEvery) { P.surgeT = 0; P.surge = W.surgeTime; }
    updateFloodlights(sim, dt);
    P.surge = Math.max(0, P.surge - dt);
    if (P.energized && Object.values(P.runs).some((r) => r.fray >= 1)) { trip(sim, 'Short circuit!'); P.energized = P.live = false; } // a run frayed through
    const sparks = P.energized ? fraySpots(sim) : [];
    P.load = (P.live ? deviceLoad(sim) + (P.surge > 0 ? W.surgeLoad : 0) : 0) + sparks.length * W.sparkLoad;
    const over = runBattery(sim, dt);
    if (P.energized && over) { P.over += dt; if (P.over >= W.tripAfter) trip(sim, 'Overload! Breaker tripped.'); }
    else P.over = 0;
    if (g.running) { g.fuel = Math.max(0, g.fuel - W.fuelDrain * (W.idleFuel + P.load) * dt); sim.noise(W.genNoise * dt, { x: g.x, what: 'generator' }); }
    // live sparks bite
    const p = sim.player, fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
    for (const s of sparks) {
      if (Math.abs(fx - s.x) > W.shockReach || Math.abs(fy - s.y) > 30) continue;
      if (p.armor.rubber) continue;
      if (hurt(sim, T.damage.shock, 'shock', s.x)) sim.say(p, 'ZZT! Live wire!');
    }
    sim.values.load = P.load / breakerLimit(sim);
    sim.values.fuel = g.fuel;
  },
};

/** What the breaker carries before it is overloaded: more once the battery bank and its bigger breaker are wired in (M17). */
export const breakerLimit = (sim) => sim.T.power.capacity + (sim.power?.battery ? sim.T.battery.breaker : 0);

/**
 * M17: the battery bank. Load over the breaker's capacity comes out of it, so nothing trips until it is flat; spare capacity charges
 * it back up. While the power is out it runs the lamp. @returns {boolean} overloaded with nothing left to cover it
 */
function runBattery(sim, dt) {
  const P = sim.power, B = P.battery, K = sim.T.battery, extra = P.load - breakerLimit(sim);
  if (!B) return extra > 0;
  B.using = false;
  if (P.backup) { B.using = true; B.charge = Math.max(0, B.charge - (K.lamp / K.size) * dt); return false; }
  if (!P.energized) return false;
  if (extra <= 0) { B.charge = Math.min(1, B.charge + (Math.min(-extra, K.chargeMax) / K.size) * dt); return false; }
  B.using = B.charge > 0;
  B.charge = Math.max(0, B.charge - (extra / K.size) * dt);
  return !B.using;
}

/** Is the lamp lit: mains, or the battery bank's backup? */
export const lampLit = (sim) => !!(sim.power?.live || sim.power?.backup);

/** M15: motion in a floodlight's cone at night (Luke, or a coyote out of its den) lights it for flood.hold s. */
function updateFloodlights(sim, dt) {
  const P = sim.power, F = sim.T.flood, night = (sim.values.light ?? 1) < F.nightBelow;
  for (const d of P.devices) {
    if (d.kind !== 'floodlight') continue;
    if (!P.live || !night) { d.lit = 0; continue; }
    const inCone = (b) => b.x + b.w / 2 >= d.x0 && b.x + b.w / 2 <= d.x1 && b.y + b.h > d.y && b.y + b.h <= d.groundY + 8 && Math.abs(b.vx) > 5;
    let motion = inCone(sim.player.body);
    for (const id of sim.world.query('coyote')) { const c = sim.world.get(id, 'coyote'); if (c.fsm.state !== 'den' && inCone(c.body)) motion = true; }
    d.lit = motion ? F.hold : Math.max(0, d.lit - dt);
  }
}

/** Debug view: generator, breaker, load against capacity, fray per run, boxes at the sparks. */
export function debugPower(sim, overlay) {
  const P = sim.power, W = sim.T.power;
  if (!P?.gen) return;
  overlay.section('POWER');
  overlay.value('generator', `${P.gen.running ? 'running' : P.gen.started ? 'stalled' : 'off'}${P.tripped ? ' · TRIPPED' : ''}${P.live ? ' · live' : ''}`);
  overlay.meter('fuel', P.gen.fuel, { color: '#e0a04a' });
  const cap = breakerLimit(sim);
  overlay.meter('load', Math.min(1, P.load / cap), { note: `${P.load.toFixed(2)}/${cap.toFixed(2)}${P.over > 0 ? ' OVER' : ''}`, color: P.load > cap ? '#ff5a4a' : '#8fe08a' });
  for (const r of Object.values(P.runs)) overlay.meter(r.id.replace('l4-cable-', 'fray '), r.fray, { color: r.fray >= W.frayAt ? '#ff5a4a' : '#ffd24a' });
  if (P.battery) overlay.meter('battery', P.battery.charge, { color: '#7ad0c0', note: P.backup ? 'BACKUP' : P.battery.using ? 'covering' : '' });
  overlay.value('breaker', P.breaker ? (P.on ? 'on' : 'off') : 'not mounted');
  if (P.lastTrip) overlay.value('last trip', P.lastTrip);
  for (const d of P.devices) if (d.kind === 'floodlight') { overlay.box(d.x0, d.y, d.x1 - d.x0, d.groundY - d.y, d.lit > 0 ? '#ff0' : '#776'); overlay.label(d.x0, d.y - 10, `flood ${d.lit > 0 ? `lit ${d.lit.toFixed(1)}s` : 'dark'}`); }
  for (const s of fraySpots(sim)) { overlay.box(s.x - W.shockReach, s.y - 30, W.shockReach * 2, 30, '#ff0'); overlay.label(s.x - 10, s.y - 40, `fray ${s.fray.toFixed(2)}`); }
}
