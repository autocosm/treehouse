// M14: Level 5 (Going Up). The taller world (inherited additions lowered by `raise`), the spiral
// stair and its pruned limb, the block and tackle, crows, falling leaves, and the demo's happy path.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { raiseOf, lowerAddition } from '../../src/game/raise.js';
import { nextLevel } from '../../src/game/progression.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';

const L5 = await loadDefs('level-05'), D5 = await readJson('data/demo/level-05.json');
const sock = (sim, id) => { for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); if (s.id === id) return s; } return null; };
const build = (sim, id) => { const s = sock(sim, id); s.filled = true; s.have = s.need; sim.applyAddition(s.addition); };
const crows = (sim) => [...sim.world.query('crow')].map((e) => sim.world.get(e, 'crow'));
const hawks = (sim) => [...sim.world.query('hawk')].map((e) => sim.world.get(e, 'hawk'));
const calm = (T) => { T.raccoon.aggroRange = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.wind.pushScale = 0; };

test('raise: an addition from before level n moves down by its px, ladders and tiles in rows', () => {
  eq(raiseOf({ raise: { 5: 320 } }, 4), 320); eq(raiseOf({ raise: { 5: 320 } }, 5), 0); eq(raiseOf({ raise: { 5: 320, 6: 384 } }, 3), 704);
  const a = lowerAddition({ id: 'x', tiles: [{ x: 1, y: 8, w: 2, h: 1 }], span: { x: 0, y: 384, w: 10, h: 8 },
    spawns: [{ type: 'ladder', x: 5, y: 8, h: 4 }, { type: 'cable', points: [[1, 10], 'bridge', [2, 20]] }, { type: 'bridgeAnchor', ay: 384, stake: { x: 1, y: 640 } }] }, 320);
  eq(a.tiles[0].y, 18); eq(a.span.y, 704); eq(a.spawns[0].y, 18); eq(a.spawns[0].h, 4);
  eq(a.spawns[1].points[0][1], 330); eq(a.spawns[1].points[1], 'bridge'); eq(a.spawns[2].ay, 704); eq(a.spawns[2].stake.y, 960);
});

test('Level 5 follows Level 4: 10 rows taller, everything from Levels 1-4 sits 320 px lower', () => {
  eq(nextLevel('level-04'), 'level-05');
  const sim = makeSim(L5, calm);
  eq(sim.level.map.height, 32); eq(sim.level.def.raise['5'], 320);
  ok(sim.applied.includes('l4-loft') && sim.applied.includes('l3-bridge-planks'), 'Levels 1-4 inherited');
  eq(sim.level.map.typeAt(56, 18), 'oneway', 'the loft at row 18 (was 8)');
  eq(sim.level.map.typeAt(50, 22), 'oneway', 'the main platform at row 22 (was 12)');
  eq(sim.bridgeAnchor.ay, 704); eq(sim.pulley.ground, 960); eq(sim.player.body.y + sim.player.body.h, 928, 'Luke starts on the hill');
  let failed = 0; sim.events.on('objectiveFailed', () => failed++); sim.run(30); eq(failed, 0, 'no false shortfall at the start');
});

test('the dead limb holds flight 3 shut until it is pruned (hold J at its root)', () => {
  const sim = makeSim(L5, calm);
  for (const id of ['l5-flight-1', 'l5-treads-1', 'l5-flight-2', 'l5-treads-2']) build(sim, id);
  sim.player.carry = { kind: 'beam', weight: 1 };
  ok(sock(sim, 'l5-flight-3').requires.includes('prune:l5-dead-limb'), 'held shut');
  sim.player.carry = null;
  sim.put(1548, 576); sim.run(20); const hearts = sim.player.quarters;
  ok(sim.until(() => sim.limbs.find((l) => l.id === 'l5-dead-limb').flex.broken, 60 * 4, { tool: true }), 'pruned');
  sim.run(120); eq(sim.player.quarters, hearts, 'the cut limb falls away from Luke at its root'); ok(sim.player.body.y + sim.player.body.h === 576, 'still on E1');
  eq(sock(sim, 'l5-flight-3').requires.join(), 'l5-treads-2', 'open once the limb is down');
});

