// M21: Level 12 (Final Inspection). The hot tub hoisted, filled safely and filled too soon, the winch re-rigged, the
// leaves, the notice, the inspector's round (what fails a stop, a stop put right the same day, one carried to the
// next, slips, the elevator without power, lag bolts), the neighbor's seat, the permit, and all twelve levels in a row.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { LEVEL_ORDER, nextLevel } from '../../src/game/progression.js';
import { freshSave, migrate, recordHeart, recordLevel } from '../../src/game/save.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { completeSummary } from '../../src/game/scenes/levelComplete.js';
import { tubFull, overloaded, underTub } from '../../src/game/entities/hottub.js';
import { leafPiles } from '../../src/game/systems/leaves.js';
import { faults, openFaults, inspectionLine } from '../../src/game/systems/inspection.js';
import { weakSpots } from '../../src/game/systems/structure.js';
import { isGuest } from '../../src/game/entities/neighbor-yard.js';

const L12 = await loadDefs('level-12'), L11 = await readJson('data/levels/level-11.json');
const defs = {}, demos = {};
for (const id of LEVEL_ORDER) { defs[id] = await loadDefs(id); demos[id] = await readJson(`data/demo/${id}.json`); }
const GROUND = 1344, TOP = 1088, LOFT = 960, STOREY = 832, ROOF = 704, NEST = 512, HOUSE = [700, 1312];
const POSTS = ['l12-cabin', 'l12-bunk'], TUB = ['l12-rig', 'l12-tub', 'l12-hose'], NOTICE = ['l12-number', 'l12-ground', 'l12-rail'];
const calm = (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.squirrel.aggroRange = 0; T.squirrel.throwRange = 0; T.squirrel.chewRate = 0; T.coyote.aggroRange = 0; T.wind.pushScale = 0; T.acorn.margin = -1e6; };
const socket = (sim, id) => [...sim.world.query('socket')].map((e) => sim.world.get(e, 'socket')).find((s) => s.id === id);
const build = (sim, ids) => { for (const id of ids) { const s = socket(sim, id); s.filled = true; s.have = s.need; sim.applyAddition(id); } };
const count = (sim, name) => { const c = { n: 0, all: [] }; sim.events.on(name, (e) => { c.n++; c.all.push(e); }); return c; };
const items = (sim, kind) => [...sim.world.query('item')].filter((e) => sim.world.get(e, 'item').kind === kind);
/** A sim with these built, Luke standing at (x, y), at `hour`. */
function at(ids, x, y, hour = 8, { tune = calm, extra = {} } = {}) {
  const sim = makeSim(L12, tune, null, extra);
  for (const c of sim.carts) c.stack = c.stack.filter((q) => !ids.some((id) => socket(sim, id).accepts === q.kind));
  build(sim, ids); sim.clock.t = hour / 24; sim.put(x, y); sim.run(20); return sim;
}
/** Everything built, the tub full, the boards nailed down, the leaves raked, just before 1 PM; `problems` replaces what breaks on the way. */
function ready({ problems = [], skip = [], leaves = 0, extra = {}, spot = HOUSE } = {}) {
  const sim = at([...POSTS, ...TUB, ...NOTICE, 'l12-seat'].filter((id) => !skip.includes(id)), ...spot, 12.95, { extra });
  sim.inspection.def.problems = problems; if (sim.tub) sim.tub.water = 1;
  for (const id of ['l3-bridge-planks', 'l6-nest']) { const n = sim.structure.get(id); n.integrity = 1; n.weak = false; }
  for (const s of sim.litter) s.amount = leaves;
  return sim;
}
const signed = (sim, secs = 260) => sim.until(() => sim.inspection.phase === 'signed', 60 * secs);

test('Level 12 is the last level, on the same map (not a tile wider or taller), and nothing in it is ever short', () => {
  eq(nextLevel('level-11'), 'level-12'); eq(nextLevel('level-12'), null);
  const sim = makeSim(L12, calm); eq([sim.level.map.width, sim.level.map.height], [L11.width, L11.height]); ok(sim.applied.includes('l11-show'), 'Levels 1-11 inherited');
  const failed = count(sim, 'objectiveFailed'); sim.run(600); eq(failed.n, 0, 'no false shortfall');
});

test('finished and left alone, no piece under it wears: not in Levels 10, 11 or 12', () => {
  for (const id of ['level-10', 'level-11', 'level-12']) {
    const sim = makeSim(defs[id], calm); sim.run(60); const was = new Map(sim.structure.nodes().map((n) => [n.id, n.integrity])); sim.run(60 * 30);
    for (const n of sim.structure.nodes()) ok(n.integrity >= was.get(n.id) - 1e-6, `${id}: ${n.id} ${n.carried}/${n.capacity}`);
  }
});

