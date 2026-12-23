// M17: Level 8 (Storm Season). The cabin's build order on an unwidened map, the storm survived and
// lost, leaks (and the dark), the strike, the battery bank (Mike's power upgrade), the tarp, the
// heater, snow on the roof (shoveled, or caving it in), ice on the stairs, the panel as a sail, the
// pests indoors, and the demo's happy path.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { nextLevel } from '../../src/game/progression.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { weatherGrip, underRoof } from '../../src/game/systems/weather.js';
import { snowLeft, cabinClosed, tooDark } from '../../src/game/systems/cabin.js';
import { lampLit } from '../../src/game/systems/power.js';

const L8 = await loadDefs('level-08'), D8 = await readJson('data/demo/level-08.json'), L7 = await readJson('data/levels/level-07.json');
const FLOOR = 832, ROOF = 704, SHELL = ['l8-posts', 'l8-beam', 'l8-rafters', 'l8-roofing', 'l8-walls', 'l8-door'];
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.squirrel.aggroRange = 0; T.squirrel.throwRange = 0; T.squirrel.chewRate = 0; T.coyote.aggroRange = 0; };
const socket = (sim, id) => [...sim.world.query('socket')].map((e) => sim.world.get(e, 'socket')).find((s) => s.id === id);
const build = (sim, ids) => { for (const id of ids) { const s = socket(sim, id); s.filled = true; s.have = s.need; sim.applyAddition(id); } };
const hours = (sim, h) => { sim.clock.t = h / 24; };
const count = (sim, name) => { const c = { n: 0 }; sim.events.on(name, () => c.n++); return c; };
/** A sim just before the rain, with these built and Luke in the cabin. */
function eve(ids, tune = calm) { const sim = makeSim(L8, tune); build(sim, ids); sim.put(1800, FLOOR); sim.player.inv.nails = 10; hours(sim, 16.95); return sim; }
/** Ride it out from the rain to bedtime; `hand` patches the leaks and resets the breaker. */
function ride(sim, hand) {
  for (let i = 0; i < 60 * 200 && sim.weather.phase !== 'snow' && sim.day === 1 && sim.clock.t * 24 < 20.1; i++) {
    const W = sim.weather, l = hand && W.leaks.find((q) => q.open);
    if (sim.power.tripped && hand) { sim.power.tripped = false; sim.power.on = true; }
    if (l && Math.abs(sim.player.body.x + sim.player.body.w / 2 - l.x) > 10) sim.put(l.x, FLOOR);
    sim.run(1, l ? { tool: true } : {});
    sim.player.inv.nails = Math.max(sim.player.inv.nails, 3);
  }
  return sim;
}

test('Level 8 follows Level 7 on the same map (not a tile wider), and the cabin goes up in order', () => {
  eq(nextLevel('level-07'), 'level-08');
  const sim = makeSim(L8, calm);
  eq([sim.level.map.width, sim.level.map.height], [L7.width, L7.height]);
  ok(sim.applied.includes('l7-zip') && sim.applied.includes('l5-storey'), 'Levels 1-7 inherited');
  const kinds = SHELL.map((id) => socket(sim, id).accepts); eq(kinds, ['beam', 'beam', 'plank', 'panel', 'plank', 'door']);
  for (let i = 1; i < SHELL.length; i++) ok(socket(sim, SHELL[i]).requires.length > 0, `${SHELL[i]} waits for the framing`);
  build(sim, SHELL.slice(0, 4)); ok(underRoof(sim, 1800, 800) && !underRoof(sim, 1650, 800)); ok(!cabinClosed(sim));
  build(sim, SHELL.slice(4)); ok(cabinClosed(sim));
  let failed = 0; sim.events.on('objectiveFailed', () => failed++); sim.run(600); eq(failed, 0, 'no false shortfall');
});

test('the storm survived: a closed cabin with its leaks patched holds, and the lantern waits for the shovel', () => {
  const sim = eve(['l8-tarp', 'l8-battery', ...SHELL]), soaked = count(sim, 'objectiveFailed'), leaks = count(sim, 'leak'), trips = count(sim, 'power:trip');
  ride(sim, true);
  eq(sim.weather.phase, 'snow'); eq(soaked.n, 0, 'never soaked through'); ok(leaks.n >= 3, `${leaks.n} leaks`); ok(trips.n >= 1 && sim.weather.outage, 'the strike took the street and the breaker');
  ok(socket(sim, 'l8-lantern').requires.includes('weather:clear'), 'the snow comes first');
});

