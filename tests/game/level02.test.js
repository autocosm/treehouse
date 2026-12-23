import { test, eq, ok, near } from '../harness.js';
import { loadDefs, makeSim as make, DT } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';
import { feet } from '../../src/game/entities/player.js';
import { FLAG } from '../../src/engine/world/index.js';

const L2 = await loadDefs('level-02');
const makeSim = () => make(L2, (T) => { T.raccoon.aggroRange = 0; }); // raccoons stay out of these runs
const tap = (sim, held) => { sim.run(1, held); sim.run(1, {}); };

test('take a beam from the pile', () => {
  const sim = makeSim(); sim.put(996, 608); sim.run(10);
  tap(sim, { interact: true });
  eq(sim.player.carry?.kind, 'beam');
});
test('a beam is too heavy for the ladder', () => {
  const sim = makeSim(); sim.put(996, 608); sim.run(10); tap(sim, { interact: true });
  sim.put(1552, 640); sim.run(10); sim.run(60, { up: true });
  ok(feet(sim.player).y > 630, 'still on the ground'); eq(sim.prompts.current?.verb, 'Too heavy');
});
test('building a socket patches the map, costs nails and sets a checkpoint', () => {
  const sim = makeSim(); sim.put(996, 608); sim.run(10); tap(sim, { interact: true });
  sim.put(1745, 384); sim.run(10);
  const nails = sim.player.inv.nails;
  sim.run(Math.ceil(tunables.build.placeTime / DT) + 5, { interact: true });
  ok(sim.level.map.flagsAt(55, 12) & FLAG.ONEWAY, 'platform piece 1 built');
  eq(sim.player.inv.nails, nails - 2); eq(sim.player.carry, null);
  near(sim.checkpoint.y, 384, 1);
});
test('releasing the key interrupts a build', () => {
  const sim = makeSim(); sim.put(996, 608); sim.run(10); tap(sim, { interact: true });
  sim.put(1745, 384); sim.run(10); sim.run(20, { interact: true }); sim.run(5);
  eq(sim.level.map.flagsAt(55, 12), 0); eq(sim.player.carry?.kind, 'beam');
});
test('cut a beam into two planks at the saw', () => {
  const sim = makeSim(); sim.put(996, 608); sim.run(10); tap(sim, { interact: true });
  sim.put(1180, 640); sim.run(10); sim.run(Math.ceil(tunables.saw.cutTime / DT) + 5, { tool: true }); sim.run(30);
  eq([...sim.world.query('item')].filter((id) => sim.world.get(id, 'item').kind === 'plank').length, 2);
});
test('falling off the map returns the beam to its pile and costs 2 nails', () => {
  const sim = makeSim(); sim.put(996, 608); sim.run(10); tap(sim, { interact: true });
  const pile = sim.world.get([...sim.world.query('pile')][0], 'pile'); const before = pile.count;
  sim.player.body.y = 2000; sim.run(2);
  eq(pile.count, before + 1); eq(sim.player.inv.nails, tunables.supplies.nailsStart - 2); eq(sim.player.carry, null);
});
test('3 beams fill Level 2\'s main goal; it completes once the board lane and the sign are done too', () => {
  const sim = makeSim();
  for (let i = 0; i < 3; i++) {
    if (sim.player.inv.nails < 2) { sim.put(1235, 640); sim.run(10); tap(sim, { interact: true }); }
    sim.put(996, 608); sim.run(10); tap(sim, { interact: true });
    sim.put(1745 + 64 * i, 384); sim.run(10);
    sim.run(Math.ceil(tunables.build.placeTime / DT) + 5, { interact: true });
  }
  sim.run(2); eq(sim.progress.filled, 3); ok(!sim.complete, 'the list is not done');
  eq(sim.applied.filter((id) => id.startsWith('l2-')), ['l2-platform-1', 'l2-platform-2', 'l2-platform-3']);
  for (const id of ['l2-board-lane', 'l2-sign']) for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); if (s.id === id) { s.filled = true; sim.applyAddition(s.addition); } }
  sim.run(2); ok(sim.complete, 'level complete');
});
test('walk a beam from the pile up all three switchback flights', () => {
  const sim = makeSim(); sim.put(996, 608); sim.run(10); tap(sim, { interact: true });
  const f = () => feet(sim.player);
  const st = () => `feet ${f().x.toFixed(0)},${f().y.toFixed(1)} state ${sim.player.fsm.state} stamina ${sim.player.stamina.toFixed(2)}`;
  // yard, hill and dip, then W at flight A's foot; stop once off the top onto landing 1
  ok(sim.until(() => f().y <= 544.01 && sim.player.fsm.state === 'ground', 900, { right: true, up: true }), `landing 1: ${st()}`);
  ok(sim.until(() => f().x >= 1738, 120, { right: true }), `walk to flight B's foot: ${st()}`);
  sim.run(5);
  ok(sim.until(() => f().y <= 448.01 && sim.player.fsm.state === 'ground', 400, { up: true }), `landing 2: ${st()}`);
  sim.run(5); sim.until(() => f().x <= 1364, 60, { left: true }); sim.run(5);
  ok(sim.until(() => f().y <= 384.01 && sim.player.fsm.state === 'ground', 400, { up: true }), `scaffold top: ${st()}`);
  eq(sim.player.carry?.kind, 'beam');
});
test('Ground Work starts on the finished Breaking Ground stairs (inherited, treaded)', () => {
  const sim = makeSim();
  for (const id of ['l1-landing-1', 'l1-landing-2', 'l1-treads-a', 'l1-treads-b', 'l1-treads-c', 'l1-top-deck', 'l1-string-lights']) ok(sim.applied.includes(id), id);
  const flights = sim.level.ramps.filter((r) => r.kind === 'stair');
  eq(flights.length, 3); ok(flights.every((r) => r.surface === 'tread'), 'treads on');
});
test('the saw will not cut a beam the platform still needs (no false "lost beam" failure)', async () => {
  const { spareOf } = await import('../../src/game/systems/objectives.js');
  const sim = makeSim();
  let failed = 0; sim.events.on('objectiveFailed', () => failed++);
  const cut = () => {
    sim.put(996, 608); sim.run(10); tap(sim, { interact: true });
    sim.put(1180, 640); sim.run(10);
    sim.run(Math.ceil(tunables.saw.cutTime / DT) + 5, { tool: true });
  };
  cut(); eq(spareOf(sim, 'beam'), 0, 'one spare beam, now cut');
  cut(); eq(sim.player.carry?.kind, 'beam', 'second cut refused, still holding it');
  eq(failed, 0);
});
test('the next beam socket is a goal even with empty hands', async () => {
  const { goalSockets } = await import('../../src/game/entities/socket.js');
  const sim = makeSim();
  eq(goalSockets(sim.world).map((s) => s.id).join(), 'l2-beam-1');
});