test('the winch is rigged again: the old one makes way, the new one runs from the ground to the roof and stops at every deck', () => {
  const sim = at([], 1868 - 10, ROOF), old = sim.winch; sim.player.inv.rope = 2; ok(old.top > ROOF);
  build(sim, ['l12-rig']); ok(sim.winch !== old); eq([sim.winch.top, sim.winch.ground], [ROOF, GROUND]); eq(sim.winch.stops, [TOP, LOFT, STOREY]);
  ok(sim.T.materials.hottub > sim.T.carry.ladderMaxWeight, 'no ladder takes the tub');
  sim.put(sim.winch.x, GROUND); sim.run(20); sim.player.carry = { kind: 'hottub', weight: sim.T.materials.hottub }; sim.tap({ interact: true }); eq(sim.winch.stack.map((q) => q.kind), ['hottub']);
  ok(sim.until(() => sim.winch.y <= ROOF + 0.5, 60 * 20, { interact: true }), 'four storeys up');
});

test('filled safely: with both sets of posts the tub fills, everything under it is within its limit, and it stays up', () => {
  const sim = at([...POSTS, ...TUB], 1824, ROOF), fell = count(sim, 'tubFell'), full = count(sim, 'socketFilled');
  sim.tap({ interact: true }); ok(sim.tub.on); ok(sim.until(() => tubFull(sim), 60 * (sim.T.hottub.fillTime + 3))); sim.run(5); ok(socket(sim, 'l12-fill').filled); eq(full.n, 1); eq(sim.tub.on, false);
  eq(overloaded(sim).map((n) => n.id), []); ok(underTub(sim).length >= 5, 'it rests on the cabin, the storey, the loft and the platform'); sim.run(60 * 60); eq(fell.n, 0); ok(sim.tub);
});

test('filled too soon: the decks creak first, then the tub comes down a storey and hangs in the winch; the old decks hold, and it goes up again', () => {
  const sim = at(TUB, 1824, ROOF), fell = count(sim, 'tubFell'), creak = count(sim, 'creak'), failed = count(sim, 'objectiveFailed'), hearts = sim.player.quarters;
  sim.tap({ interact: true }); ok(sim.until(() => creak.n, 60 * 40), 'a warning'); ok(sim.tub.water < 1); ok(sim.until(() => fell.n, 60 * 60), 'down it comes'); ok(creak.n >= 2, 'warned more than once');
  eq(sim.tub, null); eq(sim.winch.stack.map((q) => q.kind), ['hottub']); eq(sim.winch.y, STOREY); for (const id of ['l5-storey', 'l4-loft', 'l2-platform-1']) ok(sim.structure.has(id), id);
  sim.run(120); eq(socket(sim, 'l12-tub').filled, false); eq(failed.n, 0); ok(sim.player.quarters >= hearts - 4, 'gentle');
});

test('stopped in time: water off, the posts in, water on again, and it holds; a lag bolt does for one piece what posts do', () => {
  const sim = at(TUB, 1824, ROOF), fell = count(sim, 'tubFell'), creak = count(sim, 'creak');
  sim.tap({ interact: true }); sim.until(() => creak.n, 60 * 40); sim.tap({ interact: true }); eq(sim.tub.on, false); const water = sim.tub.water; sim.run(30); eq(sim.tub.water, water);
  build(sim, POSTS); sim.run(5); eq(overloaded(sim).length, 0); sim.tap({ interact: true }); ok(sim.until(() => tubFull(sim), 60 * 40)); sim.run(60 * 20); eq(fell.n, 0);
  const s = at(TUB, 1824, ROOF); s.tub.water = 1; s.run(3); const n = overloaded(s)[0]; n.fixed = true; ok(!overloaded(s).includes(n));
});

test('the rake: a stroke clears a landing, hands sweep slowly, and three clean landings are one job done', () => {
  const sim = at([], 1660, 1248); eq(leafPiles(sim).length, 3); sim.player.carry = { kind: 'rake', weight: sim.T.materials.rake };
  for (const s of sim.litter) { sim.put((s.x0 + s.x1) / 2, s.y); sim.run(40); sim.player.stamina = 1; sim.tap({ tool: true }); sim.run(40); }
  eq(leafPiles(sim).length, 0); ok(socket(sim, 'l12-leaves').filled); ok(sim.applied.includes('l12-leaves'));
});

