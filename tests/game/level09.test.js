// M18: Level 9 (Full House). The same map with the gaps filled in: the old frame before and after its
// reinforcements, winter's worn boards, the elevator (up, down, called, too heavy, out of power), the
// guard rails, the fire pole, calm weather, the breaker, and all nine levels in a row from a new save.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { LEVEL_ORDER, nextLevel } from '../../src/game/progression.js';
import { freshSave, migrate, recordHeart, recordLevel } from '../../src/game/save.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { weakSpots } from '../../src/game/systems/structure.js';
import { boardsLeft } from '../../src/game/systems/frame.js';

const L9 = await loadDefs('level-09'), L8 = await readJson('data/levels/level-08.json');
const defs = {}, demos = {};
for (const id of LEVEL_ORDER) { defs[id] = await loadDefs(id); demos[id] = await readJson(`data/demo/${id}.json`); }
const GROUND = 1344, MID = 896, NEST = 512, STOREY = 832, SHAFT = 1344;
const LIFT = ['l9-rails', 'l9-car', 'l9-motor'], ROOM = ['l9-walls', 'l9-window', 'l9-bunks'];
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.squirrel.aggroRange = 0; T.squirrel.throwRange = 0; T.squirrel.chewRate = 0; T.coyote.aggroRange = 0; T.wind.pushScale = 0; };
const socket = (sim, id) => [...sim.world.query('socket')].map((e) => sim.world.get(e, 'socket')).find((s) => s.id === id);
const build = (sim, ids) => { for (const id of ids) { const s = socket(sim, id); s.filled = true; s.have = s.need; sim.applyAddition(id); } };
const count = (sim, name) => { const c = { n: 0, ids: [] }; sim.events.on(name, (e) => { c.n++; c.ids.push(e?.id); }); return c; };
const feet = (sim) => sim.player.body.y + sim.player.body.h;
/** A sim with these built and Luke standing at (x, y). */
function at(ids, x, y, tune = calm) { const sim = makeSim(L9, tune); build(sim, ids); sim.put(x, y); sim.run(20); return sim; }

test('Level 9 follows Level 8 on the same map (not a tile wider or taller), and it is not the last word', () => {
  eq(nextLevel('level-08'), 'level-09');
  const sim = makeSim(L9, calm);
  eq([sim.level.map.width, sim.level.map.height], [L8.width, L8.height]);
  ok(sim.applied.includes('l8-roofing') && sim.applied.includes('l7-zip'), 'Levels 1-8 inherited');
  for (const [id, first] of [['l9-car', 'l9-rails'], ['l9-motor', 'l9-car'], ['l9-window', 'l9-walls'], ['l9-bunks', 'l9-walls'], ['l9-flowers', 'l9-window']]) ok(socket(sim, id).requires.includes(first), `${id} after ${first}`);
  let failed = 0; sim.events.on('objectiveFailed', () => failed++); sim.run(600); eq(failed, 0, 'no false shortfall');
});

test('rooms before the reinforcements: the old frame wears until they come down, and the old deck stays', () => {
  const sim = at(ROOM, 700, 1312), fell = count(sim, 'collapsed'), n = sim.structure.get('l4-loft');
  ok(n.carried > n.capacity * sim.T.structure.wearAboveLoad, `${n.carried}/${n.capacity}`);
  ok(sim.until(() => fell.n > 0, 60 * 600), 'came down');
  ok(!sim.applied.includes('l9-walls') && socket(sim, 'l9-walls').filled === false, 'the walls can go up again');
  ok(sim.applied.includes('l4-loft') && sim.applied.includes('l2-platform-1') && sim.applied.includes('l8-roofing'), 'nothing old fell');
});

test('reinforced first, the same rooms never strain it', () => {
  const sim = at(['l9-posts', 'l9-knees', ...ROOM], 700, 1312), fell = count(sim, 'collapsed'), before = {};
  for (const id of ['l4-loft', 'l2-platform-1', 'l5-storey']) { const n = sim.structure.get(id); before[id] = n.integrity; ok(n.carried <= n.capacity * sim.T.structure.wearAboveLoad, `${id} ${n.carried}/${n.capacity}`); }
  sim.run(60 * 120); eq(fell.n, 0); for (const id in before) ok(sim.structure.get(id).integrity >= before[id] - 1e-6, `${id} did not wear`);
});

test('worn boards hold the level open until J (held) and a nail fix each one', () => {
  const sim = at([], 700, 1312); eq(boardsLeft(sim), 3);
  build(sim, L9.def.objects.filter((o) => o.type === 'socket').map((o) => o.id)); sim.run(30);
  ok(!sim.complete, 'every piece is up and it is not over');
  const spot = weakSpots(sim).find((w) => w.id === 'l5-storey'); sim.put(spot.x, spot.y); sim.run(20); sim.player.inv.nails = 10; sim.until(() => boardsLeft(sim) < 3, 60 * 10, { tool: true });
  eq(boardsLeft(sim), 2, 'one fixed by hand');
  for (const id of Object.keys(L9.def.frame.worn)) sim.structure.get(id).integrity = 1;
  sim.run(30); eq(boardsLeft(sim), 0); ok(sim.complete, 'now it is');
});

