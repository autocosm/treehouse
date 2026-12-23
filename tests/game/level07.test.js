// M16: Level 7 (Express Lane). The back lot, the lumber truck's deadline (won on the board with the
// cart in tow, lost on foot), the cart (hitching, loading, tipping), the back lot's mud and the board
// track over it, the kicker, the sycamore tower in Luke's framing order, the shed outlet, the zip line
// and its brake board, and the demo's happy path.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { nextLevel } from '../../src/game/progression.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { createLine, lineY, stepAlong } from '../../src/engine/world/ride.js';
import { cartLoad } from '../../src/game/entities/cart.js';

const L7 = await loadDefs('level-07'), D7 = await readJson('data/demo/level-07.json');
const calm = (T) => { T.raccoon.aggroRange = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.wind.pushScale = 0; T.squirrel.aggroRange = 0; T.squirrel.throwRange = 0; };
const mid = (b) => b.x + b.w / 2, feet = (b) => b.y + b.h;
const fill = (sim, id) => { for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); if (s.addition === id) s.filled = true; } sim.applyAddition(id); };

/** Luke at the house with the cart hitched, on the board (or on foot), heading for the truck. */
function race(onBoard) {
  const sim = makeSim(L7, calm), p = sim.player, c = sim.carts[0];
  sim.put(c.x - 20, 1312); sim.run(10);
  sim.tap({ down: true, interact: true });
  if (onBoard) { sim.until(() => mid(p.body) < 716, 600, { left: true }); sim.run(30); sim.tap({ interact: true }); }
  const tr = sim.truck;
  for (let i = 0; i < 60 * 120 && tr.here && tr.stack.length; i++) {
    const fx = mid(p.body), stop = p.riding ? Math.max(60, (p.body.vx * p.body.vx) / 1800) : 30;
    sim.run(1, fx < tr.tail + 40 - stop ? { right: true } : p.riding && p.body.vx > 40 ? { left: true } : {});
  }
  return { sim, p, c, tr };
}

test('Level 7 follows Level 6: only 16 columns wider (dense, not sprawling), the same height, Levels 1-6 standing', () => {
  eq(nextLevel('level-06'), 'level-07');
  const sim = makeSim(L7, calm);
  eq(sim.level.map.width, 116); eq(sim.level.map.height, 44);
  ok(sim.applied.includes('l6-nest') && sim.applied.includes('l5-storey'), 'Levels 1-6 inherited');
  eq(sim.level.map.typeAt(99, 40), 'empty', "Level 6's east wall is gone"); eq(sim.level.map.typeAt(115, 40), 'solid', 'a new one past the alley');
  eq(sim.truck.stack.length, 9); eq(sim.carts.length, 1);
  let failed = 0; sim.events.on('objectiveFailed', () => failed++); sim.run(30 * 60); eq(failed, 0, 'no false shortfall: the truck and the cart count');
});

test('the truck deadline: on the board with the cart in tow Luke makes it and the driver loads the cart; on foot the truck leaves first', () => {
  const won = race(true);
  ok(won.tr.here, 'there before 7:45'); eq(won.tr.stack.length, 0, 'the bed is empty'); eq(won.c.stack.length, 9, 'all of it in the cart');
  ok(won.sim.clock.t * 24 < 7.6, `with time to spare (${(won.sim.clock.t * 24).toFixed(2)})`);
  const lost = race(false);
  ok(!lost.tr.here, 'gone at 7:45'); eq(lost.tr.stack.length, 9, 'with the lumber'); eq(lost.c.stack.length, 0);
  ok(mid(lost.p.body) < lost.tr.tail - 200, `Luke still on his way (${Math.round(mid(lost.p.body))})`);
  const back = lost.tr.backAt; ok(back > 8 && back <= 12, `back at ${back}`);
  lost.sim.clock.t = (back + 0.01) / 24; lost.sim.run(2); ok(lost.tr.here, 'it comes back'); ok(lost.tr.leaveAt > back, 'and waits');
});

test('the driver loads only into the cart: Luke at the tailgate empty-handed gets a line, not a plank', () => {
  const sim = makeSim(L7, calm), tr = sim.truck;
  const said = []; const say = sim.say; sim.say = (p, t) => { said.push(t); say(p, t); };
  sim.put(tr.tail, 1344); sim.run(5); sim.tap({ interact: true });
  eq(sim.player.carry, null); eq(tr.stack.length, 9); ok(said.includes('Cart only, buddy. Insurance.'), said.join('|'));
});

