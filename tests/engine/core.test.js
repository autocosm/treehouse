import { test, eq, ok, near } from '../harness.js';
import { createRng, createEvents, band, clamp, approach, createTime, cycleSlowMo, STEP } from '../../src/engine/core/index.js';
import { Loop } from '../../src/engine/core/loop.js';

test('rng is deterministic for a seed', () => {
  const a = createRng(42), b = createRng(42);
  eq([a.next(), a.next(), a.next()], [b.next(), b.next(), b.next()]);
});
test('rng differs across seeds', () => ok(createRng(1).next() !== createRng(2).next()));
test('events on/emit/off', () => {
  const ev = createEvents(); let n = 0;
  const off = ev.on('x', (p) => (n += p)); ev.emit('x', 2); off(); ev.emit('x', 5);
  eq(n, 2);
});
test('band picks the highest band reached', () => {
  const W = [{ name: 'calm', from: 0 }, { name: 'breezy', from: 0.25 }, { name: 'gusty', from: 0.55 }, { name: 'gale', from: 0.8 }];
  eq([band(0.1, W), band(0.3, W), band(0.8, W)], ['calm', 'breezy', 'gale']);
});
test('clamp and approach', () => { eq(clamp(5, 0, 3), 3); eq(approach(0, 10, 4), 4); eq(approach(9, 10, 4), 10); });
test('slow motion cycles 1 -> 0.5 -> 0.25 -> 1', () => {
  const t = createTime(); eq([cycleSlowMo(t), cycleSlowMo(t), cycleSlowMo(t)], [0.5, 0.25, 1]);
});
test('loop.stepN advances fixed steps', () => {
  const time = createTime(); let n = 0;
  const loop = new Loop({ time, update: () => n++, render: () => {} });
  loop.stepN(120);
  eq(n, 120); eq(time.frame, 120); near(time.t, 120 * STEP, 1e-9);
});
