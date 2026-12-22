// M12: loads and stations. Load weights, the stacked crate (capacity, hoist speed, rope wear, spills),
// the lumber rack (platform load, raccoons at night), the portable toolbox on a workbench, the tool
// bucket. Done when: 3 planks go up in one trip, get racked, the toolbox goes up and restocks at height.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, DT } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';
import { stackWeight, restockPoints } from '../../src/game/systems/loads.js';

const L3 = await loadDefs('level-03'), L4 = await loadDefs('level-04');
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.wind.pushScale = 0; };
const hold = (sim, keys, s) => sim.run(Math.ceil(s / DT) + 5, keys);
const give = (sim, kind) => { sim.player.carry = { kind, weight: tunables.materials[kind], home: null }; };
const CRATE_X = 2540, TOP = 384, GY = 640;
function setup(tune = calm) {
  const sim = makeSim(L3, tune);
  for (const id of ['l3-pulley', 'l3-second-platform']) sim.applyAddition(id);
  for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); if (sim.applied.includes(s.addition)) { s.filled = true; s.have = s.need; } }
  return sim;
}
const hoist = (sim) => { sim.put(CRATE_X - 12, TOP); sim.run(10); return sim.until(() => sim.pulley.y <= sim.pulley.top + 0.5, 60 * 20, { interact: true }); };
const load = (sim, kind) => { sim.put(CRATE_X, GY); sim.run(5); give(sim, kind); sim.tap({ interact: true }); };

test('load weights: planks 1, beams 3, the toolbox 3; the crate holds 3', () => {
  const T = tunables;
  eq(T.load.weight.plank, 1); eq(T.load.weight.beam, 3); eq(T.load.weight.toolbox, 3); eq(T.load.crateCapacity, 3);
  eq(stackWeight(T, [{ kind: 'plank' }, { kind: 'beam' }]), 4);
});

test('the crate stacks 3 planks, refuses a 4th, and S + L unloads the top one', () => {
  const sim = setup();
  for (let i = 0; i < 3; i++) load(sim, 'plank');
  eq(sim.pulley.stack.length, 3, 'three planks in');
  load(sim, 'plank');
  eq(sim.pulley.stack.length, 3, 'a 4th does not fit');
  sim.player.carry = null; sim.run(2);
  sim.tap({ interact: true, down: true });
  eq(sim.player.carry?.kind, 'plank'); eq(sim.pulley.stack.length, 2);
});

test('a heavier load hoists slower and wears the pulley rope; one beam hoists as before', () => {
  const time = (kinds) => {
    const sim = setup();
    for (const k of kinds) load(sim, k);
    sim.player.carry = null; sim.put(CRATE_X - 12, TOP); sim.run(10);
    let f = 0; for (; f < 60 * 30 && sim.pulley.y > sim.pulley.top + 0.5; f++) { sim.player.stamina = 1; sim.run(1, { interact: true }); }
    return { f, integrity: sim.structure.get('l3-pulley').integrity };
  };
  const one = time(['plank']), three = time(['plank', 'plank', 'plank']), beam = time(['beam']);
  ok(three.f > one.f, `3 planks ${three.f} frames, 1 plank ${one.f}`);
  eq(beam.f, three.f, 'a beam weighs as much as 3 planks');
  const T = tunables.pulley, expect = Math.ceil((GY - TOP) / (T.hoistSpeed * (1 + T.strengthBonus * 0)) / DT);
  ok(Math.abs(beam.f - expect) <= 3, `one beam: ${beam.f} frames, M5 speed ~${expect}`);
  ok(three.integrity < one.integrity && one.integrity < 1, `rope wear ${one.integrity.toFixed(4)} -> ${three.integrity.toFixed(4)}`);
});

test('a rushed load can slip out of the crate halfway up', () => {
  const sim = setup((T) => { calm(T); T.load.spillChance = 10; });
  sim.put(CRATE_X, GY); sim.run(5); give(sim, 'plank'); sim.player.haste = 0.9; sim.tap({ interact: true });
  ok(sim.pulley.stack[0].loose, 'loose');
  let spilled = false; sim.events.on('spill', () => { spilled = true; });
  hoist(sim);
  ok(spilled && sim.pulley.stack.length === 0, 'it slipped out');
});

test('wind swings a loaded crate', () => {
  const sim = setup();
  load(sim, 'beam');
  sim.values.wind = 1; let max = 0;
  for (let i = 0; i < 120; i++) { sim.run(1); sim.values.wind = 1; max = Math.max(max, Math.abs(sim.pulley.sway)); }
  ok(max > 1, `sway ${max.toFixed(2)} px`);
});

test('the rack holds up to 6, loads its platform, and raccoons knock items off at night', () => {
  const sim = setup();
  sim.applyAddition('l3-lumber-rack');
  const r = sim.racks[0];
  ok(r, 'rack built');
  for (let i = 0; i < 7; i++) { sim.put(r.x + r.w / 2, TOP); sim.run(3); give(sim, 'plank'); sim.tap({ interact: true }); }
  eq(r.items.length, 6, 'six fit');
  sim.player.carry = null; sim.put(2300, GY); sim.run(2);
  ok(r.load > 0 && sim.structure.get('l3-second-platform').extra >= r.load - 1e-9, `platform carries ${r.load.toFixed(2)}`);
  // night: a raccoon under the rack
  sim.clock.t = 0.88; // 9 PM: dark, before lights out
  let knocks = 0; sim.events.on('rackKnock', () => knocks++);
  for (let i = 0; i < Math.ceil(tunables.rack.knockEvery / DT) + 30; i++) { // a raccoon prowling under the rack
    for (const e of sim.world.query('raccoon')) { const c = sim.world.get(e, 'raccoon'); c.body.x = r.x; if (c.fsm.state === 'hidden') c.fsm.go('patrol'); }
    sim.run(1);
  }
  ok(knocks >= 1 && r.items.length < 6, `knocked ${knocks}`);
});

