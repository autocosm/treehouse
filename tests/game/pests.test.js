// Tougher pests (Mike, 2026-12-23): each pest's attacks, what the board and a plank do to the coyote,
// acorn showers, the fall that takes a life outright, heart containers that last, and the heart meter.
import { test, eq, ok, near } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { freshSave, recordHeart } from '../../src/game/save.js';
import { createSim } from '../../src/game/sim.js';
import { createHeartMeter, quartersIn } from '../../src/game/ui/heart-meter.js';
import { spawnAcornSpot } from '../../src/game/entities/acorns.js';
import { hurt } from '../../src/game/systems/damage.js';
import { threatens, pestsOf } from '../../src/game/systems/foes.js';
import { spawnBoard } from '../../src/game/entities/board.js';
import { startRide } from '../../src/game/entities/board-ride.js';

const L2 = await loadDefs('level-02'), L4 = await loadDefs('level-04'), L5 = await loadDefs('level-05'), L6 = await loadDefs('level-06'), L7 = await loadDefs('level-07');
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.crow.firstDelay = 1e6; T.wind.pushScale = 0; T.squirrel.throwRange = 0; T.squirrel.chewRate = 0; };
const one = (sim, kind) => sim.world.get([...sim.world.query(kind)][0], kind);
const feet = (b) => b.y + b.h, mid = (b) => b.x + b.w / 2, G = 1344;
/** Level 6 yard, the coyote out and bold at x, Luke at lx. */
function yard({ x = 2300, lx = 2500, ly = G, bold = 0.9, tune } = {}) {
  const sim = makeSim(L6, (T) => { calm(T); T.coyote.stealAt = 2; T.coyote.arriveLight = 2; tune?.(T); });
  sim.acornSpots.length = 0; sim.put(lx, ly); sim.run(3);
  const c = one(sim, 'coyote'); c.out = true; c.brave = bold; c.bold = bold; c.fsm.go('stalk'); c.body.x = x - c.body.w / 2; c.body.y = G - c.body.h;
  return { sim, c };
}

test('the coyote coils before it pounces, and the pounce reaches further than its old lunge', () => {
  const { sim, c } = yard();
  ok(sim.until(() => c.fsm.state === 'crouch', 300), 'coils'); const from = Math.abs(mid(c.body) - mid(sim.player.body));
  ok(from > 60, `from ${Math.round(from)} px`); ok(pestsOf(sim).some((f) => f.c === c && threatens(f)), 'the red ! is up');
  let t = 0; while (c.fsm.state === 'crouch' && t < 120) { sim.run(1); t++; }
  ok(t / 60 >= 0.3, `${(t / 60).toFixed(2)} s to react`); eq(c.fsm.state, 'lunge');
});

test('a bite is a whole heart, three quarters with the hard hat, and floors him', () => {
  for (const hat of [false, true]) {
    const { sim, c } = yard(), p = sim.player; p.armor.hat = hat;
    ok(sim.until(() => c.bites > 0, 600), 'bit'); eq(12 - p.quarters, hat ? 3 : 4);
    ok(p.floorT > 0 && p.stun > 0, 'on his back'); sim.run(70); ok(p.floorT <= 0 && p.stun <= 0, 'and up again');
  }
});

test('stepping aside makes it miss and skid, and a skidding coyote cannot dodge the hammer', () => {
  const { sim, c } = yard({ tune: (T) => { T.coyote.dodge = 1; } });
  ok(sim.until(() => c.fsm.state === 'lunge', 400)); sim.put(mid(c.body) - 40, G);
  ok(sim.until(() => c.fsm.state === 'skid', 90), 'skids'); eq(sim.player.quarters, 12);
  sim.put(mid(c.body) - 30, G); sim.run(1); sim.player.facing = 1; sim.tap({ tool: true });
  eq(c.fsm.state, 'thwacked', 'hit, though it always dodges on its feet');
});

test('it snaps up at Luke just above it', () => {
  const { sim, c } = yard({ x: 2384, lx: 2384, ly: G - 60 }), p = sim.player;
  p.fsm.go('climb'); const hold = () => { p.body.x = 2384 - p.body.w / 2; p.body.y = G - 60 - p.body.h; p.body.vy = 0; };
  let snapped = false; for (let i = 0; i < 200 && !c.bites; i++) { hold(); sim.run(1); snapped ||= c.fsm.state === 'snap'; }
  ok(snapped, 'leapt'); ok(c.bites > 0, 'got his boots'); eq(p.quarters, 8);
});

test('a plank always lands on the coyote and keeps it in its den for longer', () => {
  for (let i = 0; i < 6; i++) {
    const { sim, c } = yard({ x: 2440, tune: (T) => { T.coyote.dodge = 1; } }), p = sim.player;
    p.carry = { kind: 'plank', material: 'pine', weight: 0.4 }; p.facing = -1; c.cool = 9; sim.run(1 + i); sim.tap({ tool: true });
    eq(c.fsm.state, 'thwacked'); eq(c.blow, 'plank'); eq(c.sulk, sim.T.coyote.thwackHide);
  }
});