test('the storm lost: leaks left alone soak the cabin through (back to the checkpoint); an open side does it faster; no cabin and it comes back tomorrow', () => {
  const shut = eve(['l8-tarp', ...SHELL]), a = count(shut, 'objectiveFailed'); ride(shut, false); ok(a.n >= 1, 'soaked');
  const open = eve(['l8-tarp', ...SHELL.slice(0, 5)]), b = count(open, 'objectiveFailed'); ride(open, false); ok(b.n > a.n, `no door: ${b.n} vs ${a.n}`);
  eq(open.weather.phase, 'before', 'the front stalled'); eq(open.weather.day, 2); ok(socket(open, 'l8-lantern').requires.includes('weather:storm'));
});

test('the battery bank covers an overload until it is flat, charges from what is spare, and lights the lamp in an outage', () => {
  const load = (T) => { calm(T); for (const k in T.power.loads) T.power.loads[k] = 0; T.power.surgeLoad = 0; T.power.loads.lamp = T.power.capacity + T.battery.breaker + 0.3; };
  const bare = makeSim(L8, load), t0 = count(bare, 'power:trip'); bare.run(300); ok(t0.n >= 1, 'without it the breaker trips');
  const sim = makeSim(L8, load), trips = count(sim, 'power:trip'); build(sim, ['l8-battery']);
  const B = sim.power.battery, lasts = (B.charge * sim.T.battery.size) / 0.3;
  sim.run(Math.floor(lasts * 60 * 0.6)); eq(trips.n, 0, 'covered'); ok(B.using && B.charge < 0.5, `charge ${B.charge}`);
  sim.run(Math.ceil(lasts * 60)); ok(trips.n >= 1, 'flat: it trips after all');
  const eve8 = eve(['l8-tarp', 'l8-battery', ...SHELL, 'l8-heater']), blown = count(eve8, 'power:trip'); eve8.weather.def.strikeAt = 99; ride(eve8, true); eq(blown.n, 0, 'the bigger breaker carries the heater all evening');
  const easy = makeSim(L8, calm); build(easy, ['l8-battery']); const c0 = easy.power.battery.charge; easy.run(600); ok(easy.power.battery.charge > c0, 'charging');
  hours(easy, 19); easy.power.tripped = true; easy.run(5); ok(!easy.power.live && lampLit(easy) && !tooDark(easy), 'the lamp runs off the bank');
  easy.power.battery.charge = 0; easy.run(5); ok(tooDark(easy), 'flat: dark');
});

test('a tripped breaker and no battery: too dark to patch a leak; an untarped generator trips in the rain', () => {
  const sim = eve(['l8-tarp', ...SHELL]); hours(sim, 19); sim.run(5); sim.power.tripped = true; sim.run(5);
  const l = sim.weather.leaks[1]; l.open = true; sim.put(l.x, FLOOR); sim.run(20); sim.run(90, { tool: true }); ok(l.open, 'dark');
  sim.power.tripped = false; sim.power.on = true; sim.run(5); ok(sim.power.live, 'reset'); sim.run(5); sim.run(90, { tool: true }); ok(!l.open, 'lit: patched');
  const wet = (ids) => { const s = eve(ids), t = count(s, 'power:trip'); s.run(60 * 25); return t.n; };
  eq(wet(['l8-tarp', ...SHELL]), 0); ok(wet(SHELL) >= 1, 'bare, it trips');
});

/** The morning after, a foot of snow on the roof. */
function snowed(ids = SHELL) { const sim = makeSim(L8, calm); build(sim, ids); sim.run(5); const W = sim.weather; W.phase = 'snow'; hours(sim, 8); sim.events.emit('dayStart', { day: 2 }); return sim; }

