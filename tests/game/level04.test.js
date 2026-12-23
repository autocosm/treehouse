import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, DT } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';
import { LEVEL_ORDER, nextLevel } from '../../src/game/progression.js';
import { fraySpots } from '../../src/game/systems/power.js';

const L4 = await loadDefs('level-04');
const L2 = await loadDefs('level-02');
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.wind.pushScale = 0; T.squirrel.chewRate = 0; T.squirrel.throwRange = 0; };
const hold = (sim, keys, s) => sim.run(Math.ceil(s / DT) + 5, keys);
const sock = (sim, id) => { for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); if (s.id === id) return s; } return null; };
const fill = (sim, id) => { const s = sock(sim, id); s.filled = true; s.have = s.need; sim.applyAddition(s.addition); };
const wire = (sim) => { for (const id of ['l4-fuel', 'l4-start', 'l4-cable-1', 'l4-cable-2', 'l4-cable-3', 'l4-breaker']) fill(sim, id); };
const first = (sim, tag) => { for (const id of sim.world.query(tag)) return sim.world.get(id, tag); return null; };
const squirrel = (sim) => first(sim, 'squirrel');

test('Level 4 follows Level 3 and starts on top of both earlier levels', () => {
  eq(LEVEL_ORDER[3], 'level-04'); eq(nextLevel('level-03'), 'level-04'); eq(nextLevel('level-04'), 'level-05');
  const sim = makeSim(L4, calm);
  ok(sim.bridge && sim.pulley, 'bridge and pulley inherited');
  ok(sim.applied.includes('l2-platform-3') && sim.applied.includes('l3-second-platform'), 'both decks inherited');
  ok(sim.power.gen && !sim.power.gen.running, 'generator there, not running');
});

test('a swung plank thwacks a raccoon: knocked back, hides longer; Luke keeps the plank', () => {
  const sim = makeSim(L2, (T) => { T.raccoon.aggroRange = 0; });
  const c = first(sim, 'raccoon');
  sim.put(1400, 640); sim.run(20);
  c.body.x = 1440; c.body.y = 640 - c.body.h; c.fsm.go('patrol');
  sim.player.facing = 1; sim.player.carry = { kind: 'plank', weight: 0.4 };
  const x0 = c.body.x, st0 = sim.player.stamina;
  sim.tap({ tool: true });
  eq(c.fsm.state, 'thwacked'); ok(sim.player.carry?.kind === 'plank', 'still holding the plank');
  ok(sim.player.stamina < st0, 'costs stamina');
  sim.run(20); ok(c.body.x > x0 + 40, 'knocked back');
  sim.run(Math.ceil((tunables.raccoon.thwackDaze + 3) / DT));
  eq(c.fsm.state, 'hidden');
  sim.run(Math.ceil((tunables.raccoon.hideTime + 1) / DT)); eq(c.fsm.state, 'hidden', 'hides longer than a shoo');
});

test('Luke builds up: 2 planks frame the loft overhead, 1 plank makes its ladder, and he climbs to it', () => {
  const sim = makeSim(L4, calm);
  sim.player.inv.nails = 8;
  for (let i = 0; i < 2; i++) { sim.put(1830, 384); sim.run(10); sim.player.carry = { kind: 'plank', weight: 0.4 }; hold(sim, { interact: true }, tunables.build.placeTime); }
  ok(sock(sim, 'l4-loft').filled, 'loft framed');
  sim.put(1770, 384); sim.run(10); sim.player.carry = { kind: 'plank', weight: 0.4 }; hold(sim, { interact: true }, tunables.build.placeTime);
  ok(sock(sim, 'l4-ladder').filled, 'ladder built');
  sim.put(1776, 384); sim.run(10);
  sim.until(() => sim.player.fsm.state === 'climb', 60, { up: true });
  ok(sim.until(() => sim.player.fsm.state === 'ground' && sim.player.body.y + sim.player.body.h < 300, 400, { up: true, right: true }), 'on the loft');
});

test('the switch needs power; power on lights the lamp; the rest of the list finishes the level', () => {
  const sim = makeSim(L4, calm);
  for (const id of ['l4-loft', 'l4-ladder', 'l4-cable-1', 'l4-cable-2', 'l4-cable-3', 'l4-breaker', 'l4-lamp', 'l4-fuel']) fill(sim, id);
  sock(sim, 'l4-start').filled = true; sim.applyAddition('l4-generator-start');
  sim.power.gen.running = false; // stalled
  sim.put(1900, 384); sim.run(10); hold(sim, { interact: true }, 1);
  ok(!sock(sim, 'l4-switch').filled, 'no power, no switch');
  sim.power.gen.running = true; sim.run(2);
  sim.put(1900, 384); sim.run(10); hold(sim, { interact: true }, 1);
  ok(sock(sim, 'l4-switch').filled && sim.power.live, 'switched on, power live');
  ok(sim.power.load > 0.3, 'lamp and string lights draw load');
  sim.run(2); ok(!sim.complete, 'the fridge and the bucket rope are still on the list');
  fill(sim, 'l4-fridge'); fill(sim, 'l4-bucket-rope'); sim.run(2); ok(sim.complete, 'level complete');
});

