// M19: Level 10 (Sound Check). The same map with a workshop and a drum loft under the second platform: the
// framing order, the chain hoist's stop at the loft, the lag bolt out of a beam, the neighbor in the yard
// (nap kept, nap broken, the generator switched off, lemonade), loud and quiet ways to move, the cymbals,
// the drums (song, muffling, pests, shaking decks), the crow and the squirrel, and all ten levels in a row.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { LEVEL_ORDER, nextLevel } from '../../src/game/progression.js';
import { freshSave, migrate, recordHeart, recordLevel } from '../../src/game/save.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { boltsInHand, driveBolt } from '../../src/game/systems/bolts.js';
import { spawnItem } from '../../src/game/entities/material.js';
import { objectiveLines } from '../../src/game/systems/objectives.js';
import { yardAsleep } from '../../src/game/entities/neighbor-yard.js';
import { muffle } from '../../src/game/entities/drums.js';

const L10 = await loadDefs('level-10'), L9 = await readJson('data/levels/level-09.json');
const defs = {}, demos = {};
for (const id of LEVEL_ORDER) { defs[id] = await loadDefs(id); demos[id] = await readJson(`data/demo/${id}.json`); }
const GROUND = 1344, LOFT = 1216, TOP = 1088, SEAT = 2426, HOIST = 2540;
const ROOMS = ['l10-posts', 'l10-beam', 'l10-joists', 'l10-floor', 'l10-walls'], WIRED = [...ROOMS, 'l10-cable', 'l10-light'];
const KIT = ['l10-kick', 'l10-toms', 'l10-cymbals'], QUIET = ['l10-quilts', 'l10-mattress'];
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.squirrel.aggroRange = 0; T.squirrel.throwRange = 0; T.squirrel.chewRate = 0; T.coyote.aggroRange = 0; T.wind.pushScale = 0; T.acorn.margin = -1e6; };
const socket = (sim, id) => [...sim.world.query('socket')].map((e) => sim.world.get(e, 'socket')).find((s) => s.id === id);
const build = (sim, ids) => { for (const id of ids) { const s = socket(sim, id); s.filled = true; s.have = s.need; sim.applyAddition(id); } };
const count = (sim, name) => { const c = { n: 0 }; sim.events.on(name, () => c.n++); return c; };
const feet = (sim) => sim.player.body.y + sim.player.body.h;
/** A sim with these built, Luke standing at (x, y), at `hour`. */
function at(ids, x, y, hour = 10, tune = calm) { const sim = makeSim(L10, tune); build(sim, ids); sim.clock.t = hour / 24; sim.put(x, y); sim.run(20); return sim; }
const yard = (sim) => sim.neighbor.yard;

test('Level 10 follows Level 9 on the same map (not a tile wider or taller); two rooms go up in Luke\'s order', () => {
  eq(nextLevel('level-09'), 'level-10');
  const sim = makeSim(L10, calm);
  eq([sim.level.map.width, sim.level.map.height], [L9.width, L9.height]);
  ok(sim.applied.includes('l9-motor') && sim.applied.includes('l9-walls'), 'Levels 1-9 inherited');
  for (let i = 1; i < ROOMS.length; i++) ok(socket(sim, ROOMS[i]).requires.includes(ROOMS[i - 1]), `${ROOMS[i]} after ${ROOMS[i - 1]}`);
  eq(socket(sim, 'l10-soundcheck').requires, [...KIT, 'l10-light']);
  let failed = 0; sim.events.on('objectiveFailed', () => failed++); sim.run(600); eq(failed, 0, 'no false shortfall');
});

