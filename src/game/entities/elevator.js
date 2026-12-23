// The elevator (Level 9, M18): a car between two guide rails up the front of the stair tree. Addition
// spawns: {type: 'elevatorRails', x, stops: [y, ...]} (ground first), {type: 'elevatorCar'}, {type: 'elevatorMotor', x, y}. It runs by
// itself from stop to stop while the power is live: at the car, L goes up and S + L down (at the top, L
// goes down); at another stop, L calls it. Luke rides in it (player state "lift") with whatever he
// carries, and loose items standing in the car ride along, up to elevator.capacity load units in all. It
// draws power.loads.elevator while it runs. When the power goes mid-run the brake holds and lets it
// creep down to the next stop below. Feel values: tunables.elevator. Debug: shaft, stops, car, load. Milestone: M18.

import { approach } from '../engine.js';
import { loadWeight } from '../systems/loads.js';

const CAR = { w: 56, h: 74 }; // px, the car's inside (art)
const AT = 6;                 // px: how close to a stop's floor counts as standing at it

/** @param {object} sim @returns {Record<string, Function>} addition spawners */
export function elevatorSpawners(sim) {
  return {
    elevatorRails: (sp, add) => { sim.elevator = { node: add.id, x: sp.x, stops: sp.stops, y: sp.stops[0], py: sp.stops[0], w: CAR.w, h: CAR.h, car: false, motor: null, at: 0, to: null, v: 0, luke: false, items: [], braking: false, runs: 0 }; },
    elevatorCar: (sp, add) => { if (sim.elevator) { sim.elevator.car = true; sim.elevator.carBy = add.id; } },
    elevatorMotor: (sp, add) => { if (sim.elevator) { sim.elevator.motor = { x: sp.x, y: sp.y }; sim.elevator.motorBy = add.id; } },
  };
}

export const elevatorPowered = (sim) => !!(sim.elevator?.motor && sim.power?.live);
export const elevatorRunning = (sim) => sim.elevator?.to != null && !sim.elevator.braking;
/** Index of the stop whose floor is at y, or -1. */
export const stopAt = (e, y) => e.stops.findIndex((s) => Math.abs(s - y) <= AT);

/** Loose items standing in the car at its stop. */
function itemsAboard(sim, e) {
  const out = [];
  for (const id of sim.world.query('item', 'body')) { const b = sim.world.get(id, 'body'); if (Math.abs(b.x + b.w / 2 - e.x) <= e.w / 2 && Math.abs(b.y + b.h - e.y) <= AT) out.push(id); }
  return out;
}
/** Load units in the car if Luke steps in with what he holds. */
export function elevatorLoad(sim, e) {
  const p = sim.player;
  return itemsAboard(sim, e).reduce((n, id) => n + loadWeight(sim.T, sim.world.get(id, 'item').kind), 0) + (p.carry ? loadWeight(sim.T, p.carry.kind) : 0);
}

function start(sim, e, to, luke) {
  e.to = to; e.v = 0; e.luke = luke; e.braking = false; e.runs++;
  e.items = itemsAboard(sim, e);
  if (luke) { sim.player.running = false; sim.player.fsm.go('lift'); }
  sim.events.emit('elevatorStart', { up: e.stops[to] < e.y, luke });
}

/** M21: somebody other than Luke (entities/walker.js) sends the car to stop `to`. */
export const callElevator = (sim, to) => start(sim, sim.elevator, to, false);

/**
 * The elevator's part of the interaction pass (systems/carrying.js). @returns {boolean} handled
 */
export function elevatorInteract(sim, head, fx, fy, grounded) {
  const e = sim.elevator, p = sim.player, I = sim.input;
  if (!e?.car || !e.motor || !grounded || Math.abs(fx - e.x) > sim.T.elevator.reach) return false;
  const here = stopAt(e, fy);
  if (here < 0) return false;
  const muted = (text) => { sim.prompts.show('L', text, head, true); return true; };
  if (e.to != null) return muted('Elevator on its way');
  if (!elevatorPowered(sim)) return muted(sim.power?.tripped ? 'Tripped: reset the breaker' : 'No power');
  const press = (verb, act) => { sim.prompts.show('L', verb, head); if (I.pressed('interact')) { I.consume?.('interact'); act(); sim.prompts.used(verb); } return true; };
  if (e.at !== here) return press('Call elevator', () => start(sim, e, here, false));
  if (elevatorLoad(sim, e) > sim.T.elevator.capacity) return muted('Too heavy: lighten the car');
  const top = here === e.stops.length - 1;
  if (top || (here > 0 && I.held('down'))) return press('Elevator down', () => start(sim, e, here - 1, true));
  return press(here > 0 ? 'Elevator up (S+L down)' : 'Elevator up', () => start(sim, e, here + 1, true));
}

