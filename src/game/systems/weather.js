// The storm (Level 8, M17), on the engine's weather field (engine/world/weather.js). A level's
// `weather` block names the hours: rain hits at `at` (5 PM), lightning takes the street's power out at
// `strikeAt`, it turns cold at `coldAt`, and at `end` (8 PM, when bed opens) the front passes over if
// the cabin is closed in (roof, walls, door), or stalls and comes back the next day if it isn't. Snow
// then falls all night and lies on the roof until it is shoveled off. Phases: before -> storm -> snow
// -> after. Sockets that require "weather:storm" or "weather:clear" open as the phases pass. With
// nothing left to build before the rain, the clock hurries on.
// What it does to Luke and the builds: wet and icy decks lower grip, rushing on an icy stair slips,
// rain wears uncovered decks, snow loads the roof, a carried roofing panel is a sail (wind.js).
// M18: a level whose block says `calm` keeps the cabin and its roof but has no storm (phase 'after' from the start).
// Leaks, soaking, the shovel and the generator's tarp: systems/cabin.js. Feel values:
// tunables.weather, storm, ice, panel. Debug: a graph of the last minutes, the phase and the strike.

import { createWeather, FLAG, rampUpDir } from '../engine.js';
import { trip } from './power.js';
import { clockLabel } from './clock.js';
import { socketOpen } from '../entities/socket.js';
import { createCabin, updateCabin, cabinClosed, soakedPct, snowLeft, nightSnow, roofUp } from './cabin.js';

/** Weather state on the sim (null in a level without a `weather` block). */
export function createStorm(sim) {
  const def = sim.level.def.weather;
  sim.weather = null;
  if (!def) return;
  const W = sim.weather = { def, sky: createWeather({ seed: def.seed }), phase: def.calm ? 'after' : 'before', day: 1, struck: false, outage: false, slept: false, hurry: false, tries: 0,
    base: { wind: sim.wind.base, cloud: sim.clock.cloud, rate: sim.clock.rate } };
  createCabin(sim, W);
  sim.events.on('dayStart', () => morning(sim, W));
  sim.events.on('power:reset', () => { if (W.outage && !W.beat) { W.beat = true; sim.say(sim.player, sim.strings.get('l8.outage')); } });
}

const hour = (sim) => sim.clock.t * 24;

/** Is this point under the roof (and so out of the rain)? */
export function underRoof(sim, x, y) {
  const W = sim.weather, r = W?.def.roof;
  return !!r && roofUp(sim) && x >= r.x0 && x <= r.x1 && y > r.y && y <= W.def.cabin.floor;
}

/** Is Luke out in it? */
export function outdoors(sim) {
  const b = sim.player.body, x = b.x + b.w / 2, y = b.y + b.h;
  return !underRoof(sim, x, y) && !(sim.level.map.flagsAtPx(x, b.y + b.h / 2) & FLAG.SHELTER);
}

/** Grip multiplier from wet and ice under open sky (systems/grip.js). */
export function weatherGrip(sim) {
  const W = sim.weather;
  if (!W || !outdoors(sim)) return 1;
  return Math.max(0, 1 - sim.T.ice.wetLoss * W.sky.wet - sim.T.ice.iceLoss * iceNow(sim));
}

/** How icy the stairs are: the gutters carry most of the drip off. */
export const iceNow = (sim) => (sim.weather?.sky.ice ?? 0) * (sim.applied.includes(sim.weather?.def.gutters) ? sim.T.ice.gutter : 1);

/** Rain wear per s on a built piece that lies open to the sky (systems/structure.js). */
export function rainWear(sim, node) {
  const W = sim.weather, r = node.meta.rects.find((q) => q.tile);
  if (!W || !r || node.meta.metal || underRoof(sim, r.x + r.w / 2, r.y + 1)) return 0;
  return sim.T.structure.rainWear * W.sky.rain;
}

/** Everything that can be built before the rain is built. */
function nothingLeft(sim) {
  for (const id of sim.world.query('socket')) if (socketOpen(sim.world, sim.world.get(id, 'socket'))) return false;
  return true;
}

function unlock(sim, key) {
  for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); s.requires = s.requires.filter((r) => r !== `weather:${key}`); }
}

/** After a night: a new try at the storm, or the snow it left. */
function morning(sim, W) {
  W.sky.front({ intensity: 0, lightning: 0 }); W.sky.intensity = 0;
  if (W.phase !== 'snow') return;
  W.slept = true; W.sky.cover = 1; W.sky.ice = 1; W.sky.cold = 1; W.sky.intensity = sim.T.storm.flurries;
  W.sky.front({ intensity: sim.T.storm.flurries, cold: 1 });
  nightSnow(sim, W);
  sim.say(sim.player, sim.strings.get('l8.snowed'));
}

function phases(sim, W) {
  const h = hour(sim), D = W.def;
  if (W.phase === 'before' && sim.day >= W.day && h >= D.at && h < D.end) {
    W.phase = 'storm'; W.struck = false; W.tries++;
    W.sky.front({ intensity: 1, cold: 0, lightning: 1 });
    sim.say(sim.player, sim.strings.get('l8.hits')); sim.events.emit('storm:hits', {});
  }
  if (W.phase === 'storm') {
    if (!W.struck && h >= D.strikeAt) strike(sim, W);
    if (h >= D.coldAt) W.sky.front({ cold: 1, lightning: 0 });
    if (h >= D.end) pass(sim, W);
  }
  if (W.phase === 'snow' && W.slept && roofUp(sim) && snowLeft(W) <= sim.T.shovel.clean) {
    W.phase = 'after'; W.sky.front({ intensity: 0 });
    unlock(sim, 'clear'); sim.say(sim.player, sim.strings.get('l8.clear')); sim.events.emit('storm:clear', {});
  }
}