test('the chain hoist takes the crate pulley\'s place and stops at the loft: the kick drum, too heavy for a ladder, gets out there', () => {
  const sim = at([...ROOMS, 'l10-hoist'], HOIST - 14, GROUND); ok(sim.pulley.chain); eq(sim.pulley.node, 'l10-hoist');
  ok(sim.T.materials.kick > sim.T.carry.ladderMaxWeight); eq(sim.pulley.capacity, sim.T.chain.capacity);
  sim.player.carry = { kind: 'kick', weight: sim.T.materials.kick }; sim.tap({ interact: true }); eq(sim.pulley.stack.length, 1);
  sim.put(HOIST - 14, LOFT); sim.run(20); eq(feet(sim), LOFT);
  ok(sim.until(() => sim.pulley.y <= LOFT, 60 * 10, { interact: true })); sim.run(30, { interact: true }); eq(sim.pulley.y, LOFT, 'it stops level');
  sim.run(2); sim.tap({ interact: true }); eq(sim.player.carry?.kind, 'kick');
  sim.pulley.stack.push({ kind: 'beam' }); sim.player.carry = null; sim.put(HOIST - 14, TOP); sim.run(20); ok(sim.until(() => sim.pulley.y <= TOP + 0.5, 60 * 10, { interact: true }), 'all the way up');
  sim.run(2); sim.put(HOIST - 14, LOFT); sim.run(20); ok(sim.until(() => sim.pulley.y >= LOFT, 60 * 10, { interact: true }), 'and let down from above'); sim.run(20, { interact: true }); eq(sim.pulley.y, LOFT);
});

test('if the chain hoist comes down, the old crate is back', () => {
  const sim = at([...ROOMS, 'l10-hoist'], 700, 1312); sim.pulley.stack.push({ kind: 'toms' });
  sim.structure.get('l10-hoist').integrity = 0.001; (sim.wear['l10-hoist'] ??= {}).test = 5; sim.run(5);
  ok(sim.pulley && !sim.pulley.chain, 'the crate'); eq(sim.pulley.node, 'l3-pulley'); eq(socket(sim, 'l10-hoist').filled, false);
  ok([...sim.world.query('item')].some((e) => sim.world.get(e, 'item').kind === 'toms'), 'its load lies at the foot');
});

test('the bench makes a lag bolt out of a beam, one a day, and never out of one the build needs', () => {
  const sim = at([...ROOMS, 'l10-bench'], 2598, GROUND), had = boltsInHand(sim);
  sim.player.carry = { kind: 'beam', weight: 1 }; sim.run(60 * 4, { interact: true });
  ok(socket(sim, 'l10-bolt').filled); eq(boltsInHand(sim), had + 1); eq(sim.player.carry, null);
  spawnItem(sim.world, 'beam', 2000, GROUND); sim.player.carry = { kind: 'beam', weight: 1 }; sim.run(2); sim.run(60 * 4, { interact: true });
  eq(boltsInHand(sim), had + 1, 'one a day');
  sim.day++; sim.run(2); if (!sim.player.carry) sim.player.carry = { kind: 'beam', weight: 1 }; sim.put(2598, GROUND); sim.run(20); sim.run(60 * 4, { interact: true });
  eq(boltsInHand(sim), had + 2, 'another tomorrow');
  const next = makeSim(L10, calm, { additions: { 'level-09': L10.def.defaultInherited['level-09'] } }); eq(boltsInHand(next), 0);
});

test('the neighbor naps from 1 to 3 PM and sleeps at night; a line in the list says so', () => {
  const sim = at([], 700, 1312, 12.9); eq(yard(sim).fsm.state, 'sit'); eq(yardAsleep(sim), false);
  ok(!objectiveLines(sim).some((l) => /asleep/.test(l.text)));
  sim.clock.t = 13.1 / 24; sim.run(5); eq(yard(sim).fsm.state, 'nap'); ok(objectiveLines(sim).some((l) => /asleep/.test(l.text)));
  sim.clock.t = 15.1 / 24; sim.run(5); eq(yard(sim).fsm.state, 'sit');
  sim.clock.t = 21.5 / 24; sim.run(5); eq(yard(sim).fsm.state, 'nap');
});

test('nap kept: by day hammering is nobody\'s business, and in the nap one job at a time passes; noise fades with distance', () => {
  const sim = at([], 2600, GROUND, 10); sim.noise(0.5); eq(sim.values.anger, 0, 'awake: just building');
  sim.clock.t = 13.5 / 24; sim.run(5); sim.noise(0.15); const near = sim.values.anger; ok(near > 0 && near < 0.15, `heard ${near}`);
  sim.values.anger = 0; sim.noise(0.15, { x: 700 }); ok(sim.values.anger < near / 2, 'far off, less');
  const up = count(sim, 'neighbor:appear'); sim.values.anger = near; sim.run(60 * 10); eq(up.n, 0); eq(yard(sim).fsm.state, 'nap');
});