test('the worn boards of the rope bridge can be reached and nailed down, where the planks hang', () => {
  const sim = at([], 2176, TOP), spot = weakSpots(sim).find((w) => w.id === 'l3-bridge-planks'); sim.run(60); eq(sim.player.ramp?.kind, 'bridge');
  ok(Math.abs(spot.y - (sim.player.body.y + sim.player.body.h)) < sim.T.repair.reach); sim.player.inv.nails = 4; sim.tap({ tool: true }); sim.run(60 * (sim.T.build.repairTime + 1), { tool: true }); ok(!weakSpots(sim).some((w) => w.id === 'l3-bridge-planks'));
});

test('nothing left to do: the clock hurries to 1 PM and the inspector sets out from the notice on the door', () => {
  const sim = ready(); sim.clock.t = 9 / 24; sim.run(3); ok(sim.inspection.hurry); ok(sim.until(() => sim.inspection.who, 60 * 60)); sim.run(2); eq(sim.inspection.hurry, false); eq(sim.clock.rate, L12.def.clock.rate);
  ok(Math.abs(sim.inspection.who.x - 753) < 20); const s = ready({ skip: ['l12-rail'] }); s.clock.t = 9 / 24; s.run(3); eq(s.inspection.hurry, false, 'not with a job open');
});

test('all in order: eight stops passed, no tags, a pulse from every deck to the ground, signed in the tub, and one last bolt finishes the level', () => {
  const sim = ready(), tags = count(sim, 'redTag'), pass = count(sim, 'stopPassed'), pulse = count(sim, 'pulse'); ok(signed(sim), sim.inspection.phase);
  eq(tags.n, 0); eq(pass.n, 8); ok(pulse.n >= 8); eq(sim.inspection.slips, 0); eq(items(sim, 'permit').length, 1); ok(!sim.complete, 'the permit is not up yet');
  for (const s of sim.inspection.def.stops) eq(s.pulse.at(-1)[1], GROUND, `${s.id} ends on the ground`);
  build(sim, ['l12-fill', 'l12-leaves'].filter((id) => !socket(sim, id).filled)); sim.put(1480, GROUND); sim.run(20); sim.player.carry = { kind: 'permit', weight: 0.1 }; sim.run(60 * 4, { interact: true }); ok(socket(sim, 'l12-permit').filled); ok(sim.until(() => sim.complete, 120));
  const sum = completeSummary(sim); eq(sum.next, null); ok(sum.built.includes('hot tub'));
});

test('what fails a stop: a job undone, a weak piece, a frayed cable, no power, a tub that is not full; and what is put right passes', () => {
  const sim = ready(), stop = (id) => sim.inspection.def.stops.find((s) => s.id === id), kinds = (id) => faults(sim, stop(id)).map((f) => f.kind); eq(openFaults(sim), []);
  sim.structure.get('l7-syc-floor').integrity = 0.2; eq(kinds('sycamore'), ['weak']); sim.power.runs['l11-cable'].fray = 1; sim.run(2); ok(kinds('second').includes('cable')); sim.power.tripped = true; sim.run(2); ok(kinds('platform').includes('power')); sim.tub.water = 0.5; eq(kinds('tub'), ['tub']);
  socket(sim, 'l12-number').filled = false; eq(kinds('stairs'), ['job']); ok(openFaults(sim).length >= 5);
});

test('a failed stop put right the same day: a red tag, a second look from the crow\'s nest, and it is signed before they go home', () => {
  const sim = ready({ skip: ['l12-rail'] }), tags = count(sim, 'redTag'); ok(sim.until(() => sim.inspection.phase === 'look', 60 * 200)); eq(tags.all.map((e) => e.stop), ['second']); ok(sim.inspection.who.y === NEST);
  sim.run(60 * 5); eq(sim.inspection.phase, 'look', 'they wait'); ok(/1/.test(inspectionLine(sim).text)); build(sim, ['l12-rail']); ok(signed(sim, 90)); eq(sim.day, 1); eq(sim.inspection.tags.size, 0);
});

