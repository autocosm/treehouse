// Mike's Electrification demo bug (2026-12-19): spent on a ladder, Luke hangs on and gets his
// breath back instead of sliding to the ground; a bail off a ladder lands on a stair; what he is
// carrying mid-climb or mid-bridge at lights out is set down at the checkpoint in the morning.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, DT } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';

const L2 = await loadDefs('level-02');
const feetY = (p) => p.body.y + p.body.h;
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.wind.pushScale = 0; };

test('spent on a ladder: he hangs there, recovers, and climbs on (S still climbs down)', () => {
  const sim = makeSim(L2, calm), p = sim.player;
  sim.put(1552, 640); sim.run(5); sim.run(40, { up: true }); eq(p.fsm.state, 'climb');
  p.stamina = 0.01; sim.run(30, { up: true }); ok(p.exhausted, 'spent');
  const y = feetY(p); sim.run(60, { up: true });
  eq(p.fsm.state, 'climb', 'still on the ladder'); ok(Math.abs(feetY(p) - y) < 1, 'not sliding down');
  ok(sim.until(() => !p.exhausted, 60 * 30, {}), `recovers hanging there (${p.stamina.toFixed(2)})`);
  const before = feetY(p); sim.run(30, { up: true }); ok(feetY(p) < before - 10, 'climbs on');
  p.stamina = 0.01; sim.run(10, { up: true }); ok(p.exhausted);
  const h = feetY(p); sim.run(30, { down: true }); ok(feetY(p) > h + 10, 'S climbs down while spent');
});

test('bail off a ladder onto a stair: K + A from the old ladder lands on flight A', () => {
  const sim = makeSim(L2, calm), p = sim.player;
  sim.put(1552, 640); sim.run(5);
  ok(sim.until(() => feetY(p) <= 520, 200, { up: true }), 'up the ladder above flight A');
  sim.run(1, { jump: true, left: true });
  ok(sim.until(() => p.fsm.state === 'ramp', 60, { left: true }), `caught by the stair (${p.fsm.state})`);
  eq(p.ramp?.kind, 'stair'); ok(feetY(p) < 620, 'not on the ground');
  // without a ladder, a fall through the stair still passes through (stairs are opt-in)
  const s2 = makeSim(L2, calm); s2.put(1500, 480);
  s2.until(() => s2.player.onGround, 120); ok(feetY(s2.player) > 630, 'a plain fall still goes through to the ground');
});

test('lights out mid-ladder: the plank is set down at the checkpoint next morning, not lost mid-air', () => {
  const sim = makeSim(L2, calm), p = sim.player;
  sim.put(1552, 640); sim.run(5); sim.run(40, { up: true }); eq(p.fsm.state, 'climb');
  p.carry = { kind: 'plank', weight: tunables.materials.plank };
  sim.clock.t = (tunables.workday.quitHour - 0.01) / 24;
  ok(sim.until(() => !!sim.sleep, 60 * 10, {}), 'lights out'); eq(p.carry, null);
  ok(sim.until(() => !sim.sleep, 60 * 30, {}), 'morning');
  let plank = null; for (const id of sim.world.query('item', 'body')) if (sim.world.get(id, 'item').kind === 'plank') plank = sim.world.get(id, 'body');
  ok(plank && Math.abs(plank.x - sim.checkpoint.x) < 60, `by the checkpoint (${plank?.x.toFixed(0)} vs ${sim.checkpoint.x})`);
  void DT;
});