test('the one-wheel at speed runs the coyote over, losing speed and balance; at a crawl it does not', () => {
  for (const [v, over] of [[320, true], [60, false]]) {
    const { sim, c } = yard({ x: 2560 }), p = sim.player; c.cool = 9;
    let how = null; sim.events.on('thwack', (e) => { how = e.how; });
    startRide(p, 1); p.body.x = 2470; p.body.vx = v; p.facing = 1; p.iFrames = 9;
    for (let i = 0; i < 24 && !how; i++) sim.run(1, over ? { right: true } : {});
    eq(how, over ? 'board' : null, `at ${v} px/s`);
    if (over) { eq(c.fsm.state, 'thwacked'); ok(p.body.vx < v, 'slower'); ok((p.riding?.balance ?? 0) < 1, 'wobbling'); }
  }
});

test("Level 7's coyote hunts by day", () => {
  const sim = makeSim(L7, calm), c = one(sim, 'coyote');
  sim.T.coyote.stealAt = 2; sim.clock.t = 0.5; sim.run(120); ok(sim.values.light > sim.T.coyote.arriveLight, 'daylight'); ok(c.fsm.state !== 'den', c.fsm.state); ok(c.bold >= 0.45, 'bold enough to pounce');
});

test('at night a raccoon clings to his back, scratching and slowing him, until J shakes it off', () => {
  const sim = makeSim(L2, (T) => { calm(T); T.raccoon.aggroRange = 260; }), p = sim.player; sim.acornSpots.length = 0;
  sim.clock.t = 0.9; sim.put(1420, 640); sim.run(3); const c = one(sim, 'raccoon');
  ok(sim.until(() => p.clung, 60 * 20), 'on his back'); const q = p.quarters;
  sim.run(80); ok(p.quarters < q, 'it scratches'); ok(sim.player.mods.speed < 0.75, 'he is slowed');
  sim.tap({ tool: true }); eq(p.clung, null); eq(c.fsm.state, 'thwacked');
});

test('by day a raccoon scratches and runs with his nails; hit it and he gets them back', () => {
  const sim = makeSim(L2, (T) => { calm(T); T.raccoon.aggroRange = 260; }), p = sim.player; sim.acornSpots.length = 0;
  sim.clock.t = 0.4; p.inv.nails = 6; p.armor.hat = true; sim.put(1420, 640); sim.run(3); const c = one(sim, 'raccoon');
  ok(sim.until(() => c.loot, 60 * 20), 'took some'); eq(p.inv.nails, 4); eq(p.quarters, 11, 'a hat is no help against claws');
  c.body.x = p.body.x + 30; p.facing = 1; p.stun = 0; sim.run(1); c.fsm.go('thwacked'); eq(p.inv.nails, 6);
});

test('crows dive along slants, from both sides, and a peck is half a heart', () => {
  const sim = makeSim(L5, (T) => { calm(T); T.crow.firstDelay = 0.5; T.crow.every = 1; T.crow.grabReach = -40; }), p = sim.player;
  sim.acornSpots.length = 0; sim.clock.t = 0.4; const slants = [], sides = new Set();
  sim.events.on('crowDive', ({ x, y, tx, ty }) => { slants.push((Math.atan2(ty - y, Math.abs(tx - x)) * 180) / Math.PI); sides.add(Math.sign(tx - x)); });
  for (let i = 0; i < 60 * 60 && slants.length < 6; i++) { sim.put(1560, 640); sim.run(1); sim.clock.t = 0.4; }
  ok(slants.length >= 6, `${slants.length} dives`); ok(slants.every((a) => a > 25 && a < 75), slants.map(Math.round).join(' '));
  ok(Math.max(...slants) - Math.min(...slants) > 4, 'not all the same'); eq(sides.size, 2, 'from both sides');
  sim.T.crow.grabReach = 12; p.inv.nails = 0; p.inv.tape = 0; const q = p.quarters; let pecked = 0; sim.events.on('hurt', (h) => { if (h.kind === 'peck') pecked = h.quarters; });
  for (let i = 0; i < 60 * 30 && !pecked; i++) { sim.put(1560, 640); sim.run(1); sim.clock.t = 0.4; }
  eq(pecked, 2, 'even with nothing to steal'); ok(p.quarters < q);
});

