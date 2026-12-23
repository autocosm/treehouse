// M20: Level 11 (Pizza and a Movie). The oven on the sycamore deck and its sparks, the television (knocks, the
// ramp taken slow and fast, cracked and replaced the next morning, the hoist), the antenna, the guest in the front
// row, the movie kept, lost and shown again the next night, each thing that goes wrong, and all eleven levels in a row.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { LEVEL_ORDER, nextLevel } from '../../src/game/progression.js';
import { freshSave, migrate, recordHeart, recordLevel } from '../../src/game/save.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { spawnItem } from '../../src/game/entities/material.js';
import { knockTv, tvPicture, JUNK } from '../../src/game/entities/television.js';
import { signal } from '../../src/game/entities/antenna.js';
import { ovenLit, pizzaState } from '../../src/game/entities/oven.js';
import { audienceHere, movieLine, troubles } from '../../src/game/systems/movie.js';
import { breakerLimit } from '../../src/game/systems/power.js';
import { isGuest } from '../../src/game/entities/neighbor-yard.js';

const L11 = await loadDefs('level-11'), L10 = await readJson('data/levels/level-10.json');
const defs = {}, demos = {};
for (const id of LEVEL_ORDER) { defs[id] = await loadDefs(id); demos[id] = await readJson(`data/demo/${id}.json`); }
const GROUND = 1344, SYC = 832, TOP = 1088, NEST = 512;
const RAMP = ['l11-ramp'], OVEN = ['l11-brace', 'l11-hearth', 'l11-dome', 'l11-chimney'], SCREEN = ['l11-frame', 'l11-bracket', 'l11-tv', 'l11-cable'], REST = ['l11-antenna', 'l11-bench', 'l11-chair'];
const ALL = [...RAMP, ...OVEN, ...SCREEN, ...REST, 'l11-invite'];
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.squirrel.aggroRange = 0; T.squirrel.throwRange = 0; T.squirrel.chewRate = 0; T.coyote.aggroRange = 0; T.wind.pushScale = 0; T.acorn.margin = -1e6; };
const socket = (sim, id) => [...sim.world.query('socket')].map((e) => sim.world.get(e, 'socket')).find((s) => s.id === id);
const build = (sim, ids) => { for (const id of ids) { const s = socket(sim, id); s.filled = true; s.have = s.need; sim.applyAddition(id); } };
const count = (sim, name) => { const c = { n: 0 }; sim.events.on(name, () => c.n++); return c; };
const items = (sim, kind) => [...sim.world.query('item')].filter((e) => sim.world.get(e, 'item').kind === kind);
/** A sim with these built, Luke standing at (x, y), at `hour`; `problems` null keeps the level's own. */
function at(ids, x, y, hour = 10, { problems = null, tune = calm } = {}) {
  const sim = makeSim(L11, tune); if (problems) sim.movie.def.problems = problems;
  build(sim, ids); sim.clock.t = hour / 24; sim.put(x, y); sim.run(20); return sim;
}
/** The movie, just started, with only these problems. */
function showing(problems, x = 2540, y = TOP) { const sim = at(ALL, x, y, 20.49, { problems }); ok(sim.until(() => sim.movie.phase === 'on', 120), 'it starts'); return sim; }

test('Level 11 follows Level 10 on the same map (not a tile wider or taller), and nothing in it is ever short', () => {
  eq(nextLevel('level-10'), 'level-11');
  const sim = makeSim(L11, calm); eq([sim.level.map.width, sim.level.map.height], [L10.width, L10.height]); ok(sim.applied.includes('l10-soundcheck'), 'Levels 1-10 inherited');
  for (let i = 1; i < OVEN.length; i++) ok(socket(sim, OVEN[i]).requires.includes(OVEN[i - 1]), `${OVEN[i]} after ${OVEN[i - 1]}`);
  const failed = count(sim, 'objectiveFailed'); sim.run(600); eq(failed.n, 0, 'no false shortfall');
});

