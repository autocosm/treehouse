// M13: live limbs (flex, crack, brace, prune, falling branches), grip from leaf litter, altitude,
// and the camera's vertical look. Uses the limb room (tools/levels/limbroom.py).
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, DT } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';
import { createFlex, stepFlex } from '../../src/engine/world/flex.js';
import { createCamera } from '../../src/engine/render/camera.js';
import { lookBias } from '../../src/game/systems/look.js';
import { gripFor } from '../../src/game/systems/grip.js';
import { dropLimb } from '../../src/game/entities/limb.js';

const LR = await loadDefs('limb-room');
const limbOf = (sim, id) => sim.limbs.find((l) => l.id === id);
const feet = (p) => ({ x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h });
const params = { give: 14, settle: 6, swayAmp: 0, swayRate: 1, wearRate: 1 };
const L = tunables.limb;

test('flex (engine): a load near the tip dips it more than one near the root; overload wears it until it breaks', () => {
  const f = createFlex({ x0: 0, y0: 100, x1: 200, y1: 100, capacity: 1, stiffness: 1 });
  eq(f.heightAt(100), 100, 'straight when unloaded'); eq(f.heightAt(300), null, 'nothing past the tip');
  for (let i = 0; i < 120; i++) stepFlex(f, [{ x: 40, w: 0.5 }], 0, i * DT, DT, params);
  const near = f.dip;
  for (let i = 0; i < 120; i++) stepFlex(f, [{ x: 190, w: 0.5 }], 0, i * DT, DT, params);
  ok(f.dip > near * 2, `tip dips more (${near.toFixed(1)} -> ${f.dip.toFixed(1)})`);
  ok(f.heightAt(190) > 100, 'the walk line sags'); eq(f.integrity, 1, 'under capacity: no wear');
  let broke = false;
  for (let i = 0; i < 600 && !broke; i++) broke = stepFlex(f, [{ x: 200, w: 2 }], 0, i * DT, DT, params);
  ok(broke && f.broken && f.heightAt(100) === null, 'overloaded: breaks and stops being a surface');
});

test('the limb room spawns its live limbs as surfaces; a dormant limb is art only', () => {
  const sim = makeSim(LR);
  eq(sim.limbs.map((l) => l.state).join(), 'active,active,dead');
  ok(sim.level.ramps.includes(limbOf(sim, 'limb-a').flex), 'limb-a is a walkable surface');
});

test('Luke stands on limb-a and it dips under him, more with a plank in hand', () => {
  const sim = makeSim(LR), a = limbOf(sim, 'limb-a');
  sim.put(1300, 1100); ok(sim.until(() => sim.player.ramp === a.flex, 120), 'landed on the limb');
  sim.run(90); const bare = a.flex.dip; ok(bare > 0.5, `dips ${bare.toFixed(1)} px`);
  sim.player.carry = { kind: 'plank', weight: 0.4 }; sim.run(90);
  ok(a.flex.dip > bare, `more with a plank (${a.flex.dip.toFixed(1)})`);
  ok(Math.abs(feet(sim.player).y - a.flex.heightAt(feet(sim.player).x)) < 2, 'his feet ride the bent line');
});

test('an overloaded limb creaks, then cracks: it falls as a branch and Luke drops', () => {
  const sim = makeSim(LR, (T) => { T.limb.wearRate = 6; }), b = limbOf(sim, 'limb-b'), said = [];
  sim.events.on('limbCreak', () => said.push('creak')); sim.events.on('limbDown', (e) => said.push(e.why));
  sim.put(1380, 800); ok(sim.until(() => sim.player.ramp === b.flex, 120), 'on limb-b');
  sim.player.carry = { kind: 'beam', weight: 1 };
  ok(sim.until(() => b.flex.broken, 60 * 20), 'cracked');
  eq(said.join(), 'creak,crack'); ok(sim.branches.length === 1, 'a branch falls');
  ok(!sim.level.ramps.includes(b.flex), 'no longer a surface');
  ok(sim.until(() => sim.player.onGround && sim.player.ramp !== b.flex, 240), 'Luke fell off it');
});

test('a dead limb cracks under Luke alone near its tip', () => {
  const sim = makeSim(LR), c = limbOf(sim, 'limb-c');
  ok(c.flex.capacity < limbOf(sim, 'limb-b').flex.capacity, 'weaker than a live limb of its size');
  sim.put(1340, 480); ok(sim.until(() => sim.player.ramp === c.flex, 120), 'on the dead limb');
  ok(sim.until(() => c.flex.broken, 60 * 30), 'cracked');
});

