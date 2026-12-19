import { test, eq, ok, near } from '../harness.js';
import { createEvents, createRng } from '../../src/engine/core/index.js';
import { createInput } from '../../src/engine/input/index.js';
import { buildLevel } from '../../src/game/levels.js';
import { createSim } from '../../src/game/scenes/play.js';
import { additionsFor } from '../../src/game/progression.js';
import { createStrings } from '../../src/game/ui/strings.js';
import { tunables } from '../../src/game/tunables.js';
import { feet } from '../../src/game/entities/player.js';
import { FLAG } from '../../src/engine/world/index.js';

const DT = 1 / 60;
const isNode = typeof process !== 'undefined' && process.versions?.node;
const readJson = async (rel) => {
  const url = new URL(`../../${rel}`, import.meta.url);
  return isNode ? JSON.parse((await import('node:fs')).readFileSync(url, 'utf8')) : (await fetch(url)).json();
};
const def = await readJson('data/levels/level-01.json');
const additions = {};
for (const id of additionsFor(def)) additions[id] = await readJson(`data/additions/${id}.json`);
const table = await readJson('data/strings/en.json');

function makeSim() {
  const rng = createRng(1);
  const sim = createSim({ level: buildLevel(def), T: structuredClone(tunables), input: createInput(), rng, events: createEvents(), strings: createStrings(table, rng), additions });
  sim.run = (frames, held = {}) => { for (let i = 0; i < frames; i++) { sim.input.setScript(held); sim.input.sample(DT); sim.step(DT); } };
  sim.until = (pred, max, held) => { for (let i = 0; i < max && !pred(); i++) sim.run(1, held); return pred(); };
  sim.put = (x, y) => { const b = sim.player.body; b.x = x - b.w / 2; b.y = y - b.h; b.vx = b.vy = 0; sim.player.fsm.go('fall'); };
  return sim;
}
const tap = (sim, held) => { sim.run(1, held); sim.run(1, {}); };

test('take a beam from the pile', () => {
  const sim = makeSim(); sim.put(380, 640); sim.run(10);
  tap(sim, { interact: true });
  eq(sim.player.carry?.kind, 'beam');
});
test('a beam is too heavy for the ladder', () => {
  const sim = makeSim(); sim.put(380, 640); sim.run(10); tap(sim, { interact: true });
  sim.put(1552, 640); sim.run(10); sim.run(60, { up: true });
  ok(feet(sim.player).y > 630, 'still on the ground'); eq(sim.prompts.current?.verb, 'Too heavy');
});
test('building a socket patches the map, costs nails and sets a checkpoint', () => {
  const sim = makeSim(); sim.put(380, 640); sim.run(10); tap(sim, { interact: true });
  sim.put(1745, 384); sim.run(10);
  const nails = sim.player.inv.nails;
  sim.run(Math.ceil(tunables.build.placeTime / DT) + 5, { interact: true });
  ok(sim.level.map.flagsAt(55, 12) & FLAG.ONEWAY, 'platform piece 1 built');
  eq(sim.player.inv.nails, nails - 2); eq(sim.player.carry, null);
  near(sim.checkpoint.y, 384, 1);
});
test('releasing the key interrupts a build', () => {
  const sim = makeSim(); sim.put(380, 640); sim.run(10); tap(sim, { interact: true });
  sim.put(1745, 384); sim.run(10); sim.run(20, { interact: true }); sim.run(5);
  eq(sim.level.map.flagsAt(55, 12), 0); eq(sim.player.carry?.kind, 'beam');
});
test('cut a beam into two planks at the saw', () => {
  const sim = makeSim(); sim.put(380, 640); sim.run(10); tap(sim, { interact: true });
  sim.put(1160, 640); sim.run(10); sim.run(Math.ceil(tunables.saw.cutTime / DT) + 5, { tool: true }); sim.run(30);
  eq([...sim.world.query('item')].filter((id) => sim.world.get(id, 'item').kind === 'plank').length, 2);
});
test('falling off the map returns the beam to its pile and costs 2 nails', () => {
  const sim = makeSim(); sim.put(380, 640); sim.run(10); tap(sim, { interact: true });
  const pile = sim.world.get([...sim.world.query('pile')][0], 'pile'); const before = pile.count;
  sim.player.body.y = 2000; sim.run(2);
  eq(pile.count, before + 1); eq(sim.player.inv.nails, tunables.supplies.nailsStart - 2); eq(sim.player.carry, null);
});
test('Level 1 completes when all 3 beam sockets are filled', () => {
  const sim = makeSim();
  for (let i = 0; i < 3; i++) {
    if (sim.player.inv.nails < 2) { sim.put(1235, 640); sim.run(10); tap(sim, { interact: true }); }
    sim.put(380, 640); sim.run(10); tap(sim, { interact: true });
    sim.put(1745 + 64 * i, 384); sim.run(10);
    sim.run(Math.ceil(tunables.build.placeTime / DT) + 5, { interact: true });
  }
  ok(sim.complete, 'level complete'); eq(sim.applied, ['l1-platform-1', 'l1-platform-2', 'l1-platform-3']);
});
test('walk a beam from the pile up all three switchback flights', () => {
  const sim = makeSim(); sim.put(380, 640); sim.run(10); tap(sim, { interact: true });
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