test('everything built holds: no piece is near its limit, and the television leaves the breaker little to spare', () => {
  const sim = showing([]); sim.run(60);
  for (const n of sim.structure.nodes()) if (/syc|l11|second/.test(n.id)) ok(n.carried / n.capacity < 0.7, `${n.id} ${n.carried}/${n.capacity}`);
  const spare = breakerLimit(sim) - sim.power.load; ok(spare > 0 && spare < sim.T.power.loads.elevator, `spare ${spare}`);
});

test('the oven is lit once the chimney draws: a pizza in, wait, out, or it burns', () => {
  const sim = at(OVEN.slice(0, 3), 3320, SYC); eq(ovenLit(sim), false); build(sim, ['l11-chimney']); ok(ovenLit(sim));
  sim.tap({ interact: true }); eq(pizzaState(sim), 'baking'); sim.tap({ interact: true }); eq(sim.player.carry, null, 'not yet');
  sim.run(60 * sim.T.oven.bake); eq(pizzaState(sim), 'ready'); sim.tap({ interact: true }); eq(sim.player.carry?.kind, 'pizza');
  sim.player.carry = null; sim.tap({ interact: true }); sim.run(60 * (sim.T.oven.bake + sim.T.oven.burn) + 5); eq(pizzaState(sim), 'burnt'); eq(sim.oven.burnt, 1);
  sim.tap({ interact: true }); eq(sim.player.carry, null, 'only soot'); eq(pizzaState(sim), null);
});

test('a gust throws sparks onto the deck only while it bakes: they wear it until he stamps them out', () => {
  const sim = at(OVEN, 700, 1312), deck = () => sim.structure.get('l7-syc-floor').integrity, gust = () => sim.wind.scripted.push({ at: sim.wind.t, strength: 0.9, duration: 4 });
  gust(); sim.run(60 * 4); eq(sim.oven.sparks.length, 0, 'nothing in it');
  sim.oven.t = 0; gust(); ok(sim.until(() => sim.oven.sparks.some((s) => s.t > sim.T.oven.fly), 60 * 6), 'sparks land'); const was = deck(); sim.run(60 * 4); ok(deck() < was, 'it wears');
  const s = sim.oven.sparks.at(-1); s.t = sim.T.oven.fly; sim.put(s.x, SYC); sim.run(20); ok(!sim.oven.sparks.includes(s)); ok(sim.oven.stamped > 0);
});

/** Ride home over the return ramp at `speed` with the cart behind the board, the TV in it. */
function rideHome(speed) {
  const sim = at(RAMP, 3460, GROUND, 9), c = sim.carts[0]; c.x = 3540; c.y = GROUND; c.stack = [{ kind: 'tv' }]; sim.run(10);
  const go = () => { c.vx = -speed; }; for (let i = 0; i < 240 && c.x > 3150; i++) { go(); sim.run(1); } sim.run(30); return sim;
}
test('home with the TV: the return ramp taken slow is safe, taken fast is a knock; the box shows the dent', () => {
  const slow = rideHome(150); eq(slow.telly.knocks, 0, 'slow'); eq(tvPicture(slow), 'tvBox');
  const fast = rideHome(420); eq(fast.telly.knocks, 1, 'fast'); eq(tvPicture(fast), 'tvBoxDented');
});

test('dropping it is a knock from a deck, not from his arms', () => {
  const sim = at([], 2300, GROUND); sim.player.carry = { kind: 'tv', weight: sim.T.materials.tv }; sim.run(5); sim.dropCarried(0); sim.run(60); eq(sim.telly.knocks, 0);
  for (const e of items(sim, 'tv')) sim.world.despawn(e); spawnItem(sim.world, 'tv', 2300, GROUND - 300); sim.run(90); eq(sim.telly.knocks, 1);
});

