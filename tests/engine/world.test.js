import { test, eq, ok, near } from '../harness.js';
import { createTilemap, FLAG, moveAndCollide, createBody, integrate, rampHeightAt, rampClimbSign, combineModifiers } from '../../src/engine/world/index.js';
import { createFSM } from '../../src/engine/ecs/index.js';

const DT = 1 / 60;
const room = (rows) => createTilemap({ tileSize: 32, width: rows[0].length, height: rows.length,
  tileTypes: { '.': 'empty', '#': 'solid', '=': 'oneway', H: 'ladder', '^': 'hazard' }, layers: [{ name: 'geometry', rows }] });
const fallOnto = (map, x, y, steps = 120) => {
  const b = createBody(x, y, 24, 58);
  let c;
  for (let i = 0; i < steps; i++) { integrate(b, { gravity: 2800, maxFall: 840, maxStep: 16 }, DT); c = moveAndCollide(b, map, DT); }
  return { b, c };
};

test('tilemap flags and out-of-bounds', () => {
  const m = room(['..', '#=']);
  eq([m.flagsAt(0, 1), m.flagsAt(1, 1), m.flagsAt(0, 0)], [FLAG.SOLID, FLAG.ONEWAY, 0]);
  eq([m.flagsAt(-1, 0), m.flagsAt(0, -1), m.flagsAt(0, 9)], [FLAG.SOLID, 0, FLAG.SOLID]);
});
test('patch and unpatch restore tiles', () => {
  const m = room(['....', '####']);
  const r = { x: 1, y: 0, w: 2, h: 1, type: 'oneway' };
  const v = m.version; m.patch([r]); ok(m.flagsAt(1, 0) & FLAG.ONEWAY); ok(m.version > v);
  m.unpatch([r]); eq(m.flagsAt(1, 0), 0);
});
test('a falling body lands on solid ground', () => {
  const m = room(['....', '....', '....', '####']);
  const { b, c } = fallOnto(m, 40, 0);
  ok(c.onGround); near(b.y + b.h, 96, 1e-6);
});
test('one-way: land from above, pass from below', () => {
  const m = room(['....', '....', '....', '.==.', '....', '....', '####']);
  const { b } = fallOnto(m, 40, 0); near(b.y + b.h, 96, 1e-6, 'lands on one-way');
  const up = createBody(40, 150, 24, 30); up.vy = -600;
  for (let i = 0; i < 10; i++) moveAndCollide(up, m, DT);
  ok(up.y < 96, 'jumped up through it');
});
test('drop-through ignores one-way', () => {
  const m = room(['....', '....', '....', '.==.', '....', '....', '####']);
  const { b } = fallOnto(m, 40, 0);
  b.dropThrough = true;
  for (let i = 0; i < 60; i++) { integrate(b, { gravity: 2800, maxFall: 840, maxStep: 16 }, DT); moveAndCollide(b, m, DT); }
  near(b.y + b.h, 192, 1e-6);
});
test('walls stop horizontal movement', () => {
  const m = room(['......#', '......#', '#######']);
  const b = createBody(100, 6, 24, 58); b.vx = 400;
  let c; for (let i = 0; i < 60; i++) c = moveAndCollide(b, m, DT);
  near(b.x + b.w, 192, 1e-3); ok(c.hitWall === 1 || b.vx === 0);
});
test('ladder top acts as a platform, ladder body does not', () => {
  const m = room(['....', '.H..', '.H..', '.H..', '####']);
  const { b } = fallOnto(m, 36, -100); near(b.y + b.h, 32, 1e-6);
});
test('hazard contact', () => {
  const m = room(['....', '....', '^^^^', '####']);
  const { c } = fallOnto(m, 40, 0); ok(c.hazard);
});
test('15° ramp height and climb direction', () => {
  const r = { x0: 0, y0: 100, x1: 238.85, y1: 36 };
  near(rampHeightAt(r, 0), 100); near(rampHeightAt(r, 238.85), 36); eq(rampHeightAt(r, 300), null);
  near(Math.atan2(64, 238.85) * 180 / Math.PI, 15, 0.01);
  eq([rampClimbSign(r, 1), rampClimbSign(r, -1)], [1, -1]);
});
test('modifiers multiply', () => eq(combineModifiers([{ speed: 0.5 }, { speed: 0.5, jump: 0.8 }]), { speed: 0.25, jump: 0.8 }));
test('fsm transitions and time-in-state', () => {
  const log = [];
  const f = createFSM({ a: { update: (o, dt, m) => (m.time > 0.05 ? 'b' : null) }, b: { enter: () => log.push('enter b') } }, 'a', {});
  for (let i = 0; i < 4; i++) f.update(DT);
  eq([f.state, f.prev, log], ['b', 'a', ['enter b']]);
});