test('nap broken: the neighbor stirs, then gets up, switches the generator off and goes back; Luke pull-starts it', () => {
  const sim = at(WIRED, 2700, GROUND, 13.5), off = count(sim, 'neighbor:switch'), stir = count(sim, 'neighbor:stir'), hearts = sim.player.quarters;
  ok(sim.power.live); sim.values.anger = sim.T.neighbor.stirAt + 0.05; sim.run(5); eq(stir.n, 1); eq(yard(sim).fsm.state, 'jolt');
  sim.values.anger = sim.T.neighbor.appearAt + 0.05; ok(sim.until(() => off.n > 0, 60 * 20), 'off it goes');
  sim.run(3); eq(sim.power.gen.running, false); eq(sim.power.live, false); eq(yard(sim).trips, 1);
  ok(sim.until(() => yard(sim).fsm.state === 'sit' || yard(sim).fsm.state === 'nap', 60 * 20), 'back in the chair'); eq(yard(sim).x, yard(sim).chair.x);
  sim.put(sim.power.gen.x - 20, GROUND); sim.run(20); sim.run(60 * 2, { interact: true }); ok(sim.power.gen.running, 'she runs'); eq(sim.player.quarters, hearts, 'time, never hearts');
});

test('a lemonade calms the neighbor and takes the edge off every noise after it', () => {
  const heard = (gift) => { const sim = at([], 3140, GROUND, 13.5); sim.values.anger = 0.4; if (gift) { sim.player.carry = { kind: 'lemonade', weight: 0.2 }; sim.run(60, { interact: true }); ok(yard(sim).lemonade); ok(sim.values.anger < 0.01); } sim.values.anger = 0; sim.noise(0.2); return sim.values.anger; };
  const a = heard(false), b = heard(true); ok(b < a * 0.7, `${b} < ${a}`);
});

test('running up a bare stair is loud, walking up is not', () => {
  const climb = (run) => { const sim = at([], 1284, GROUND, 13.5, (T) => { calm(T); T.power.genNoise = 0; }); sim.run(60, { up: true, run }); eq(sim.player.fsm.state, 'ramp'); return sim.heard.stairs?.got ?? 0; };
  eq(climb(false), 0); ok(climb(true) > 0);
});

test('cymbals crash when he lands a jump with them, not when he walks or sets them down', () => {
  const sim = at([], 2300, GROUND, 10), crash = count(sim, 'crash'); sim.player.carry = { kind: 'cymbals', weight: 0.4 };
  sim.run(60, { left: true }); sim.run(20); eq(crash.n, 0, 'walking'); sim.dropCarried(0); sim.run(60); eq(crash.n, 0, 'set down');
  sim.player.carry = { kind: 'cymbals', weight: 0.4 }; sim.run(20, { jump: true }); sim.run(60); eq(crash.n, 1, 'a jump'); ok(sim.heard.crash.got > 0, 'heard, even awake');
});

test('one song through with the quilts and the mattress up: the neighbor sleeps on. With bare walls they get up and it does not count', () => {
  const quiet = at([...WIRED, ...KIT, ...QUIET], SEAT, LOFT, 13.5), up = count(quiet, 'neighbor:appear');
  ok(quiet.until(() => socket(quiet, 'l10-soundcheck').filled, 60 * 12, { interact: true }), 'passed'); eq(up.n, 0); ok(quiet.drums.best >= quiet.T.drums.song - 0.05);
  const loud = at([...WIRED, ...KIT], SEAT, LOFT, 13.5), heard = count(loud, 'neighbor:appear'); eq(muffle(loud), 1);
  loud.run(60 * 12, { interact: true }); ok(heard.n > 0, 'heard'); ok(!socket(loud, 'l10-soundcheck').filled); eq(loud.power.gen.running, false);
});

test('letting go starts the song over, and without power it does not count', () => {
  const sim = at([...WIRED, ...KIT, ...QUIET], SEAT, LOFT, 10); sim.run(60 * 5, { interact: true }); ok(sim.drums.song > 4); sim.run(3); eq(sim.drums.song, 0);
  sim.power.gen.running = false; sim.run(60 * 9, { interact: true }); ok(!socket(sim, 'l10-soundcheck').filled); ok(sim.drums.playing, 'he can still play');
});