/** The front moves on: past a closed cabin for good, else it is back tomorrow. */
function pass(sim, W) {
  const held = cabinClosed(sim);
  if (held) { W.phase = 'snow'; W.sky.front({ intensity: sim.T.storm.nightSnow, cold: 1, lightning: 0 }); unlock(sim, 'storm'); }
  else { W.phase = 'before'; W.day = sim.day + 1; W.sky.front({ intensity: 0, cold: 0, lightning: 0 }); }
  sim.say(sim.player, sim.strings.get(held ? 'l8.passed' : 'l8.stalled'));
  sim.events.emit(held ? 'storm:passed' : 'storm:stalled', { day: sim.day });
}

/** The big one: down the street's pole. The street stays dark for good; the breaker can be reset. */
export function strike(sim, W = sim.weather) {
  W.struck = W.outage = true;
  sim.events.emit('lightning', { strength: 1, near: true });
  sim.camera?.shake(0.7);
  if (sim.power?.energized) trip(sim, sim.strings.get('l8.strike'));
}

/** Rushing on an icy stair: a slip knocks Luke back down it and the load out of his hands. */
function slips(sim, dt) {
  const p = sim.player, I = sim.T.ice, ice = iceNow(sim), stair = p.fsm.state === 'ramp' && p.ramp?.kind === 'stair' && !p.ramp.walkable;
  p.iceMult = stair ? 1 - I.stairSlow * ice : 1;
  p.iceBrake = outdoors(sim) ? 1 - I.board * Math.max(ice, sim.weather.sky.wet * I.wetBoard) : 1;
  const rushing = sim.input.held('run') || p.haste > I.haste;
  if (!stair || ice < I.slipAt || !rushing || p.stun > 0 || Math.abs(p.body.vx) < I.slipSpeed) return;
  if (sim.weather.rng.next() >= I.slipRate * ice * dt) return;
  if (p.carry) sim.dropCarried(-rampUpDir(p.ramp) * sim.T.carry.dropToss);
  p.stun = I.stun; p.body.vx = -rampUpDir(p.ramp) * I.slide; p.haste = 0;
  sim.say(p, sim.strings.get('l8.slip')); sim.events.emit('stumble', {});
}

export const weatherSystem = {
  name: 'weather',
  update(sim, dt) {
    const W = sim.weather, T = sim.T;
    if (!W) return;
    phases(sim, W);
    const bolt = W.sky.update(dt, T.weather);
    if (bolt) sim.events.emit('lightning', { strength: bolt.strength, near: false });
    sim.wind.base = W.base.wind + (T.storm.wind - W.base.wind) * W.sky.intensity * (1 - W.sky.cold * T.storm.snowCalm);
    sim.clock.cloud = W.base.cloud + (1 - W.base.cloud) * W.sky.intensity;
    W.hurry = W.phase === 'before' && sim.day >= W.day && hour(sim) >= T.workday.wakeHour && hour(sim) < W.def.at && nothingLeft(sim);
    sim.clock.rate = W.base.rate * (W.hurry ? T.storm.hurry : 1);
    slips(sim, dt);
    updateCabin(sim, W, dt);
    Object.assign(sim.values, { rain: W.sky.rain, snow: W.sky.snow, wetness: W.sky.wet, icy: iceNow(sim) });
  },
};

/** HUD line for the storm: when it hits, how wet the cabin is, how much roof is left to clear. */
export function stormLine(sim) {
  const W = sim.weather, S = (k, o = {}) => Object.entries(o).reduce((s, [a, b]) => s.replace(`{${a}}`, b), sim.strings.get(k));
  if (!W || W.def.calm) return null; // M18: a dry spring
  if (W.phase === 'before') return { text: S(sim.day >= W.day ? 'l8.line.before' : 'l8.line.tomorrow', { t: clockLabel(W.def.at / 24) }), done: false };
  if (W.phase === 'storm') return { text: S('l8.line.storm', { n: soakedPct(W) }), done: false };
  if (W.phase === 'snow') return { text: S(W.slept ? 'l8.line.snow' : 'l8.line.night', { n: Math.round(100 * snowLeft(W)) }), done: false };
  return { text: S('l8.line.after'), done: true };
}

/** Debug view: the last minutes of rain, snow, wetness and ice as a graph; the phase, the next flash and the strike. */
export function debugWeather(sim, overlay) {
  const W = sim.weather;
  if (!W) return;
  const s = W.sky, H = s.history, line = (k, color) => ({ color, values: H.map((q) => q[k]) });
  overlay.section('WEATHER');
  overlay.value('phase', `${W.phase}${W.hurry ? ' (clock hurrying)' : ''}, try ${W.tries}, storm day ${W.day}`);
  overlay.graph('over time', [line('rain', '#5aa8f0'), line('snow', '#ffffff'), line('wet', '#4a6ac8'), line('ice', '#8fe0f0')]);
  overlay.meter('rain', s.rain, { color: '#5aa8f0' }); overlay.meter('snow', s.snow, { color: '#ffffff' });
  overlay.meter('wetness', s.wet, { color: '#4a6ac8' }); overlay.meter('ice', iceNow(sim), { color: '#8fe0f0', note: iceNow(sim) >= sim.T.ice.slipAt ? 'slips' : '' });
  overlay.value('next flash', s.bolt == null ? '-' : `${s.bolt.toFixed(1)} s`);
  overlay.value('strike', W.struck ? 'done, street dark' : W.phase === 'storm' ? `in ${(((W.def.strikeAt - hour(sim)) / 24) * (sim.T.clock.dayLengthSec / sim.clock.rate)).toFixed(0)} s` : `at ${clockLabel(W.def.strikeAt / 24)}`);
}
