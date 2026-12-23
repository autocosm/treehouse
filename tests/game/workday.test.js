import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';
import { houseDoor, hourBand } from '../../src/game/systems/workday.js';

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

test('lights out at 11 PM: Luke drops his load, the world freezes, he oversleeps to 9 AM on day 2, stiff, and the neighbor has a word', () => {
  const W = tunables.workday;
  const sim = makeSim(L3, calm);
  let said = ''; sim.events.on('neighbor:say', ({ line }) => (said = line));
  sim.clock.t = (W.quitHour - 0.05) / 24;
  sim.player.carry = { kind: 'plank', weight: 0.4, home: null };
  ok(sim.until(() => !!sim.sleep, 600), 'asleep at lights out');
  eq(sim.player.carry, null, 'dropped what he carried');
  sim.run(30);
  eq(sim.day, 1, 'still day 1 while the card shows');
  ok(sim.until(() => sim.day === 2, Math.ceil(W.sleepTime * 60) + 10), 'day 2');
  ok(Math.abs(hour(sim) - W.lateWakeHour) < 0.1, `woke at ${hour(sim).toFixed(2)}`);
  ok(Math.abs(sim.player.stamina - W.lateStamina) < 0.05, `stamina ${sim.player.stamina}`); ok(said, 'the neighbor saw him'); eq(sim.lastNight.home, false);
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

const evening = (h) => { const sim = makeSim(L3, calm); sim.clock.t = h / 24; const d = houseDoor(sim); sim.put(d.x, d.y); sim.run(5); return sim; };

test('bed: L at the house door from 8 PM ends the day; up at 7 AM at the door, rested', () => {
  const W = tunables.workday, early = evening(W.bedHour - 1);
  early.tap({ interact: true }); ok(!early.sleep, 'not before 8 PM');
  const sim = evening(W.bedHour + 0.1), p = sim.player; p.stamina = 0.2; p.quarters = p.maxQuarters - 6;
  sim.tap({ interact: true }); ok(sim.sleep?.home, 'turned in');
  ok(sim.until(() => sim.day === 2, 300), 'day 2');
  ok(Math.abs(hour(sim) - W.wakeHour) < 0.1, `up at ${hour(sim).toFixed(2)}`); ok(p.stamina > 0.95, 'rested');
  eq(p.quarters, p.maxQuarters - 6 + W.restQuarters, 'a quiet night heals');
  ok(Math.abs(p.body.x + p.body.w / 2 - houseDoor(sim).x) < 10, 'at the house door');
});

test('bed after a complaint from the neighbor: still rested, no healing', () => {
  const sim = evening(21), p = sim.player; p.quarters = p.maxQuarters - 6;
  sim.values.anger = 1; sim.run(2); eq(sim.workdayLog.complaints, 1);
  sim.tap({ interact: true }); ok(sim.until(() => sim.day === 2, 300), 'day 2');
  eq(p.quarters, p.maxQuarters - 6); eq(sim.workdayLog.complaints, 0, 'a new day');
});

test('the clock: evening from 8 PM, late from 10 PM, one event each a day', () => {
  const sim = makeSim(L3, calm), seen = []; sim.events.on('evening', () => seen.push('evening')); sim.events.on('lateHour', () => seen.push('late'));
  eq(hourBand(sim), 'day'); sim.clock.t = 19.98 / 24; ok(sim.until(() => hourBand(sim) === 'evening', 60), 'evening');
  sim.run(5); eq(seen.join(), 'evening'); sim.clock.t = 21.99 / 24; ok(sim.until(() => hourBand(sim) === 'late', 60), 'late');
  sim.run(5); eq(seen.join(), 'evening,late');
});
