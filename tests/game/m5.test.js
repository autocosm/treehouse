import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, DT } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';
import { loadSave, writeSave, recordLevel, resetSave } from '../../src/game/save.js';
import { inheritedFor } from '../../src/game/progression.js';
import { spawnBoard } from '../../src/game/entities/board.js';

const L3 = await loadDefs('level-03');
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.wind.pushScale = 0; T.acorn.margin = -1e6; };
const hold = (sim, keys, s) => sim.run(Math.ceil(s / DT) + 5, keys);
const buildHere = (sim) => hold(sim, { interact: true }, tunables.build.placeTime);
const bridge = (sim) => { for (const id of ['l3-bridge-anchor', 'l3-bridge-planks']) sim.applyAddition(id); };

test('Level 3 starts on top of Level 2: default platforms, or what the save recorded', () => {
  const sim = makeSim(L3, calm);
  eq(sim.applied.filter((id) => id.startsWith('l2-')).join(), 'l2-platform-1,l2-platform-2,l2-platform-3,l2-board-lane,l2-keep-out-sign', 'everything on Level 2\'s list');
  ok(sim.applied.includes('l1-top-deck'), 'and Breaking Ground under it');
  sim.put(1930, 384); sim.run(20); eq(sim.player.fsm.state, 'ground', 'standing on inherited platform 3');
  const save = { additions: { 'level-01': ['l1-landing-1'], 'level-02': ['l2-platform-1', 'l2-platform-2', 'l2-platform-3', 'l2-keep-out-sign'] } };
  eq(inheritedFor(L3.def, save).length, 5);
});
test('rope sockets build empty-handed; rope comes from the toolbox', () => {
  const sim = makeSim(L3, calm);
  sim.put(1920, 384); sim.run(10); buildHere(sim);
  ok(!sim.bridgeAnchor, 'no rope, no anchor');
  sim.put(2175, 640); sim.run(10); sim.tap({ interact: true }); eq(sim.player.inv.rope, 4);
  sim.put(1920, 384); sim.run(10); buildHere(sim);
  ok(sim.bridgeAnchor, 'anchor built'); eq(sim.player.inv.rope, 2);
});
test('three planks make a walkable bridge from the platform to the perch', () => {
  const sim = makeSim(L3, calm);
  sim.put(1920, 384); sim.run(10); sim.player.inv.rope = 2; buildHere(sim);
  for (let i = 0; i < 3; i++) { sim.put(1920, 384); sim.run(10); sim.player.carry = { kind: 'plank', weight: 0.4 }; buildHere(sim); }
  ok(sim.bridge, 'bridge spawned');
  sim.put(1930, 384); sim.run(10);
  ok(sim.until(() => sim.player.body.x > 2410, 600, { right: true }), 'crossed');
  eq(Math.round(sim.player.body.y + sim.player.body.h), 384, 'on the perch');
});
test('sway over the threshold makes Luke drop what he carries; bracing on the railing prevents it', () => {
  const sim = makeSim(L3, (T) => { calm(T); T.bridge.swayThreshold = -1; });
  bridge(sim);
  sim.put(2100, 430); sim.run(10); eq(sim.player.fsm.state, 'ramp');
  sim.player.carry = { kind: 'plank', weight: 0.4 }; sim.run(2);
  ok(!sim.player.carry, 'stumbled, dropped it');
  sim.applyAddition('l3-bridge-railing');
  sim.bridge.stumbleT = 0; sim.player.carry = { kind: 'plank', weight: 0.4 };
  sim.run(2, { down: true });
  ok(sim.player.bracing && sim.player.carry, 'braced, still holding');
});
test('bracing without gloves burns; with gloves it does not', () => {
  for (const gloves of [false, true]) {
    const sim = makeSim(L3, calm); bridge(sim); sim.applyAddition('l3-bridge-railing');
    sim.put(2100, 430); sim.run(10); sim.player.armor.gloves = gloves;
    hold(sim, { down: true }, tunables.wind.braceTime + 0.1);
    eq(sim.player.quarters < 12, !gloves, gloves ? 'gloves' : 'bare hands');
  }
});
test('wind pushes harder on the bridge than on the ground; shelter blocks it', () => {
  const sim = makeSim(L3, (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; });
  sim.wind.base = 0.6; bridge(sim);
  sim.put(1500, 640); sim.run(30); const ground = Math.abs(sim.player.windPush);
  sim.put(2100, 430); sim.run(30); const onBridge = Math.abs(sim.player.windPush);
  ok(onBridge > ground * 2, `bridge ${onBridge.toFixed(1)} vs ground ${ground.toFixed(1)}`);
  sim.put(2720, 640); sim.run(30); eq(sim.player.exposure, 0, 'sheltered under the oak');
});
test('standing still on the ground, ordinary wind cannot slide Luke; walking still feels it; a gale on the bridge does push', () => {
  const sim = makeSim(L3, (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; });
  sim.wind.base = 0.6; bridge(sim);
  sim.put(1500, 640); sim.run(20); const x0 = sim.player.body.x; sim.run(120);
  ok(Math.abs(sim.player.body.x - x0) < 0.5, `held his footing (moved ${(sim.player.body.x - x0).toFixed(1)} px)`);
  const walk = (dir) => { sim.put(1500, 640); sim.run(10); const a = sim.player.body.x; sim.run(60, { [dir]: true }); return Math.abs(sim.player.body.x - a); };
  ok(walk('right') !== walk('left'), 'walking with and against the wind differs');
  sim.wind.base = 1; sim.T.wind.footing = 100; // a force over his footing (a gust, out on the bridge)
  sim.put(2100, 430); sim.run(10); const b0 = sim.player.body.x; sim.run(30);
  ok(Math.abs(sim.player.body.x - b0) > 1, `wind over the footing moves him (${(sim.player.body.x - b0).toFixed(1)} px)`);
});
test('a raccoon gnaws the anchor stake; a collapse takes the bridge out and reopens the sockets', () => {
  const sim = makeSim(L3, (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0.5; T.wind.pushScale = 0; });
  bridge(sim);
  for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (s.id === 'l3-anchor' || s.id === 'l3-planks') s.filled = true; }
  sim.put(700, 608);
  ok(sim.until(() => !sim.bridge, 60 * 30), 'gnawed through');
  ok(!sim.bridgeAnchor && sim.level.ramps.every((r) => r.kind !== 'bridge'));
  const open = []; for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (!s.filled) open.push(s.id); }
  ok(open.includes('l3-anchor') && open.includes('l3-planks'), open.join());
});
test('pulley: load a beam at the ground, hoist it at the top, take it out', () => {
  const sim = makeSim(L3, calm);
  sim.put(2520, 384); sim.run(10); sim.player.inv.rope = 2; buildHere(sim);
  ok(sim.pulley, 'pulley built');
  sim.put(2540, 640); sim.run(10); sim.player.carry = { kind: 'beam', weight: 1 }; sim.tap({ interact: true });
  eq(sim.pulley.load?.kind, 'beam');
  sim.put(2530, 384); sim.run(10);
  ok(sim.until(() => sim.pulley.y <= sim.pulley.top, 60 * 12, { interact: true }), 'hoisted');
  ok(sim.player.stamina < 1, 'costs stamina');
  sim.run(2); sim.tap({ interact: true }); eq(sim.player.carry?.kind, 'beam');
  sim.run(120); eq(sim.pulley.y, sim.pulley.ground, 'empty crate lowers itself');
});
test('board: ride builds momentum and drains charge; a hard landing bails', () => {
  const sim = makeSim(L3, calm);
  for (const e of sim.world.query('pickup')) sim.world.get(e, 'pickup').taken = true; // wearables go on by touch: keep the hard hat out of this ride
  sim.put(714, 608); sim.run(10); sim.tap({ interact: true });
  eq(sim.player.fsm.state, 'ride');
  sim.run(90, { right: true });
  ok(sim.player.body.vx > tunables.runSpeed * 1.4, `fast: ${sim.player.body.vx.toFixed(0)}`);
  ok(sim.player.riding.charge < 1);
  sim.player.riding.balance = 0.5; // a wobbly run (the old route bumped up the hill first)
  sim.player.body.x = 1480; sim.player.body.y -= 300; sim.player.body.vy = 1400; // clear of the flights sim.player.onGround = false; sim.player.riding.wasAir = true;
  sim.until(() => sim.player.fsm.state !== 'ride', 120);
  ok(sim.player.fsm.state !== 'ride' && sim.player.quarters < 12, 'bailed and hurt');
  let boards = 0; for (const id of sim.world.query('item', 'board')) { boards++; void id; } eq(boards, 1, 'board left behind');
});
test('board: S + L carries it (too heavy for ladders); it charges by the outlet', () => {
  const sim = makeSim(L3, calm);
  for (const id of sim.world.query('item', 'board')) sim.world.get(id, 'board').charge = 0.5;
  sim.run(120);
  let charge = 0; for (const id of sim.world.query('item', 'board')) charge = sim.world.get(id, 'board').charge;
  ok(charge === 0.5, 'board at 700 is not by the outlet');
  sim.put(714, 608); sim.run(10); sim.tap({ interact: true, down: true });
  eq(sim.player.carry?.kind, 'board'); ok(!sim.player.canClimb, 'no ladders');
  sim.put(664, 608); sim.run(10); sim.tap({ interact: true }); sim.run(120);
  for (const id of sim.world.query('item', 'board')) charge = sim.world.get(id, 'board').charge;
  ok(charge > 0.6, `charged to ${charge.toFixed(2)}`);
});
test('precarity rises with height and costs acceleration', () => {
  const sim = makeSim(L3, calm);
  sim.put(1500, 640); sim.run(10); eq(sim.player.precarity, 0);
  sim.put(1800, 384); sim.run(10);
  ok(sim.player.precarity > 0.2 && sim.player.mods.accel < 1, `precarity ${sim.player.precarity.toFixed(2)}`);
});
test('save: record, write, load round trip; bad data gives a fresh save', () => {
  const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  writeSave(recordLevel(loadSave(mem), 'level-02', ['l2-platform-1'], 'level-03'), mem);
  const s = loadSave(mem);
  eq(s.additions['level-02'].join(), 'l2-platform-1'); ok(s.unlocked.includes('level-03'));
  mem.d['treehouse.save'] = '{nope'; eq(loadSave(mem).unlocked.join(), 'level-01');
  resetSave(mem); eq(loadSave(mem).additions['level-02'], undefined);
});
test('Level 3 completes when every socket is filled, not just the main goal\'s', () => {
  const sim = makeSim(L3, calm);
  let done = false; sim.events.on('levelComplete', () => (done = true));
  for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (s.required) s.filled = true; }
  sim.run(2); ok(!done, 'four lines left');
  for (const id of sim.world.query('socket')) sim.world.get(id, 'socket').filled = true;
  sim.run(2); ok(done);
});
test('Level 3\'s main goal is buildable through its sockets: anchor, planks, railing, pulley, two hoisted beams', () => {
  const sim = makeSim(L3, calm);
  const p = sim.player;
  p.inv.rope = 4; p.inv.nails = 8;
  sim.put(1920, 384); sim.run(10); buildHere(sim);
  for (let i = 0; i < 3; i++) { sim.put(1920, 384); sim.run(10); p.carry = { kind: 'plank', weight: 0.4 }; buildHere(sim); }
  sim.put(1930, 384); sim.run(5); sim.until(() => p.body.x > 2405, 600, { right: true });
  sim.run(10); buildHere(sim); ok(sim.bridge.railing, 'railing');
  p.inv.rope = 2; sim.put(2520, 384); sim.run(10); buildHere(sim); ok(sim.pulley, 'pulley');
  for (let i = 0; i < 2; i++) {
    sim.put(2280, 640); sim.run(10); sim.tap({ interact: true }); eq(p.carry?.kind, 'beam');
    sim.put(2540, 640); sim.run(10); sim.tap({ interact: true });
    sim.put(2530, 384); sim.run(10); sim.until(() => sim.pulley.y <= sim.pulley.top, 60 * 12, { interact: true });
    sim.run(2); sim.tap({ interact: true }); eq(p.carry?.kind, 'beam');
    p.stamina = 1; p.exhausted = false;
    sim.put(2550, 384); sim.run(10); buildHere(sim);
  }
  sim.run(1); eq(sim.progress.filled, sim.progress.required, 'main goal done');
});