test('the elevator carries Luke and his beam to the nest by way of the stop, and back down', () => {
  const sim = at(LIFT, SHAFT, GROUND); sim.player.carry = { kind: 'beam', weight: 1 };
  sim.tap({ interact: true }); eq(sim.player.fsm.state, 'lift'); ok(sim.until(() => sim.elevator.to == null, 600)); sim.run(20);
  ok(Math.abs(feet(sim) - MID) < 2 && sim.player.carry?.kind === 'beam', `at ${feet(sim)}`);
  sim.tap({ interact: true }); ok(sim.until(() => sim.elevator.to == null, 600)); sim.run(20); ok(Math.abs(feet(sim) - NEST) < 2, `at ${feet(sim)}`);
  sim.tap({ interact: true }); ok(sim.until(() => sim.elevator.to == null, 600)); sim.run(20); ok(Math.abs(feet(sim) - MID) < 2);
  sim.run(2, { down: true }); sim.run(1, { down: true, interact: true }); ok(sim.until(() => sim.elevator.to == null && sim.elevator.at === 0, 600)); sim.run(20);
  ok(Math.abs(feet(sim) - GROUND) < 2, 'on the ground'); eq(sim.player.quarters, sim.player.maxQuarters, 'and unhurt');
});

test('called from another stop it comes; over its load units it will not start', () => {
  const sim = at(LIFT, SHAFT + 6, NEST); eq(sim.elevator.at, 0);
  sim.tap({ interact: true }); ok(sim.player.fsm.state !== 'lift', 'he waits'); ok(sim.until(() => sim.elevator.at === 2, 900), 'here it is');
  const heavy = at(LIFT, SHAFT, GROUND, (T) => { calm(T); T.elevator.capacity = 0; }); heavy.player.carry = { kind: 'beam', weight: 1 };
  heavy.tap({ interact: true }); heavy.run(30); eq(heavy.elevator.to, null); eq(heavy.elevator.y, GROUND);
});

test('the power goes mid-ride: the brake holds, it creeps to the stop below, and Luke is unhurt', () => {
  const sim = at(LIFT, SHAFT, MID); sim.elevator.at = 1; sim.elevator.y = sim.elevator.py = MID;
  const brake = count(sim, 'elevatorBrake'); sim.tap({ interact: true }); sim.run(60); ok(sim.elevator.y < MID - 40, 'under way');
  sim.power.tripped = true; ok(sim.until(() => sim.elevator.to == null, 60 * 20)); sim.run(20);
  eq(brake.n, 1); eq(sim.elevator.y, MID); ok(Math.abs(feet(sim) - MID) < 2); eq(sim.player.quarters, sim.player.maxQuarters);
});

test('a guard rail stops a run off the edge; a jump still clears it', () => {
  const edge = 1920, run = (ids, held) => { const s = at(['l8-gutters', ...ids].filter((id) => socket(makeSim(L9, calm), id)), 1860, 704); s.run(90, held); return s.player.body.x + s.player.body.w; };
  ok(run(['l9-guard-roof'], { right: true, run: true }) <= edge + 0.01, 'held'); ok(run([], { right: true, run: true }) > edge, 'without it he is over');
  const s = at(['l9-guard-roof'], 1880, 704); s.run(40, { right: true, jump: true }); ok(s.player.body.x > edge - 4, `over it at ${s.player.body.x}`);
});

test('the fire pole: S at the top, the ground in a moment, no fall damage from sixteen tiles up', () => {
  const sim = at(['l9-pole'], 1978, STOREY), done = count(sim, 'poleEnd'); eq(feet(sim), STOREY);
  sim.tap({ down: true }); eq(sim.player.fsm.state, 'pole'); ok(sim.until(() => done.n > 0, 60 * 4), 'down'); sim.run(30);
  ok(Math.abs(feet(sim) - GROUND) < 2, `at ${feet(sim)}`); eq(sim.player.quarters, sim.player.maxQuarters);
});

test('spring: no storm, no snow, no leaks, and the breaker carries the elevator with everything else on', () => {
  const sim = at(LIFT, SHAFT, GROUND), trips = count(sim, 'power:trip'), leaks = count(sim, 'leak');
  for (let i = 0; i < 24; i++) { if (sim.elevator.to == null) sim.tap({ interact: true }); sim.run(60 * 5); }
  eq(trips.n, 0); eq(leaks.n, 0); eq(sim.weather.phase, 'after'); ok(sim.elevator.runs > 10, `${sim.elevator.runs} runs`);
});

test('all nine levels in a row from a new save: each demo does every objective, each level starts on what the last one left', () => {
  let save = freshSave();
  for (const id of LEVEL_ORDER) {
    const sim = makeSim(defs[id], null, save, { hearts: save.hearts }), bot = createAutopilot(demos[id], sim);
    sim.events.on('heartContainer', (e) => recordHeart(save, e.id));
    for (let f = 0; f < 60 * 480 && !bot.done && !sim.over; f++) { sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT); }
    ok(sim.complete, `${id} finished (step ${bot.i + 1}: ${bot.goal})`); eq(bot.skipped, 0, id);
    for (const s of defs[id].def.objects.filter((o) => o.type === 'socket')) ok(socket(sim, s.id).filled, `${id}: ${s.id}`);
    recordLevel(save, id, sim.applied, nextLevel(id)); save = migrate(JSON.parse(JSON.stringify(save)));
  }
});
