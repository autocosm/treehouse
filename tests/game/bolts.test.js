// Lag bolts (Mike, 2026-12-23): found once per save, S + J drives one into the piece underfoot, a
// bolted piece never wears, the bolt comes back if the piece is brought down by what holds it up.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson } from './helpers.js';
import { boltsInHand, driveBolt } from '../../src/game/systems/bolts.js';
import { freshSave, migrate, newGame, recordBolt } from '../../src/game/save.js';
import { LEVEL_ORDER } from '../../src/game/progression.js';

const L2 = await loadDefs('level-02'), L3 = await loadDefs('level-03');
const HOLD = { down: true, tool: true };
const pickups = (sim) => [...sim.world.query('pickup')].map((e) => sim.world.get(e, 'pickup')).filter((q) => q.kind === 'bolt');
/** Luke on the first Ground Work platform with `n` bolts and no pests about. */
function onPlatform(n = 1) {
  const sim = makeSim(L2, null, null);
  for (const kind of ['raccoon', 'squirrel']) for (const e of [...sim.world.query(kind)]) sim.world.despawn(e);
  sim.applyAddition('l2-platform-1');
  for (let i = 0; i < n; i++) sim.bolts.found.add(`t${i}`);
  sim.put(1800, 384); sim.run(20);
  return sim;
}

test('every level has a lag bolt, each with its own id, standing on something', async () => {
  const ids = [];
  for (const id of LEVEL_ORDER) {
    const own = (await readJson(`data/levels/${id}.json`)).objects.filter((o) => o.type === 'pickup' && o.kind === 'bolt');
    ok(own.length > 0, `${id} has one`); ids.push(...own.map((o) => o.id));
  }
  ok(ids.every(Boolean)); eq(new Set(ids).size, ids.length);
});

test('a bolt is walked over once: it goes in the pocket, and a save that has it does not see it again', () => {
  const sim = makeSim(L2), q = pickups(sim)[0], found = [];
  sim.events.on('boltFound', ({ id }) => found.push(id));
  sim.put(q.x, q.y); sim.run(5);
  eq(found, [q.id]); eq(boltsInHand(sim), 1);
  const again = makeSim(L2, null, null, { bolts: { found, set: [] } });
  ok(!pickups(again).some((b) => b.id === q.id), 'gone'); eq(boltsInHand(again), 1);
});

test('holding S + J bolts the piece underfoot and mends it; a tap is still a swing', () => {
  const sim = onPlatform(), n = sim.structure.get('l2-platform-1');
  let swings = 0; sim.events.on('swing', () => swings++);
  n.integrity = 0.8;
  sim.run(4, HOLD); sim.run(20, { down: true });
  ok(!n.fixed && swings === 1, `tap: fixed ${n.fixed}, swings ${swings}`);
  n.integrity = 0.5; // a weak spot now: S + J still bolts it rather than patching
  ok(sim.until(() => n.fixed, 60 * 3, HOLD), 'bolted');
  eq(n.integrity, 1); eq(boltsInHand(sim), 0); ok(!sim.player.locked);
  sim.run(60 * 2, HOLD); eq([...sim.bolts.set], ['l2-platform-1']);
});

test('letting go early keeps the bolt; without one S + J does nothing special', () => {
  const sim = onPlatform();
  sim.run(40, HOLD); ok(sim.player.repairing?.bolt, 'started'); sim.run(5);
  eq(boltsInHand(sim), 1); ok(!sim.player.repairing && !sim.player.locked);
  const none = onPlatform(0); none.run(60, HOLD); ok(!none.player.repairing);
});

test('a bolted piece never wears, whatever gnaws or loads it; an unbolted one does', () => {
  const wear = (bolted) => {
    const sim = onPlatform(), n = sim.structure.get('l2-platform-1');
    if (bolted) ok(driveBolt(sim, n.id));
    n.capacity = 1; (sim.wear[n.id] ??= {}).gnaw = 0.05; // overloaded and gnawed
    sim.run(120); return n.integrity;
  };
  eq(wear(true), 1); ok(wear(false) < 0.95);
});

test('a bolted flight keeps Luke in place while he works, though S walks him down stairs', () => {
  const sim = makeSim(L3); sim.bolts.found.add('t');
  const r = sim.level.ramps.find((q) => q.kind === 'stair'), x = (r.x0 + r.x1) / 2, y = (r.y0 + r.y1) / 2;
  sim.put(x, y - 4); sim.player.ramp = r; sim.player.fsm.go('ramp'); sim.run(3);
  ok(sim.until(() => sim.player.repairing?.bolt, 40, HOLD), 'started');
  sim.run(2, HOLD); const at = sim.player.body.x; sim.run(30, HOLD);
  ok(Math.abs(sim.player.body.x - at) < 1, 'stays put');
});

test('when its support falls a bolted piece falls too and the bolt comes back', () => {
  const sim = onPlatform(), back = []; sim.applyAddition('l2-platform-2');
  sim.events.on('boltBack', ({ id }) => back.push(id));
  ok(driveBolt(sim, 'l2-platform-2'));
  sim.events.emit('structure:collapse', { id: 'l2-platform-1' });
  ok(!sim.structure.has('l2-platform-2')); eq(back, ['l2-platform-2']); eq(boltsInHand(sim), 1);
});

test('a bolted piece is still bolted in the next level, and when it is built again', () => {
  const bolts = { found: ['a', 'b'], set: ['l2-platform-1', 'l3-second-platform'] };
  const sim = makeSim(L3, null, null, { bolts });
  ok(sim.structure.get('l2-platform-1').fixed, 'inherited');
  sim.applyAddition('l3-second-platform', 0.6); ok(sim.structure.get('l3-second-platform').fixed, 'rebuilt');
  eq(boltsInHand(sim), 0);
});

test('save: bolts are recorded and come back out; old saves get an empty list; a new game forgets them', () => {
  const s = freshSave();
  recordBolt(s, 'found', 'bolt-1a'); recordBolt(s, 'found', 'bolt-1a'); recordBolt(s, 'set', 'l1-top-deck');
  eq(s.bolts, { found: ['bolt-1a'], set: ['l1-top-deck'] });
  recordBolt(s, 'back', 'l1-top-deck'); eq(s.bolts.set, []);
  const old = freshSave(); delete old.bolts; eq(migrate(old).bolts, { found: [], set: [] });
  eq(newGame(s).bolts, { found: [], set: [] });
});