test('three knocks crack the screen: that one is junk, no objective fails, and a new one is on the truck in the morning', () => {
  const sim = at([], 700, 1312), failed = count(sim, 'objectiveFailed'), cracked = count(sim, 'tvCrack'), tr = sim.truck; tr.stack = tr.stack.filter((q) => q.kind !== 'tv');
  spawnItem(sim.world, 'tv', 2300, GROUND);
  for (let i = 0; i < 3; i++) { knockTv(sim, 2300, GROUND); sim.run(60); }
  eq(cracked.n, 1); eq(items(sim, 'tv').length, 0); eq(items(sim, JUNK).length, 1); eq(sim.telly.knocks, 0); sim.run(120); eq(failed.n, 0);
  sim.clock.t = 22.98 / 24; ok(sim.until(() => sim.day === 2 && !sim.sleep, 60 * 30), 'the next day'); ok(sim.until(() => tr.here && tr.stack.some((it) => it.kind === 'tv'), 60 * 120), 'on the truck');
});

test('too heavy for a ladder: the TV goes up in the chain hoist', () => {
  const sim = at(['l11-frame', 'l11-bracket'], 2540 - 14, GROUND); ok(sim.T.materials.tv > sim.T.carry.ladderMaxWeight);
  sim.player.carry = { kind: 'tv', weight: sim.T.materials.tv }; sim.tap({ interact: true }); eq(sim.pulley.stack.map((q) => q.kind), ['tv']);
});

test('the neighbor comes over at eight with a seat and an invitation, and then nothing they hear makes them cross', () => {
  const sim = at(ALL.filter((id) => id !== 'l11-tv' && id !== 'l11-cable'), 700, 1312, 19.9), n = sim.neighbor.yard; n.invited = true;
  ok(sim.until(() => n.fsm.state === 'watch', 60 * 60), n.fsm.state); eq([n.x, n.y], [n.seat.x, n.seat.y]); ok(isGuest(n)); sim.noise(3, { loud: true }); eq(sim.values.anger, 0);
  const home = at(['l11-chair'], 700, 1312, 20.2); home.run(60 * 20); ok(!isGuest(home.neighbor.yard), 'not without an invitation');
});

test('nothing left to do: the clock hurries to 8:30, and stops hurrying for the movie; not ready, no movie tonight', () => {
  const sim = at(ALL, 2540, TOP, 19, { problems: [] }); sim.run(2); ok(sim.movie.hurry); ok(!audienceHere(sim)); ok(sim.until(() => audienceHere(sim), 60 * 20)); ok(sim.until(() => sim.movie.phase === 'on', 60 * 20)); sim.run(2);
  eq(sim.movie.hurry, false); eq(sim.clock.rate, L11.def.clock.rate); ok(/10:00 PM/.test(movieLine(sim).text));
  const late = at(ALL.filter((id) => id !== 'l11-bench'), 2540, TOP, 20.45); late.run(60 * 20); eq(late.movie.phase, 'day'); ok(/tomorrow/.test(movieLine(late).text));
});

test('the movie kept: a picture until 10 PM finishes the level', () => {
  const sim = showing([]); ok(sim.until(() => sim.complete, 60 * 90)); eq(sim.movie.phase, 'done'); ok(sim.clock.t * 24 >= 22); ok(socket(sim, 'l11-show').filled); eq(sim.day, 1);
});

test('the movie lost: too long without a picture and they go home; it is on again the next night, and can be won then', () => {
  const sim = showing([{ at: 1, kind: 'antenna' }]), lost = count(sim, 'movieLost'), hearts = sim.player.quarters;
  ok(sim.until(() => lost.n, 60 * 60)); ok(sim.movie.t > sim.T.movie.patience); eq(sim.complete, false); eq(sim.telly.hung.on, false); ok(!audienceHere(sim)); ok(/Again tomorrow/.test(movieLine(sim).text)); eq(sim.player.quarters, hearts, 'gentle');
  sim.clock.t = 22.98 / 24; ok(sim.until(() => sim.day === 2 && !sim.sleep, 60 * 30)); eq(sim.movie.phase, 'day'); sim.antenna.off = false; sim.movie.def.problems = []; sim.clock.t = 20.45 / 24;
  ok(sim.until(() => sim.movie.phase === 'on', 60 * 20), 'the next night'); ok(sim.until(() => sim.complete, 60 * 90)); eq(sim.movie.nights, 2);
});