test('an acorn twig shakes, showers whoever stops under it, then stays bare for a while', () => {
  const sim = makeSim(L2, calm), p = sim.player; sim.acornSpots.length = 0;
  const s = spawnAcornSpot(sim, { type: 'acornSpot', x: 1300, y: 420, w: 60 }); let n = 0, max = 0;
  sim.put(1100, 640); sim.run(60); eq(s.state, 'ready', 'nobody under it');
  sim.put(1300, 640); sim.run(2); eq(s.state, 'shake');
  for (let i = 0; i < 60 * 3; i++) { sim.run(1); max = Math.max(max, sim.acorns.length); if (s.state === 'bare') n = 1; }
  ok(n && max >= 3, `${max} in the air`); ok(p.quarters < 12, 'ouch'); eq(sim.acorns.length, 0, 'all down');
  s.t = s.every; sim.put(1100, 640); sim.run(2); eq(s.state, 'ready', 'grown back');
});

test('an acorn on the hard hat costs a quarter and he keeps his load; a swing bats acorns away', () => {
  const sim = makeSim(L2, calm), p = sim.player; sim.acornSpots.length = 0; sim.put(1300, 640); sim.run(5);
  p.armor.hat = true; p.carry = { kind: 'plank', material: 'pine', weight: 0.4 };
  sim.acorns.push({ x: mid(p.body), y: p.body.y - 30, vx: 0, vy: 200, spin: 0, fell: true }); sim.run(20);
  eq(p.quarters, 11); eq(p.carry?.kind, 'plank'); p.carry = null; p.iFrames = 0; sim.run(60); p.iFrames = 0; p.facing = 1;
  sim.acorns.push({ x: mid(p.body) + 40, y: p.body.y + 20, vx: -100, vy: 0, spin: 0 }); sim.tap({ tool: true }); sim.run(10);
  eq(p.quarters, 11, 'batted away');
});

test('every level from 2 to 7 has acorn twigs over places he works, none in Level 1 or the winter', async () => {
  for (let i = 1; i <= 8; i++) { const def = await readJson(`data/levels/level-0${i}.json`), n = def.objects.filter((o) => o.type === 'acornSpot').length; ok(i === 1 || i === 8 ? n === 0 : n >= 1, `level ${i}: ${n}`); }
});

test('a fall of a whole screen takes a life however many hearts he has; a shorter one costs hearts', () => {
  for (const [drop, dead] of [[340, false], [372, true]]) {
    const sim = makeSim(L6, calm), p = sim.player; sim.acornSpots.length = 0; p.maxQuarters = p.quarters = 32; p.iFrames = 9;
    let splat = 0; sim.events.on('splat', () => splat++);
    sim.put(2950, G - drop); sim.run(90); eq(splat, dead ? 1 : 0, `${drop} px`);
    if (!dead) { eq(p.lives, 3); continue; }
    eq(p.lives, 3, 'he lies there first'); ok(p.koT > 0 && p.locked); sim.run(Math.ceil(sim.T.lives.koTime * 60)); eq(p.lives, 2); eq(p.koT, 0); eq(p.quarters, 32);
  }
});

test('a heart container is his for good: one more heart in every later level, once per level', () => {
  const save = freshSave(); eq(save.hearts.length, 0); recordHeart(save, 'level-04'); recordHeart(save, 'level-04'); eq(save.hearts.length, 1);
  const build = (hearts) => { const s = makeSim(L5, calm); return createSim({ level: s.level, T: s.T, input: s.input, rng: s.rng, strings: s.strings, additions: L5.additions, inherited: [], hearts }); };
  eq(build([]).player.maxQuarters, 12); const p = build(['level-04']).player; eq(p.maxQuarters, 16); eq(p.quarters, 16);
  const take = (sim) => { const q = [...sim.world.query('pickup')].map((e) => sim.world.get(e, 'pickup')).find((k) => k.kind === 'heart'); sim.put(q.x, q.y); sim.run(3); return q; };
  const a = makeSim(L4, calm); let got = null; a.events.on('heartContainer', (e) => { got = e; }); take(a); eq(got?.level, 'level-04'); eq(a.player.maxQuarters, 16);
  const b = makeSim(L4, calm); b.heartsHad = ['level-04']; b.player.maxQuarters = 16; b.player.quarters = 5; ok(take(b).taken); eq(b.player.maxQuarters, 16, 'no second one'); eq(b.player.quarters, 16, 'it still heals');
});

test('the heart meter shows quarters and reacts to a loss, a heal and a new container', () => {
  eq([0, 1, 2].map((i) => quartersIn(7, i)).join(), '4,3,0');
  const sim = makeSim(L2, calm), m = createHeartMeter(sim), p = sim.player; m.update(DT); eq(m.state.lossT, 0);
  hurt(sim, 2, 'hazard', null); m.update(DT); ok(m.state.lossT > 0); near(m.state.from, 12, 0);
  p.quarters = 12; m.update(DT); ok(m.state.gainT > 0); p.maxQuarters = p.quarters = 16; m.update(DT); ok(m.state.newT > 0);
});