test('the cart: S + L hitches it, it trails on foot at a crawl, L loads and unloads it (top first), a ladder leaves it behind', () => {
  const sim = makeSim(L7, calm), p = sim.player, c = sim.carts[0];
  sim.put(c.x + 40, 1312); sim.run(5); sim.tap({ down: true, interact: true }); ok(c.hitched, 'hitched');
  sim.run(60 * 3, { right: true });
  ok(Math.abs(p.body.vx) <= sim.T.cart.footMax + 0.5, `on foot it tops out (${Math.round(p.body.vx)})`);
  ok(c.x < mid(p.body) && mid(p.body) - c.x <= sim.T.cart.hitch + 1, 'it trails on the tow bar');
  sim.tap({ down: true, interact: true }); ok(!c.hitched, 'unhitched');
  sim.put(c.x + 20, c.y); sim.run(5);
  for (const kind of ['beam', 'plank']) { p.carry = { kind, weight: 1 }; sim.tap({ interact: true }); }
  eq(c.stack.map((i) => i.kind).join(), 'beam,plank'); eq(cartLoad(sim, c), 4);
  sim.tap({ interact: true }); eq(p.carry?.kind, 'plank', 'the top one comes out first');
  p.carry = null;
  fill(sim, 'l7-syc-posts');
  const cart = sim.carts[0]; cart.x = 3140; cart.y = 1344; sim.put(3160, 1344); sim.run(5); sim.tap({ down: true, interact: true }); ok(cart.hitched);
  sim.put(3184, 1344); sim.run(5); sim.run(60, { up: true }); eq(p.fsm.state, 'climb'); ok(!cart.hitched, 'the ladder leaves it behind');
});

test('a loaded cart spills off a drop and on a hard stop; an empty one just rattles', () => {
  const sim = makeSim(L7, calm), c = sim.carts[0], T = sim.T;
  const spill = () => { let n = 0; sim.events.on('cartSpill', (e) => { n += e.n; }); return () => n; };
  const spilled = spill();
  c.stack = [{ kind: 'plank' }, { kind: 'plank' }, { kind: 'beam' }];
  c.x = 2000; c.y = 1344 - 60; c.air = true; c.vy = 0; sim.run(60); // dropped 60 px
  ok(spilled() >= 1, 'off a drop it spills'); ok(c.stack.length < 3);
  const before = c.spills; c.stack = []; c.x = 2100; c.y = 1344 - 60; c.air = true; sim.run(60); eq(c.spills, before, 'empty: nothing to spill');
  c.stack = [{ kind: 'plank' }, { kind: 'plank' }]; c.tip = 0; c.tipV = 0; c.vx = 0; sim.run(5);
  c.hitched = true; const p = sim.player; sim.put(c.x + T.cart.hitch, 1344); sim.run(1);
  p.body.vx = 420; p.body.x += 7; sim.run(1); p.body.vx = 0; sim.run(1); // a hard stop at full tilt
  ok(Math.abs(c.tipV) > 0.5, `the load lurches (${c.tipV.toFixed(2)})`);
});

test('the back lot is mud: slow on foot, a bog on the board; the board track covers it', () => {
  const sim = makeSim(L7, calm), p = sim.player;
  sim.put(3230, 1344); sim.run(60, { right: true });
  ok(p.slow.mud && Math.abs(p.body.vx) < sim.T.runSpeed * 0.6, `bogged on foot (${Math.round(p.body.vx)})`);
  fill(sim, 'l7-track-1'); fill(sim, 'l7-track-2'); sim.put(3280, 1320); sim.run(20, { right: true });
  ok(!p.slow.mud && feet(p.body) < 1344 - 8, 'up on the boardwalk, clear of the mud');
  ok(Math.abs(p.body.vx) > sim.T.runSpeed * 0.9, `full speed (${Math.round(p.body.vx)})`);
});

test('the kicker: off its lip the board flies', () => {
  const sim = makeSim(L7, calm), p = sim.player;
  fill(sim, 'l7-kicker');
  let air = 0; sim.events.on('kicker', () => air++);
  sim.put(2610, 1344); sim.run(5);
  const board = [...sim.world.query('item', 'board')][0], b = sim.world.get(board, 'body'); b.x = 2600; b.y = 1344 - b.h; b.vx = 0;
  sim.run(5); sim.tap({ interact: true }); eq(p.fsm.state, 'ride');
  let top = 1344;
  for (let i = 0; i < 60 * 3; i++) { sim.run(1, { right: true }); top = Math.min(top, feet(p.body)); }
  eq(air, 1, 'launched once'); ok(top < 1316 - 20, `airborne above the lip (${Math.round(top)})`);
});