test('block and tackle: three beams on the hook, hauled from W1 at half the crate speed', () => {
  const sim = makeSim(L5, calm);
  build(sim, 'l5-flight-1'); build(sim, 'l5-tackle');
  const k = sim.tackle; ok(k && k.top === 640 && k.ground === 960, 'hung off W1 over the yard');
  for (let i = 0; i < 3; i++) { sim.put(k.x, 960); sim.run(5); sim.player.carry = { kind: 'beam', weight: 1 }; sim.tap({ interact: true }); }
  eq(k.stack.length, 3, 'three beams on (capacity 9)');
  sim.put(k.x, 960); sim.run(5); sim.player.carry = { kind: 'beam', weight: 1 }; sim.tap({ interact: true });
  eq(k.stack.length, 3, 'a fourth does not fit'); sim.player.carry = null;
  sim.put(k.x - 10, 640); sim.run(10);
  const y0 = k.y; sim.player.stamina = 1; sim.run(60, { interact: true });
  const tackleRate = y0 - k.y, base = sim.T.pulley.hoistSpeed / (1 + sim.T.load.hoistSlow * 2); // 9 load = three beams: heavy 2
  ok(Math.abs(tackleRate - base * 0.5) < 2, `half speed (${tackleRate.toFixed(1)} vs ${(base * 0.5).toFixed(1)} px/s)`);
  ok(sim.until(() => k.y <= k.top + 0.5, 60 * 30, { interact: true }) || (sim.player.stamina = 1, sim.until(() => k.y <= k.top + 0.5, 60 * 30, { interact: true })), 'hauled up');
  sim.run(2); sim.tap({ interact: true }); eq(sim.player.carry?.kind, 'beam', 'take one off the hook');
});

test('a crow steals 2 nails, drops them in the yard, and walking over the loot gives them back', () => {
  const sim = makeSim(L5, (T) => { calm(T); T.crow.firstDelay = 0.5; });
  sim.clock.t = 0.5; sim.player.inv.nails = 8; sim.put(2520, 704); sim.run(10);
  let drop = null; sim.events.on('crowDrop', (d) => { drop = d; });
  ok(sim.until(() => drop, 60 * 40), 'stole and dropped');
  eq(sim.player.inv.nails, 6); eq(drop.nails, 2);
  ok(drop.x >= 1180 && drop.x <= 3000, `in the yard (${Math.round(drop.x)})`);
  sim.put(drop.x, drop.y); sim.run(3);
  eq(sim.player.inv.nails, 8, 'got them back');
});

test('a swing shoos a crow swooping in; it sulks and Luke keeps his nails', () => {
  const sim = makeSim(L5, (T) => { calm(T); T.crow.firstDelay = 0.5; });
  sim.clock.t = 0.5; sim.player.inv.nails = 8; sim.put(2520, 704); sim.run(10);
  let shooed = 0; sim.events.on('birdShooed', (e) => { if (e.who === 'crow') shooed++; });
  const c = crows(sim)[0];
  ok(sim.until(() => c.state === 'swoop' && Math.abs(c.x - (sim.player.body.x + 12)) < 70 && Math.abs(c.y - (sim.player.body.y + sim.player.body.h - 34)) < 50, 60 * 20), 'swooping in');
  sim.player.facing = Math.sign(c.x - sim.player.body.x - 12) || 1; sim.tap({ tool: true });
  eq(shooed, 1); eq(c.state, 'shooed'); eq(sim.player.inv.nails, 8);
});

test('crows and hawks roost at night', () => {
  const sim = makeSim(L5, (T) => { calm(T); T.crow.firstDelay = T.hawk.firstDelay = 0.5; });
  sim.clock.t = 0.9; sim.player.inv.nails = 8; sim.run(60 * 8);
  ok([...crows(sim), ...hawks(sim)].every((c) => c.state === 'perch'), 'all perched'); eq(sim.player.inv.nails, 8);
});

test('falling leaves slick a swept deck again, faster in wind', () => {
  const sim = makeSim(L5, (T) => { calm(T); T.grip.leafWind = 0; }), deck = sim.litter.find((s) => s.y === 704);
  deck.amount = 0; sim.run(600);
  const still = deck.amount; ok(Math.abs(still - 0.04) < 0.002, `leaves settle at the level's rate (${still.toFixed(3)} in 10 s)`);
  const sim2 = makeSim(L5, calm), d2 = sim2.litter.find((s) => s.y === 704);
  d2.amount = 0; sim2.run(600);
  ok(d2.amount > still * 1.2, `more in the breeze (${d2.amount.toFixed(3)})`);
});

test('Level 5 demo: spiral stair, tackle, prune, braces, second storey, no step skipped', () => {
  const sim = makeSim(L5), bot = createAutopilot(D5, sim);
  let tackle = false, stair = false, pruned = false, rode = false;
  sim.events.on('limbDown', ({ why }) => { if (why === 'cut') pruned = true; });
  for (let f = 0; f < 900 * 60 && !bot.done && !sim.over; f++) {
    sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT);
    if (sim.tackle?.hoisting) tackle = true;
    if (sim.player.fsm.state === 'ride') rode = true;
    if (sim.player.ramp?.id?.startsWith?.('l5-flight')) stair = true;
  }
  ok(sim.complete, `complete (${sim.progress.filled}/${sim.progress.required})`);
  ok(tackle && stair && pruned, `hauled on the tackle ${tackle}, took the spiral ${stair}, pruned ${pruned}`);
  eq(bot.skipped, 0); ok(!sim.over, 'no game over');
  ok(rode, 'rode the board on the yard'); ok(sim.t < 240, `done in ${Math.round(sim.t)} s (Mike, 2026-12-22: it ran 339 s)`);
});