test('the antenna: a gust turns it, the picture is snow, and holding L beside it turns it back', () => {
  const sim = showing([{ at: 1, kind: 'antenna' }], 1470, NEST); ok(sim.until(() => !signal(sim), 120)); sim.run(5); eq(sim.movie.picture, false); eq(troubles(sim)[0].kind, 'antenna');
  sim.run(60 * 2, { interact: true }); ok(signal(sim)); sim.run(5); ok(sim.movie.picture); eq(troubles(sim), []);
});

test('the generator runs low, the breaker trips, the cable is chewed: each is on the list until it is dealt with', () => {
  const sim = showing([{ at: 1, kind: 'fuel' }]); sim.run(90); eq(troubles(sim).map((q) => q.kind), ['fuel']); sim.power.gen.fuel = 1; sim.run(3); eq(troubles(sim), []);
  for (const kind of ['breaker', 'cable']) { const s = showing([{ at: 1, kind }]); s.run(90); eq(troubles(s).map((q) => q.kind), [kind]); eq(s.power.live, false, kind); if (kind === 'cable') s.power.runs['l11-cable'].fray = 0; s.put(s.power.breaker.x, s.power.breaker.y); s.run(20); s.tap({ interact: true }); s.run(60, { interact: true }); s.run(3); eq(troubles(s), [], kind); ok(s.power.live, kind); }
});

test('a pizza is ready: served at the bench it wins them back; left in, it burns and costs a slice of their patience', () => {
  const sim = showing([{ at: 1, kind: 'pizza' }], 3320, SYC); sim.run(90); eq(troubles(sim)[0].kind, 'pizza'); sim.movie.patience = 0.5; sim.tap({ interact: true }); eq(sim.player.carry?.kind, 'pizza');
  sim.put(2608, TOP); sim.run(20); sim.tap({ interact: true }); eq(sim.movie.served, 1); eq(sim.movie.patience, 1); eq(sim.player.carry, null); eq(troubles(sim), []);
  const s = showing([{ at: 1, kind: 'pizza' }], 2540, TOP); s.run(60 * (s.T.oven.burn + 3)); eq(s.oven.burnt, 1); ok(s.movie.patience < 1); eq(troubles(s), []);
});

test('the raccoon comes for the pizza: left alone it eats a slice of their patience, shooed it goes hungry', () => {
  const sim = showing([{ at: 1, kind: 'raccoon' }], 1470, NEST), ate = count(sim, 'pizzaStolen'); ok(sim.until(() => ate.n, 60 * 40), 'it eats'); ok(sim.movie.patience < 1);
  const s = showing([{ at: 1, kind: 'raccoon' }], 1470, NEST), none = count(s, 'pizzaStolen'); const thief = [...s.world.query('raccoon')].map((e) => s.world.get(e, 'raccoon')).find((c) => c.def.arrives === 'movie');
  eq(thief.fsm.state, 'hidden', 'not before'); ok(s.until(() => thief.fsm.state === 'gnaw', 60 * 20), 'at the bench'); const q = troubles(s)[0]; eq(q.kind, 'raccoon');
  s.put(q.x + 40, TOP); s.player.facing = -1; s.run(8); s.tap({ tool: true }); s.run(60 * 3); eq(none.n, 0); eq(troubles(s), []);
});

test('all eleven levels in a row from a new save: each demo does every objective, each level starts on what the last one left', () => {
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