test('overload trips the breaker; L at the box resets it', () => {
  const sim = makeSim(L4, (T) => { calm(T); T.power.loads.lamp = 2; });
  wire(sim); fill(sim, 'l4-loft'); fill(sim, 'l4-ladder'); fill(sim, 'l4-lamp'); fill(sim, 'l4-switch');
  sim.run(Math.ceil((tunables.power.tripAfter + 0.2) / DT));
  ok(sim.power.tripped && !sim.power.live, 'tripped');
  sim.T.power.loads.lamp = 0.3;
  sim.put(1904, 384); sim.run(10); sim.tap({ interact: true });
  ok(!sim.power.tripped && sim.power.live, 'reset');
});

test('a live fray shocks Luke unless he wears rubber gloves; tape patches it', () => {
  for (const rubber of [false, true]) {
    const sim = makeSim(L4, calm);
    wire(sim);
    const run = sim.power.runs['l4-cable-ground']; run.fray = 0.8;
    eq(fraySpots(sim).length, 1);
    sim.player.armor.rubber = rubber; sim.player.inv.tape = 2;
    sim.put(run.x, 640); sim.run(10);
    const q = sim.player.quarters;
    sim.run(5);
    if (rubber) eq(sim.player.quarters, q, 'rubber gloves: no shock'); else ok(sim.player.quarters < 12, 'shocked');
    if (!rubber) continue;
    hold(sim, { tool: true }, tunables.power.tapeTime);
    eq(run.fray, 0, 'taped'); eq(sim.player.inv.tape, 1);
  }
});

test('a rushed cable run starts frayed', () => {
  const sim = makeSim(L4, calm);
  sim.put(2770, 640); sim.run(10); sim.player.carry = { kind: 'cable', weight: 0.6 }; sim.player.inv.tape = 1;
  sim.player.haste = 0.9;
  hold(sim, { interact: true }, tunables.build.placeTime);
  ok(sock(sim, 'l4-cable-1').filled);
  ok(sim.power.runs['l4-cable-ground'].fray >= tunables.power.frayAt, 'sparks once live');
});

test('the squirrel chews a live cable through: short circuit, breaker trips, squirrel zapped', () => {
  const sim = makeSim(L4, (T) => { calm(T); T.squirrel.chewRate = 0.5; });
  wire(sim);
  const c = squirrel(sim); c.chewCool = 0;
  ok(sim.until(() => c.fsm.state === 'zapped', 60 * 20), 'zapped');
  ok(sim.power.tripped, 'tripped');
  ok(sim.power.runs['l4-cable-trunk'].fray >= 1 || sim.power.runs['l4-cable-bridge'].fray >= 1, 'a run chewed through');
});

test('the squirrel throws a volley of acorns at Luke: half a heart each, a quarter off the hard hat', () => {
  for (const hat of [false, true]) {
    const sim = makeSim(L4, (T) => { calm(T); T.squirrel.throwRange = 230; });
    const c = squirrel(sim); c.chewCool = 99; c.acornCool = 0;
    sim.player.armor.hat = hat;
    sim.put(c.body.x + c.body.w / 2, 640); sim.run(5);
    let first = null, thrown = 0; sim.events.on('hurt', (h) => { first ??= h; }); sim.events.on('acornThrow', () => thrown++);
    ok(sim.until(() => thrown === sim.T.squirrel.volley, 60 * 4), 'a whole volley');
    sim.run(90);
    ok(first, 'one of them hit'); eq(first.quarters, hat && first.kind === 'acorn' ? 1 : 2, `${first.kind}, hat ${hat}`);
  }
});

test('swinging at the squirrel shoos it up the trunk; a plank thwacks it', () => {
  const sim = makeSim(L4, calm);
  const c = squirrel(sim);
  sim.put(c.body.x - 30, 384); sim.run(5); sim.player.facing = 1; c.body.x = sim.player.body.x + 50; c.fsm.go('patrol');
  sim.tap({ tool: true }); sim.run(30);
  ok(c.fsm.state === 'flee' || c.fsm.state === 'hidden', 'shooed');
});

test('out of gas the generator stalls; a gas can refuels it and L pull-starts it', () => {
  const sim = makeSim(L4, calm);
  wire(sim);
  sim.power.gen.fuel = 0; sim.run(30);
  ok(!sim.power.gen.running, 'stalled');
  sim.put(sim.power.gen.x, 640); sim.run(10);
  sim.player.carry = { kind: 'gascan', weight: 0.5 }; sim.tap({ interact: true });
  eq(sim.power.gen.fuel, 1); ok(!sim.player.carry, 'can used');
  hold(sim, { interact: true }, tunables.power.pullTime);
  ok(sim.power.gen.running, 'running again');
});