test('snow on the roof: the shovel clears it and opens the lantern; unshoveled it caves the roof in; the heater melts some', () => {
  const sim = snowed(), W = sim.weather, w0 = snowLeft(W); ok(w0 > 0.5, `${w0}`);
  sim.run(5); const n = sim.structure.get('l8-roofing'); ok(n.carried > 4, `weight ${n.carried}/${n.capacity}`);
  sim.player.carry = { kind: 'shovel' };
  for (const d of W.drifts) for (let i = 0; i < 6 && d.amount > 0; i++) { sim.player.stamina = 1; sim.put((d.x0 + d.x1) / 2, ROOF); sim.run(6); sim.tap({ tool: true }); sim.run(40); }
  eq(snowLeft(W), 0); sim.run(5); eq(W.phase, 'after'); ok(!socket(sim, 'l8-lantern').requires.includes('weather:clear'));
  const lazy = snowed(), fell = count(lazy, 'collapsed'); for (const d of lazy.weather.drifts) d.amount = 1; lazy.T.storm.snowLoad = 9;
  ok(lazy.until(() => fell.n > 0, 60 * 240), 'caved in'); ok(!lazy.applied.includes('l8-roofing') && socket(lazy, 'l8-roofing').filled === false, 'to be built again');
  const warm = snowed([...SHELL, 'l8-heater']); warm.run(2); ok(snowLeft(warm.weather) < w0, 'less over a warm cabin');
});

test('wet and ice: less grip in the open, none lost under the roof; rushing on an icy stair slips, gutters help', () => {
  const sim = eve(SHELL); sim.weather.sky.wet = 1; sim.weather.sky.ice = 1;
  ok(weatherGrip(sim) === 1, 'dry in the cabin'); sim.put(1650, FLOOR); ok(weatherGrip(sim) < 0.6, `${weatherGrip(sim)}`);
  build(sim, ['l8-gutters']); ok(weatherGrip(sim) > 0.6, 'gutters');
  const s = eve(SHELL), slip = count(s, 'stumble'), r = s.level.ramps.find((q) => q.kind === 'stair' && !q.walkable && q.id === 'l5-flight-3') ?? s.level.ramps.find((q) => q.kind === 'stair' && !q.walkable);
  const foot = r.y0 > r.y1 ? { x: r.x0, y: r.y0, to: Math.sign(r.x1 - r.x0) } : { x: r.x1, y: r.y1, to: Math.sign(r.x0 - r.x1) };
  for (let k = 0; k < 12 && !slip.n; k++) { s.put(foot.x + foot.to * 4, foot.y); s.run(4, { up: true }); for (let i = 0; i < 90 && !slip.n; i++) { s.weather.sky.ice = 1; s.player.stamina = 1; s.run(1, { run: true, up: true, [foot.to > 0 ? 'right' : 'left']: true }); } }
  ok(slip.n >= 1, 'slipped');
});

test('a roofing panel in the wind is a sail; held flat (S) it is not', () => {
  const sim = makeSim(L8, calm); sim.put(1650, FLOOR); sim.run(20); sim.wind.base = 0.6;
  sim.run(2); const bare = Math.abs(sim.player.windForce); sim.player.carry = { kind: 'panel' }; sim.run(1); const up = Math.abs(sim.player.windForce);
  sim.run(1, { down: true }); const flat = Math.abs(sim.player.windForce); ok(up > bare * 1.4 && flat < up * 0.5, `${bare} ${up} ${flat}`);
});

test('pests come in out of the storm: no raccoon at the cabin before it, one at the door after; the squirrel nests in the walls', () => {
  const sim = eve(['l8-tarp', ...SHELL], (T) => { T.crow.firstDelay = T.hawk.firstDelay = 1e6; }), c = [...sim.world.query('raccoon')].map((id) => sim.world.get(id, 'raccoon')).find((q) => q.def.arrives === 'storm');
  ok(c, 'a raccoon that waits for weather'); sim.put(700, 1312); hours(sim, 15); sim.run(120); eq(c.fsm.state, 'hidden');
  hours(sim, 17.01); ok(sim.until(() => c.fsm.state !== 'hidden', 60 * 30), 'here it is');
  eq([...sim.world.query('squirrel')].map((id) => sim.world.get(id, 'squirrel').nest), ['l8-walls']);
});

test('Level 8 demo: tarp, battery, cabin, storm, bed, shovel, lantern and both extras, no step skipped', () => {
  const sim = makeSim(L8), bot = createAutopilot(D8, sim), soaked = count(sim, 'objectiveFailed');
  for (let f = 0; f < 60 * 480 && !bot.done && !sim.over; f++) { sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT); }
  ok(sim.complete, `finished (step ${bot.i + 1}: ${bot.goal}, ${Math.round(sim.t)} s)`); eq(bot.skipped, 0); eq(soaked.n, 0);
  eq(D8.steps.filter((s) => s.build).length, 11, 'every socket');
});