test('a tag left at the end of the day: they come back tomorrow, what passed stays passed, and it is signed then', () => {
  const sim = ready({ skip: ['l12-rail'] }), left = count(sim, 'inspectorLeaves'), hearts = sim.player.quarters; ok(sim.until(() => left.n, 60 * 300)); eq(left.all[0].tags, 1); eq(sim.inspection.who, null); ok(!sim.complete); eq(sim.player.quarters, hearts, 'gentle'); ok(/tomorrow/i.test(inspectionLine(sim).text));
  build(sim, ['l12-rail']); sim.clock.t = 22.98 / 24; ok(sim.until(() => sim.day === 2 && !sim.sleep, 60 * 30)); eq(sim.inspection.phase, 'before'); const again = count(sim, 'stopPassed');
  sim.power.gen.fuel = 1; for (const n of sim.structure.nodes()) if (n.integrity < 1) { n.integrity = 1; n.weak = false; } sim.clock.t = 12.98 / 24; ok(signed(sim), sim.inspection.phase); eq(sim.inspection.visits, 2); ok(again.n < 8 && again.all.some((e) => e.stop === 'second'));
});

test('things come loose behind them; a piece with a lag bolt does not, and it gets a nod', () => {
  const boards = [{ after: 'platform', kind: 'boards', piece: 'l10-floor' }], sim = ready({ problems: boards }), t = count(sim, 'trouble'); ok(sim.until(() => t.n, 60 * 90)); ok(sim.structure.get('l10-floor').weak); ok(openFaults(sim).some((f) => f.id === 'l10-floor' && f.stop === 'generator'));
  const b = ready({ problems: boards, extra: { bolts: { found: ['bolt-12a'], set: ['l10-floor'] } } }), none = count(b, 'trouble'), tags = count(b, 'redTag'); let nod = false; ok(b.until(() => { nod ||= b.inspection.who?.clip === 'thumbsup'; return b.inspection.passed.has('generator'); }, 60 * 120)); eq(none.n, 0); eq(tags.n, 0); b.run(10); ok(nod || b.inspection.who.clip === 'thumbsup');
});

test('leaves left on the stairs put the inspector on their back, once a landing; it costs time, not the permit', () => {
  const sim = ready({ leaves: 0.9 }), slips = count(sim, 'inspectorSlip'); ok(sim.until(() => sim.inspection.passed.has('platform'), 60 * 90)); eq(slips.n, 2); ok(signed(sim, 200)); eq(slips.n, sim.inspection.slips);
});

test('the elevator has no power: the inspector waits at it and says so until the breaker is reset', () => {
  const sim = ready({ problems: [{ after: 'sycamore', kind: 'breaker' }] }); ok(sim.until(() => sim.inspection.who?.waiting, 60 * 160)); sim.run(5); ok(openFaults(sim).some((f) => f.stop === 'lift')); ok(/elevator/i.test(inspectionLine(sim).text)); const x = sim.inspection.who.x; sim.run(60 * 5); eq(sim.inspection.who.x, x);
  sim.put(sim.power.breaker.x, sim.power.breaker.y); sim.run(20); sim.tap({ interact: true }); ok(sim.until(() => sim.inspection.passed.has('cabin'), 60 * 60));
});

test('a seat by the tub: the neighbor climbs up for the signing, and what they say depends on how loud he was', () => {
  const say = (loud) => { const sim = ready(), n = sim.neighbor.yard, said = count(sim, 'neighbor:say'); if (loud) sim.workdayLog.complaints = 2; ok(signed(sim)); ok(isGuest(n)); eq([n.x, n.y], [1748, ROOF]); return said.all.at(-1)?.line; };
  const quiet = say(false), loud = say(true); ok(quiet && loud && quiet !== loud, `${quiet} / ${loud}`);
});

test('all twelve levels in a row from a new save, to the ending: each demo does every objective, each level starts on what the last one left', () => {
  let save = freshSave(), last = null;
  for (const id of LEVEL_ORDER) {
    const sim = makeSim(defs[id], null, save, { hearts: save.hearts }), bot = createAutopilot(demos[id], sim);
    sim.events.on('heartContainer', (e) => recordHeart(save, e.id));
    for (let f = 0; f < 60 * 480 && !bot.done && !sim.over; f++) { sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT); }
    ok(sim.complete, `${id} finished (step ${bot.i + 1}: ${bot.goal})`); eq(bot.skipped, 0, id);
    for (const s of defs[id].def.objects.filter((o) => o.type === 'socket')) ok(socket(sim, s.id).filled, `${id}: ${s.id}`);
    recordLevel(save, id, sim.applied, nextLevel(id)); save = migrate(JSON.parse(JSON.stringify(save))); last = sim;
  }
  eq(completeSummary(last).next, null, 'and then the ending'); ok(LEVEL_ORDER.every((id) => save.unlocked.includes(id)), 'every level open to replay');
});