/** Player state "lift": Luke stands in the car; elevatorSystem moves them both. */
export const LIFT_STATE = {
  enter(p) { p.body.climbing = false; p.ramp = null; p.onGround = false; p.airTop = null; },
  exit(p) { if (p.sim?.elevator) p.sim.elevator.luke = false; },
  update(p) {
    p.body.vx = 0; p.body.vy = 0; p.airTop = null; p.onGround = false;
    if (!p.sim?.elevator?.luke) return 'fall';
  },
};

export const elevatorSystem = {
  name: 'elevator',
  update(sim, dt) {
    const e = sim.elevator, E = sim.T.elevator;
    if (!e) return;
    e.py = e.y;
    if (e.to == null) return;
    if (!elevatorPowered(sim) && !e.braking) { // the brake: down to the next stop below, slowly
      e.braking = true; e.v = 0; e.to = e.stops.findLastIndex((y) => y >= e.y - 0.5);
      if (e.luke) sim.say(sim.player, sim.strings.get('l9.brake'));
      sim.events.emit('elevatorBrake', {});
    }
    const goal = e.stops[e.to], left = Math.abs(goal - e.y), top = e.braking ? E.brakeSpeed : E.speed;
    e.v = approach(e.v, Math.min(top, Math.sqrt(2 * E.accel * left) + E.crawl), E.accel * dt);
    const y = approach(e.y, goal, e.v * dt), dy = y - e.y;
    e.y = y;
    for (const id of e.items) if (sim.world.alive(id)) { const b = sim.world.get(id, 'body'); b.y += dy; b.vy = 0; b.resting = true; }
    if (e.luke) {
      const b = sim.player.body;
      b.x = approach(b.x, e.x - b.w / 2, E.stepIn * dt); b.y = e.y - b.h; b.vx = b.vy = 0;
    }
    if (y !== goal) return;
    e.at = e.to; e.to = null; e.v = 0; e.braking = false; e.items = [];
    if (e.luke) sim.player.fsm.go('fall'); // on his feet at the stop's floor
    sim.events.emit('elevatorStop', { x: e.x, y: e.y });
  },
};

/** A piece came down (sim.js). Without its rails or its car nobody rides: whoever is in it falls. */
export function elevatorLost(sim, id) {
  const e = sim.elevator;
  if (!e || (id !== e.node && id !== e.carBy && id !== e.motorBy)) return;
  if (id === e.motorBy) { e.motor = null; return; }
  if (e.luke) sim.player.fsm.go('fall');
  if (id === e.node) sim.elevator = null; else Object.assign(e, { car: false, to: null, at: 0, y: e.stops[0], items: [], braking: false });
}

/** Shaft, stops, the car and its load for the debug overlay. */
export function debugElevator(sim, overlay) {
  const e = sim.elevator;
  if (!e) return;
  overlay.box(e.x - e.w / 2, e.stops.at(-1), e.w, e.stops[0] - e.stops.at(-1), '#467');
  for (const y of e.stops) overlay.box(e.x - sim.T.elevator.reach, y - 60, sim.T.elevator.reach * 2, 60, '#6cf');
  if (e.car) overlay.box(e.x - e.w / 2, e.y - e.h, e.w, e.h, e.to == null ? '#8f8' : e.braking ? '#f66' : '#ff8');
  overlay.section('ELEVATOR');
  overlay.value('state', `${!e.car ? 'rails only' : !e.motor ? 'no motor' : e.braking ? 'BRAKE' : e.to != null ? `to stop ${e.to}` : `at stop ${e.at}`}${elevatorPowered(sim) ? '' : ', no power'}`);
  overlay.meter('speed', e.v / sim.T.elevator.speed, { note: `${Math.round(e.v)} px/s, run ${e.runs}` });
  const load = elevatorLoad(sim, e);
  overlay.meter('load', Math.min(1, load / sim.T.elevator.capacity), { note: `${load}/${sim.T.elevator.capacity}`, color: load > sim.T.elevator.capacity ? '#ff5a4a' : null });
}