test('done when: 3 planks up in one trip, racked; the toolbox goes up in the crate and restocks at height', () => {
  const sim = setup(), p = sim.player;
  sim.applyAddition('l3-lumber-rack');
  for (let i = 0; i < 3; i++) load(sim, 'plank');
  p.carry = null;
  ok(hoist(sim), 'one trip up');
  const r = sim.racks[0];
  for (let i = 0; i < 3; i++) {
    sim.put(CRATE_X - 12, TOP); sim.run(3); sim.tap({ interact: true }); eq(p.carry?.kind, 'plank', `plank ${i + 1} out of the crate`);
    sim.put(r.x + r.w / 2, TOP); sim.run(3); sim.tap({ interact: true });
  }
  eq(r.items.length, 3, 'racked');
  sim.run(200); // the empty crate lowers itself
  // the toolbox at the second oak: S + L carries it; too heavy for the ladder and the board
  sim.put(2175, GY); sim.run(5); sim.tap({ interact: true, down: true });
  eq(p.carry?.kind, 'toolbox'); sim.run(1); ok(!p.canClimb, 'no ladders with the toolbox');
  ok(!restockPoints(sim).some((q) => Math.abs(q.x - 2175) < 30), 'no restock where it was');
  sim.put(CRATE_X, GY); sim.run(5); sim.tap({ interact: true }); eq(sim.pulley.stack[0]?.kind, 'toolbox', 'in the crate');
  ok(hoist(sim), 'hoisted');
  sim.put(CRATE_X - 12, TOP); sim.run(3); sim.tap({ interact: true }); eq(p.carry?.kind, 'toolbox');
  sim.put(2456 - 4, TOP); sim.run(5); hold(sim, { interact: true }, tunables.build.placeTime);
  ok(sim.applied.includes('l3-workbench'), 'set up on the workbench');
  p.inv.nails = 0; sim.put(2485, TOP); sim.run(5); sim.tap({ interact: true });
  eq(p.inv.nails, tunables.supplies.nailsMax, 'restocked at height');
});

test('a toolbox set back down where it was is a restock point again', () => {
  const sim = setup(), p = sim.player;
  sim.put(2175, GY); sim.run(5); sim.tap({ interact: true, down: true }); eq(p.carry?.kind, 'toolbox');
  sim.run(5); sim.tap({ interact: true });
  ok(!p.carry && restockPoints(sim).some((q) => Math.abs(q.x - 2175) < 30), 'back on its spot');
});

test('a toolbox set down anywhere restocks with L, and only S + L lifts it again (Mike, 2026-12-22)', () => {
  const sim = setup(), p = sim.player;
  sim.put(2175, GY); sim.run(5); sim.tap({ interact: true, down: true }); eq(p.carry?.kind, 'toolbox');
  sim.put(2280, GY); sim.run(5); sim.tap({ interact: true }); eq(p.carry, null, 'set down');
  ok(restockPoints(sim).some((q) => Math.abs(q.x - 2300) < 40), 'a restock point where it stands');
  p.inv.nails = 0; sim.put(2300, GY); sim.run(5); sim.tap({ interact: true });
  eq(p.carry, null, 'L does not lift it'); eq(p.inv.nails, tunables.supplies.nailsMax, 'L restocks');
  for (let i = 0; i < 3; i++) { p.inv.nails = 0; sim.tap({ interact: true }); eq(p.inv.nails, tunables.supplies.nailsMax, 'again and again: nails never run out'); }
  sim.tap({ interact: true, down: true }); eq(p.carry?.kind, 'toolbox', 'S + L lifts it');
});

test('the tool bucket: fill at the toolbox, hang it, haul it up, restock up top until empty', () => {
  const sim = makeSim(L4, calm), p = sim.player;
  p.inv.rope = 4; sim.applyAddition('l4-bucket-rope');
  const b = sim.bucket; ok(b, 'rope tied');
  sim.put(1277, GY); sim.run(5); sim.tap({ interact: true }); eq(p.carry?.kind, 'bucket', 'took the bucket');
  sim.put(1235, GY); sim.run(5); sim.tap({ interact: true }); eq(p.carry.nails, tunables.bucket.nails, 'filled');
  sim.put(b.x, GY); sim.run(5); sim.tap({ interact: true }); ok(b.hung && !p.carry, 'hung');
  sim.put(b.x - 10, 384); sim.run(5);
  ok(sim.until(() => b.y <= b.top, 60 * 10, { interact: true }), 'hauled up');
  p.inv.nails = 0; sim.run(2); sim.tap({ interact: true });
  eq(p.inv.nails, tunables.bucket.nails, 'restocked from the bucket'); eq(b.nails, 0);
  sim.run(200); eq(b.y, b.ground, 'the empty bucket lowers itself');
});
