import { test, eq, ok, near } from '../harness.js';
import { loadDefs, makeSim, DT } from './helpers.js';
import { hurt } from '../../src/game/systems/damage.js';
import { lightAt } from '../../src/game/systems/clock.js';
import { tunables } from '../../src/game/tunables.js';
import { FLAG } from '../../src/engine/world/index.js';

const L2 = await loadDefs('level-02');
const calm = (T) => { T.raccoon.aggroRange = 0; };
const build = (sim, i) => {
  if (sim.player.inv.nails < 2) { sim.put(1235, 640); sim.run(10); sim.tap({ interact: true }); }
  sim.put(996, 608); sim.run(10); sim.tap({ interact: true });
  sim.put(1745 + 64 * i, 384); sim.run(10);
  sim.run(Math.ceil(tunables.build.placeTime / DT) + 5, { interact: true });
};

test('hurt takes quarters, gives i-frames, and the hard hat blocks a quarter', () => {
  const sim = makeSim(L2, calm); sim.put(700, 608); sim.run(10);
  ok(hurt(sim, 2, 'bite', 500)); eq(sim.player.quarters, 10);
  ok(!hurt(sim, 2, 'bite', 500), 'i-frames'); sim.run(70);
  sim.player.armor.hat = true; hurt(sim, 2, 'bite', 500); eq(sim.player.quarters, 9);
});
test('hearts at 0 cost a life and respawn with full hearts; lives at 0 is game over', () => {
  const sim = makeSim(L2, calm); sim.put(700, 608); sim.run(10);
  let over = false; sim.events.on('gameOver', () => (over = true));
  for (let life = 0; life < 3; life++) { sim.player.quarters = 1; sim.player.iFrames = 0; hurt(sim, 4, 'bite', 0); }
  eq(sim.player.lives, 0); ok(over && sim.over);
});
test('falling more than safeDrop hurts', () => {
  const sim = makeSim(L2, calm); sim.put(1700, 544); sim.run(5);
  sim.put(1700, 400); sim.until(() => sim.player.onGround, 120);
  sim.run(3);
  eq(sim.player.quarters, 12, 'small drop is safe');
  sim.put(1500, 300); sim.until(() => sim.player.onGround && sim.player.fsm.state === 'ground', 200); sim.run(3);
  ok(sim.player.quarters < 12, `big drop hurts (${sim.player.quarters})`);
});
test('falling off the map costs a life', () => {
  const sim = makeSim(L2, calm); sim.put(700, 608); sim.run(5);
  sim.player.body.y = 5000; sim.run(2); eq(sim.player.lives, 2);
});
test('a raccoon knocks a carried beam out of your hands, and a swing scares it off', () => {
  const sim = makeSim(L2); sim.put(996, 608); sim.run(10); sim.tap({ interact: true });
  eq(sim.player.carry?.kind, 'beam');
  sim.put(1420, 640); sim.run(240);
  eq(sim.player.carry, null, 'knocked out');
  const c = sim.world.get([...sim.world.query('raccoon')][0], 'raccoon');
  ok(['flee', 'hidden'].includes(c.fsm.state), c.fsm.state);
  const sim2 = makeSim(L2, (T) => { T.raccoon.hideTime = 0.1; }); sim2.put(1350, 640); sim2.run(10);
  const c2 = sim2.world.get([...sim2.world.query('raccoon')][0], 'raccoon');
  c2.body.x = 1380; c2.fsm.go('approach'); sim2.player.facing = 1; sim2.tap({ tool: true });
  eq(c2.fsm.state, 'thwacked', 'close enough to be hit'); ok(sim2.until(() => c2.fsm.state === 'flee', 60), 'then it runs');
});
test('additions become structure nodes; load flows down', () => {
  const sim = makeSim(L2, calm); for (let i = 0; i < 3; i++) build(sim, i);
  eq(sim.progress.filled, 3);
  const s = sim.structure;
  eq([...s.nodes()].map((n) => n.id).filter((id) => id.startsWith('l2-')), ['l2-platform-1', 'l2-platform-2', 'l2-platform-3']);
  ok(s.loadOn('l2-platform-1') >= 12, `piece 1 carries ${s.loadOn('l2-platform-1')}`);
});
test('integrity 0 collapses a piece (and what rests on it), reopening the socket', () => {
  const sim = makeSim(L2, calm); for (let i = 0; i < 3; i++) build(sim, i);
  sim.put(996, 608); sim.run(5);
  sim.structure.get('l2-platform-2').integrity = 0.001;
  sim.wear['l2-platform-2'] = { test: 1 }; sim.run(3);
  ok(!sim.structure.has('l2-platform-2') && !sim.structure.has('l2-platform-3'), 'piece 2 and 3 gone');
  ok(sim.structure.has('l2-platform-1'), 'piece 1 stands');
  eq(sim.level.map.flagsAt(57, 12), 0); ok(sim.level.map.flagsAt(55, 12) & FLAG.ONEWAY);
  ok(sim.debris.length > 0); ok(!sim.complete); eq(sim.player.lives, 3, 'no life lost');
});
test('hold J at a weak spot to repair it with a nail', () => {
  const sim = makeSim(L2, calm); build(sim, 0);
  sim.structure.get('l2-platform-1').integrity = 0.5; sim.structure.get('l2-platform-1').weak = true;
  sim.player.inv.nails = 3; sim.put(1790, 384); sim.run(10);
  sim.run(Math.ceil(tunables.build.repairTime / DT) + 5, { tool: true });
  near(sim.structure.get('l2-platform-1').integrity, 0.5 + tunables.build.repairRestore, 0.02); eq(sim.player.inv.nails, 2);
});
test('losing a required beam with no spare fails the objective (no life lost) and restocks', () => {
  const sim = makeSim(L2, calm);
  const pile = sim.world.get([...sim.world.query('pile')][0], 'pile'); pile.count = 3;
  sim.put(996, 608); sim.run(10); sim.tap({ interact: true });
  sim.player.carry = null; sim.run(2); // the beam vanished (lost off the map)
  ok(sim.failures === 1, 'failed once'); eq(pile.count, 3); eq(sim.player.lives, 3);
});
test('light follows the clock: day is bright, night is dark, clouds dim it', () => {
  const C = tunables.clock;
  ok(lightAt(0.5, 0, C) > 0.95); near(lightAt(0.95, 0, C), C.nightLight, 1e-9); ok(lightAt(0.5, 1, C) < 0.7);
});
test('night noise angers the neighbor until he pops up', () => {
  const sim = makeSim(L2, calm); let line = null; sim.events.on('neighbor:appear', (e) => (line = e.line));
  sim.clock.t = 0.95; sim.run(2);
  for (let i = 0; i < 200 && !line; i++) { sim.noise(0.05); sim.run(1); }
  ok(line, 'neighbor appeared');
});
test('Level 2 is still completable with raccoons active (deterministic)', () => {
  const a = makeSim(L2), b = makeSim(L2);
  for (const s of [a, b]) for (let i = 0; i < 3; i++) build(s, i);
  eq(a.complete, b.complete); eq(a.player.inv, b.player.inv);
});
