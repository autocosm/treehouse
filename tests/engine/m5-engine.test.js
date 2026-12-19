import { test, eq, ok } from '../harness.js';
import { createChain, stepChain, applyLoad, chainHeightAt, chainSway, createWind } from '../../src/engine/world/index.js';

const P = { gravity: 900, damping: 0.985, stiffness: 0.9, iterations: 8 };
const hang = (load) => {
  const c = createChain({ ax: 0, ay: 100, bx: 400, by: 100, segments: 10, slack: 1.015 });
  for (let i = 0; i < 300; i++) { if (load) applyLoad(c, 200, load); stepChain(c, P, 1 / 60); }
  return c;
};

test('verlet chain: ends stay pinned, the middle sags, a load pulls it lower', () => {
  const c = hang(0);
  eq(c.points[0].y, 100); eq(c.points[10].y, 100);
  const sag = chainHeightAt(c, 200) - 100;
  ok(sag > 15 && sag < 60, `sag ${sag.toFixed(1)}`);
  ok(chainHeightAt(hang(2600), 200) > chainHeightAt(c, 200) + 2, 'load pulls down');
  eq(chainHeightAt(c, -5), null);
});
test('verlet chain is deterministic and settles (sway falls)', () => {
  const a = hang(0), b = hang(0);
  eq(a.points.map((q) => q.y).join(), b.points.map((q) => q.y).join());
  ok(chainSway(a) < 0.1, `sway ${chainSway(a)}`);
});
test('wind: same seed same curve; scripted gust peaks inside its window', () => {
  const mk = () => createWind({ seed: 3, base: 0.3, gusts: [{ at: 2, strength: 1, duration: 2 }] });
  const a = mk(), b = mk();
  const va = [], vb = [];
  for (let i = 0; i < 240; i++) { a.update(1 / 60); b.update(1 / 60); va.push(a.value); vb.push(b.value); }
  eq(va.join(), vb.join());
  const w = mk(); for (let i = 0; i < 180; i++) w.update(1 / 60);
  ok(w.gust > 0.9, `gust ${w.gust}`);
  ok(w.force(0, 80, 280) === 0, 'no exposure, no force');
});