test('the drums send every pest in range running, and shake the loft unless a lag bolt holds it', () => {
  const sim = at([...WIRED, ...KIT, ...QUIET], SEAT, LOFT, 10), rac = [...sim.world.query('raccoon')].map((e) => sim.world.get(e, 'raccoon'))[0];
  rac.body.x = 2300; rac.fsm.go('patrol'); sim.run(3, { interact: true }); eq(rac.fsm.state, 'flee');
  const deck = () => sim.structure.get('l10-floor').integrity, before = deck(); sim.run(60 * 6, { interact: true }); const worn = before - deck(); ok(worn > 0.02, `wore ${worn}`);
  sim.run(5); eq(sim.wear['l10-floor'].drums, 0, 'and stops with the song');
  sim.bolts.found.add('x'); ok(driveBolt(sim, 'l10-floor')); sim.run(60 * 6, { interact: true }); eq(deck(), 1, 'bolted: no wear');
});

test('a crow carries off cymbals left in the open and drops them in the yard, never lost; indoors they are safe', () => {
  const run = (x, y) => { const sim = at(ROOMS, 700, 1312, 10, (T) => { calm(T); T.crow.firstDelay = 0.1; }), lost = count(sim, 'objectiveFailed'), took = count(sim, 'crowSteal'); sim.player.inv.nails = 0;
    for (const e of sim.world.query('item')) if (sim.world.get(e, 'item').kind === 'cymbals') sim.world.despawn(e);
    spawnItem(sim.world, 'cymbals', x, y); sim.run(60 * 25); eq(lost.n, 0);
    const b = [...sim.world.query('item')].filter((e) => sim.world.get(e, 'item').kind === 'cymbals').map((e) => sim.world.get(e, 'body')); return { took: took.n, x: b[0] ? b[0].x + b[0].w / 2 : null }; };
  const out = run(2330, GROUND); ok(out.took > 0, 'taken'); ok(out.x == null || (out.x > 2000 && out.x < 2400), `at ${out.x}`);
  eq(run(2500, GROUND).took, 0, 'under the loft');
});

test('the squirrel moves into the loft once there is a cable, and chews it', () => {
  const tune = (T) => { calm(T); T.squirrel.chewRate = 0.02; T.squirrel.hideTime = 1; T.squirrel.chewCooldown = 1; };
  const sim = at(ROOMS, 700, 1312, 10, tune), sq = [...sim.world.query('squirrel')].map((e) => sim.world.get(e, 'squirrel'))[0];
  sim.run(60 * 5); eq(sq.fsm.state, 'hidden'); build(sim, ['l10-cable']); sim.run(60 * 12); ok(sim.power.runs['l10-cable'].fray > 0, `frayed (${sq.fsm.state})`);
});

test('the breaker carries the loft light with everything else on, and the dock charges the board', () => {
  const sim = at([...WIRED, 'l10-dock'], 700, 1312), trips = count(sim, 'power:trip'); sim.run(60 * 60); eq(trips.n, 0);
  const o = sim.outlets.find((q) => q.dock), e = [...sim.world.query('item', 'board')][0]; Object.assign(sim.world.get(e, 'body'), { x: o.x - 20, y: GROUND - 8 }); sim.world.get(e, 'board').charge = 0.2; sim.run(120); ok(sim.world.get(e, 'board').charge > 0.3);
});

test('all ten levels in a row from a new save: each demo does every objective, each level starts on what the last one left', () => {
  let save = freshSave();
  for (const id of LEVEL_ORDER) {
    const sim = makeSim(defs[id], null, save, { hearts: save.hearts }), bot = createAutopilot(demos[id], sim);
    sim.events.on('heartContainer', (e) => recordHeart(save, e.id));
    for (let f = 0; f < 60 * 480 && !bot.done && !sim.over; f++) { sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT); }
    ok(sim.complete, `${id} finished (step ${bot.i + 1}: ${bot.goal})`); eq(bot.skipped, 0, id);
    for (const s of defs[id].def.objects.filter((o) => o.type === 'socket')) ok(socket(sim, s.id).filled, `${id}: ${s.id}`);
    recordLevel(save, id, sim.applied, nextLevel(id)); save = migrate(JSON.parse(JSON.stringify(save)));
  }
});