test('the brace addition stiffens and strengthens limb-b and stops its wear', () => {
  const sim = makeSim(LR), b = limbOf(sim, 'limb-b'), cap = b.flex.capacity;
  sim.applyAddition('lr-limb-brace');
  eq(b.state, 'braced'); ok(b.flex.capacity >= cap * L.braceMult - 1e-9, 'stronger'); eq(b.wear, 0);
  sim.put(1380, 800); sim.until(() => sim.player.ramp === b.flex, 120);
  sim.player.carry = { kind: 'beam', weight: 1 }; sim.run(60 * 5);
  ok(!b.flex.broken && b.flex.integrity === 1, 'holds a beam with no wear');
});

test('pruning: hold J at a marked limb root with empty hands; a falling branch hurts whoever is under it', () => {
  const sim = makeSim(LR), c = limbOf(sim, 'limb-c');
  sim.put(1010, 512); sim.run(10);
  sim.run(Math.ceil(L.pruneTime / DT) + 10, { tool: true });
  ok(c.flex.broken, 'cut'); eq(sim.branches.length, 1);
  const under = makeSim(LR), q = under.player;
  under.put(1215, 1344); under.run(10); const hearts = q.quarters;
  dropLimb(under, limbOf(under, 'limb-a'), 'crack'); // nothing between limb-a and the ground
  ok(under.until(() => under.branches[0]?.landed, 240), 'the branch lands');
  eq(q.quarters, hearts - tunables.damage.branch, 'hurt once');
  under.run(Math.ceil(L.branchLinger / DT) + 5); eq(under.branches.length, 0, 'and clears away');
});

test('grip: leaf litter makes Luke slide further when he stops; a swing sweeps it', () => {
  const stop = (amount) => {
    const sim = makeSim(LR); sim.litter[0].amount = amount;
    sim.put(1100, 1344); sim.run(5); sim.run(40, { right: true }); const x = sim.player.body.x; sim.run(40);
    return { d: sim.player.body.x - x, sim };
  };
  const clean = stop(0), slick = stop(0.8);
  ok(slick.d > clean.d * 1.5, `slides further (${clean.d.toFixed(1)} -> ${slick.d.toFixed(1)} px)`);
  ok(slick.sim.values.grip < 0.5 && clean.sim.values.grip === 1, 'grip value');
  eq(gripFor(tunables, 0), 1);
  const sim = slick.sim, before = sim.litter[0].amount;
  sim.run(Math.ceil(tunables.swing.cooldown / DT) + 2); sim.tap({ tool: true }); sim.run(30);
  ok(sim.litter[0].amount < before, `swept (${before} -> ${sim.litter[0].amount.toFixed(2)})`);
});

test('grip: a beam can slip out of his hands moving fast on slick footing', () => {
  const sim = makeSim(LR, (T) => { T.grip.slipRate = 400; }); sim.litter[0].amount = 1;
  sim.put(1050, 1344); sim.run(5); sim.player.carry = { kind: 'beam', weight: 1 };
  let slipped = false; sim.events.on('slip', () => { slipped = true; });
  sim.run(60, { right: true, run: true });
  ok(slipped && !sim.player.carry, 'dropped the beam');
});

test('altitude rises with height and adds wind exposure; the camera looks up a ladder and down when S is held', () => {
  const sim = makeSim(LR), p = sim.player;
  sim.put(600, 1344); sim.run(10); const low = sim.values.altitude ?? 0;
  sim.put(1260, 192); sim.run(10); ok(sim.values.altitude > low + 0.5, `altitude ${low} -> ${sim.values.altitude.toFixed(2)}`);
  const C = tunables.camera;
  sim.put(1008, 1344); sim.run(5); sim.run(10, { up: true }); eq(p.fsm.state, 'climb');
  eq(lookBias(sim), -C.lookUp, 'climbing: look up');
  sim.put(600, 1344); sim.run(5); sim.input.setScript({ down: true }); sim.input.sample(DT); eq(lookBias(sim), C.lookDown, 'S held: look down');
  const cam = createCamera({ w: 640, h: 360 }, { x: 0, y: 0, w: 1920, h: 1408 });
  cam.snapTo(600, 1000); const y0 = cam.y;
  for (let i = 0; i < 120; i++) cam.follow({ x: 600, y: 1000, lookY: -C.lookUp }, C, DT);
  ok(cam.y < y0 - (C.lookUp - C.deadzoneY) + 2, `the frame rises (${y0} -> ${cam.y.toFixed(0)})`);
});