const ride = (sim, x, feetY) => { spawnBoard(sim.world, x, feetY); sim.put(x, feetY); sim.run(10); sim.tap({ interact: true }); eq(sim.player.fsm.state, 'ride'); };
test('board turns like a one-wheel: lean back to brake, pivot when slow, roll the other way (wind cannot pin it at 0)', () => {
  const sim = makeSim(L3), p = sim.player; // wind on: it used to hold the board at a standstill
  ride(sim, 1300, 640);
  sim.run(60, { right: true }); ok(p.body.vx > 300 && p.facing === 1, 'riding right');
  sim.run(20, { left: true }); ok(p.body.vx > 0 && p.facing === 1, 'leaning back brakes first, nose still right');
  sim.until(() => p.facing === -1, 90, { left: true }); eq(p.facing, -1, 'pivoted');
  sim.run(45, { left: true }); ok(p.body.vx < -200, `rolling left ${p.body.vx.toFixed(0)}`);
  eq(p.fsm.state, 'ride');
});
test('board: K again in the air jumps off, W + K jumps off from the ground; the board rolls on', () => {
  const sim = makeSim(L3, calm), p = sim.player;
  ride(sim, 1300, 640);
  sim.run(40, { right: true });
  sim.tap({ jump: true }); sim.run(4); ok(p.riding, 'a hop keeps him on');
  sim.run(1, { jump: true }); ok(!p.riding && p.body.vy < -400, `second K leaps off (${p.body.vy.toFixed(0)})`); sim.run(1);
  const bb = [...sim.world.query('item', 'board')].map((id) => sim.world.get(id, 'body')).find((b) => b.x > 1000);
  ok(bb.vx > 50, `board keeps momentum ${bb.vx.toFixed(0)}`);
  sim.run(180); ok(bb.resting && bb.vx === 0, 'and rolls to a stop');
  ride(sim, 1300, 640); sim.run(30, { right: true });
  sim.tap({ up: true, jump: true }); ok(!p.riding && p.fsm.state === 'air', 'W + K jumps off');
});
test('board: slopes pull it downhill, flat ground does not', () => {
  const sim = makeSim(L3, calm), p = sim.player;
  ride(sim, 1300, 640); sim.run(60); eq(Math.round(p.body.vx), 0, 'flat: stays put');
  const hill = makeSim(L3, calm);
  ride(hill, 956, 608); // between the piles (a pile in reach outranks the board); the house's hill; the slope at 1024..1143 falls to the right
  hill.run(25, { right: true }); hill.run(50);
  ok(hill.player.body.vx > 60 && hill.player.body.x + hill.player.body.w / 2 > 1040, `rolled down: ${hill.player.body.vx.toFixed(0)}`);
});
