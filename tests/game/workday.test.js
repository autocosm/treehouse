import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';

const L3 = await loadDefs('level-03');
const calm = (T) => { T.raccoon.aggroRange = 0; T.wind.pushScale = 0; };
const pile = (sim, kind) => { for (const id of sim.world.query('pile')) { const p = sim.world.get(id, 'pile'); if (p.kind === kind) return p; } return null; };
const curb = (sim, kind) => { for (const id of sim.world.query('pile')) { const p = sim.world.get(id, 'pile'); if (p.kind === kind && p.curb) return p; } return null; };
const hour = (sim) => sim.clock.t * 24;

test('Level 3 needs 4 pieces of lumber (2 planks + 2 beams) and the plank pile has a spare', () => {
  const sim = makeSim(L3, calm);
  let need = 0;
  for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (s.required && s.accepts) need += s.need; }
  eq(need, 4);
  ok(pile(sim, 'plank').count > 2, 'a spare plank');
});

test('lights out at 11 PM: Luke drops his load, the world freezes, he wakes on day 2 at 7 AM', () => {
  const W = tunables.workday;
  const sim = makeSim(L3, calm);
  sim.clock.t = (W.quitHour - 0.05) / 24;
  sim.player.carry = { kind: 'plank', weight: 0.4, home: null };
  ok(sim.until(() => !!sim.sleep, 600), 'asleep at lights out');
  eq(sim.player.carry, null, 'dropped what he carried');
  sim.run(30);
  eq(sim.day, 1, 'still day 1 while the card shows');
  ok(sim.until(() => sim.day === 2, Math.ceil(W.sleepTime * 60) + 10), 'day 2');
  ok(Math.abs(hour(sim) - W.wakeHour) < 0.1, `woke at ${hour(sim).toFixed(2)}`);
  eq(sim.player.stamina, 1);
});

test('asleep, nothing wears: a gnawed anchor keeps its integrity overnight', () => {
  const sim = makeSim(L3, (T) => { calm(T); T.raccoon.gnawRate = 1; });
  sim.applyAddition('l3-bridge-anchor');
  sim.clock.t = tunables.workday.quitHour / 24;
  sim.run(2); ok(!!sim.sleep, 'asleep');
  const i = sim.structure.get('l3-bridge-anchor').integrity;
  sim.run(60);
  eq(sim.structure.get('l3-bridge-anchor').integrity, i);
});

test('lumber is delivered to the curb at 11 AM from day 2, not on day 1', () => {
  const W = tunables.workday;
  const sim = makeSim(L3, calm);
  const planks = curb(sim, 'plank').count, beams = curb(sim, 'beam').count, yard = pile(sim, 'plank').count;
  sim.clock.t = (W.deliveryHour + 0.2) / 24; sim.run(5);
  eq(curb(sim, 'plank').count, planks, 'no delivery on day 1');
  sim.day = 2; sim.clock.t = (W.deliveryHour - 0.02) / 24;
  ok(sim.until(() => sim.workdayLog.delivered, 600), 'delivered');
  eq(curb(sim, 'plank').count, planks + L3.def.delivery.plank, 'M11: planks at the curb');
  eq(curb(sim, 'beam').count, beams + L3.def.delivery.beam);
  eq(pile(sim, 'plank').count, yard, 'the yard pile gets none');
});

test('an untended raccoon can no longer bring the bridge down in one day', () => {
  const sim = makeSim(L3, (T) => { T.wind.pushScale = 0; });
  sim.applyAddition('l3-bridge-anchor');
  sim.run(60 * 240); // ~11 AM to past 10 PM of gnawing, light dropping all evening
  ok(sim.structure.has('l3-bridge-anchor'), 'anchor still up');
});