test('the sycamore tower goes up in Luke\'s order: posts and ladder, beam, joists (slow to cross), flooring', () => {
  const sim = makeSim(L7, calm), m = sim.level.map;
  const open = (id) => { for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); if (s.id === id) return !s.filled && s.requires.every((r) => sim.applied.includes(r)); } return false; };
  ok(open('l7-syc-posts') && !open('l7-syc-beam') && !open('l7-syc-joists'), 'posts first');
  fill(sim, 'l7-syc-posts'); eq(m.typeAt(99, 30), 'ladder'); eq(m.typeAt(100, 26), 'oneway', 'a top step');
  ok(open('l7-syc-beam') && !open('l7-syc-joists')); fill(sim, 'l7-syc-beam');
  ok(open('l7-syc-joists')); fill(sim, 'l7-syc-joists'); eq(m.typeAt(103, 26), 'frame', 'bare joists');
  sim.put(3370, 832); sim.run(30); sim.run(60, { left: true });
  ok(sim.player.onGround && feet(sim.player.body) === 832, 'they hold Luke'); ok(Math.abs(sim.player.body.vx) < sim.T.runSpeed * 0.5, `slowly (${Math.round(sim.player.body.vx)})`);
  ok(open('l7-syc-floor')); fill(sim, 'l7-syc-floor'); eq(m.typeAt(103, 26), 'oneway', 'decked');
});

test('the shed outlet charges a board only while the generator runs, and loads it', () => {
  const sim = makeSim(L7, calm);
  fill(sim, 'l7-outlet');
  const o = sim.outlets.find((q) => q.power), board = [...sim.world.query('item', 'board')][0];
  const b = sim.world.get(board, 'body'), bd = sim.world.get(board, 'board');
  b.x = o.x - b.w / 2; b.y = o.y - b.h; bd.charge = 0.2; sim.put(o.x + 200, 1344);
  sim.power.gen.running = true; sim.power.gen.fuel = 1; sim.run(60 * 2);
  ok(bd.charge > 0.4, `charging (${bd.charge.toFixed(2)})`);
  sim.power.gen.running = false; const c0 = bd.charge; sim.run(60); eq(bd.charge, c0, 'no generator, no charge');
});

test('ride.js: a sagging line, a rider slides downhill to the end under friction and drag, capped', () => {
  const line = createLine({ x0: 0, y0: 0, x1: 1000, y1: 250, sag: 40 });
  ok(lineY(line, 500) > 125 + 39, 'sags in the middle'); eq(lineY(line, -1), null);
  const r = { x: 0, v: 0 }; let end = null, t = 0, vmax = 0;
  while (!end && t < 20) { end = stepAlong(r, line, { gravity: 2800, friction: 20, drag: 0.0011, maxSpeed: 500 }, DT); t += DT; vmax = Math.max(vmax, r.v); }
  eq(end, 'end'); ok(vmax <= 500 && vmax > 300, `capped (${Math.round(vmax)})`); ok(t < 4, `${t.toFixed(2)} s`);
});

test('the zip line: a plank rides, a beam is refused; without the brake board the end hurts, with it Luke stops softly with the plank; the trolley reels back', () => {
  const sim = makeSim(L7, calm), p = sim.player;
  for (const id of ['l7-syc-posts', 'l7-syc-beam', 'l7-syc-joists', 'l7-syc-floor', 'l7-zip']) fill(sim, id);
  const z = sim.zip; ok(z && z.trolley === 'top');
  sim.put(z.line.x0, 832); sim.run(5); p.carry = { kind: 'beam', weight: 1 }; sim.tap({ interact: true }); ok(p.fsm.state !== 'zip', 'too heavy');
  p.carry = { kind: 'plank', weight: 0.4 }; sim.tap({ interact: true }); eq(p.fsm.state, 'zip');
  const q0 = p.quarters; let end = null; sim.events.on('zipEnd', (e) => { end = e; });
  ok(sim.until(() => end, 60 * 8), 'down'); ok(end.speed > sim.T.zip.slamSpeed, `fast (${Math.round(end.speed)})`);
  eq(q0 - p.quarters, sim.T.damage.zipSlam, 'a bonk (it knocks the plank loose)');
  sim.run(30); eq(feet(p.body), 1088, 'on the second platform'); eq(z.trolley, 'bottom');
  ok(sim.until(() => z.trolley === 'top', 60 * 6), 'the trolley reels back up');
  fill(sim, 'l7-landing'); p.iFrames = 0; sim.put(z.line.x0, 832); sim.run(5); p.carry = { kind: 'plank', weight: 0.4 }; sim.tap({ interact: true });
  const q1 = p.quarters; end = null; ok(sim.until(() => end, 60 * 8)); eq(p.quarters, q1, 'the brake board: no bonk'); ok(end.speed <= 60, `stopped softly (${Math.round(end.speed)})`);
  eq(p.carry?.kind, 'plank', 'still holding the plank');
});

test('Level 7 demo: the truck run, track, tower, outlet, kicker, zip and brake board, no step skipped', () => {
  const sim = makeSim(L7), bot = createAutopilot(D7, sim);
  for (let f = 0; f < 60 * 400 && !bot.done && !sim.over; f++) { sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT); }
  ok(sim.complete, `complete (${sim.progress.filled}/${sim.progress.required}, step ${bot.i + 1}: ${bot.goal})`); eq(bot.skipped, 0);
  eq(sim.truck.leaves, 0, 'made the truck');
  ok(sim.applied.includes('l7-kicker'), 'the extra too: every objective on the list');
});
