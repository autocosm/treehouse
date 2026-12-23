// Demo mode: the autopilot plays each level's happy path headless, the same code the game runs.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { floorOf, planRoute, createNav, onSpan, toSpan } from '../../src/game/demo/navigate.js';
import { LEVEL_ORDER } from '../../src/game/progression.js';
import { exitPressed } from '../../src/game/demo/demo-mode.js';

const L2 = await loadDefs('level-02'), L3 = await loadDefs('level-03');
const D1 = await readJson('data/demo/level-02.json'), D2 = await readJson('data/demo/level-03.json');
const L4 = await loadDefs('level-04'), D3 = await readJson('data/demo/level-04.json');

/** Run the autopilot until its script ends (or `secs` of sim time). Watches what happened on the way. */
function play(defs, demo, { secs = 400, start } = {}) {
  const d = structuredClone(defs);
  if (start != null) d.def.clock.start = start / 24;
  const sim = makeSim(d), bot = createAutopilot(demo, sim);
  const seen = { crate: false, nights: 0, ladder: false, stair: false, bridge: false };
  sim.events.on('dayEnd', () => seen.nights++);
  for (let f = 0; f < secs * 60 && !bot.done && !sim.over; f++) {
    sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT);
    if (sim.pulley?.load) seen.crate = true;
    if (sim.player.fsm.state === 'climb') seen.ladder = true;
    if (sim.player.ramp?.kind === 'stair') seen.stair = true;
    if (sim.player.ramp?.kind === 'bridge') seen.bridge = true;
  }
  return { sim, bot, seen };
}

test('demo floors and routes: beams take the stairs, empty hands take the ladder', () => {
  const sim = makeSim(L2), nav = createNav(D1);
  eq(floorOf(D1.floors, 300, 640), 'ground'); eq(floorOf(D1.floors, 1700, 384), 'top'); eq(floorOf(D1.floors, 1500, 500), null);
  eq(planRoute(nav, sim, 'ground', 400, 'top').map((l) => l.kind).join(), 'ladder');
  sim.player.carry = { kind: 'beam', weight: 1 };
  eq(planRoute(nav, sim, 'ground', 400, 'top').map((l) => l.kind).join(), 'stair,stair,stair');
});
test('Level 2 demo: every socket filled, extras too, by the stairs and the ladder, no step skipped', () => {
  const { sim, bot, seen } = play(L2, D1);
  ok(sim.complete, `complete (${sim.progress.filled}/${sim.progress.required})`);
  for (const id of ['l2-keep-out-sign']) ok(sim.applied.includes(id), id);
  ok(sim.player.armor.hat && sim.player.armor.gloves, 'hat and gloves on');
  ok(seen.stair && seen.ladder, 'used stairs and the ladder');
  eq(bot.skipped, 0); ok(!sim.over, 'no game over');
});
test('Level 3 demo: bridge, railing, pulley, beams hoisted in the crate, before lights out', () => {
  const { sim, bot, seen } = play(L3, D2);
  ok(sim.complete, `complete (${sim.progress.filled}/${sim.progress.required})`);
  ok(seen.crate, 'beams went up in the crate'); ok(seen.bridge, 'walked the bridge');
  eq(seen.nights, 0, 'done on day 1'); eq(bot.skipped, 0);
});
test('Level 3 demo started at 10:30 PM: goes home to bed, finishes on day 2', () => {
  const { sim, bot, seen } = play(L3, D2, { start: 22.5 });
  eq(seen.nights, 1); eq(sim.day, 2); ok(sim.lastNight.home, 'in bed before 11');
  ok(sim.complete, 'complete'); eq(bot.skipped, 0);
});
test('the ladder under the bridge end (second oak) can be climbed down from the bridge', () => {
  const sim = makeSim(L3, (T) => { T.raccoon.aggroRange = 0; T.wind.pushScale = 0; });
  sim.player.inv.rope = 4; sim.player.inv.nails = 8;
  for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (s.id === 'l3-anchor' || s.id === 'l3-planks') { s.have = s.need; s.filled = true; sim.applyAddition(s.addition); } }
  ok(sim.bridge, 'bridge up');
  sim.put(2420, 384); sim.run(10);
  sim.until(() => sim.player.body.x + 12 <= 2392, 120, { left: true }); sim.run(5);
  eq(sim.player.ramp?.kind, 'bridge', 'standing on the bridge end');
  ok(sim.until(() => sim.player.fsm.state === 'climb', 30, { down: true }), `grabbed the ladder (${sim.player.fsm.state})`);
  ok(sim.until(() => sim.player.body.y + sim.player.body.h >= 639, 300, { down: true }), 'down at the ground');
});
test('demo exit keys are gameplay actions, not debug digits', () => {
  const fake = (a) => ({ pressed: (x) => x === a });
  ok(exitPressed(fake('jump')) && exitPressed(fake('pause')), 'jump, pause');
  ok(!exitPressed(fake('debugOverlay')) && !exitPressed(fake('mute')), 'debug and mute ignored');
});
test('Level 4 demo: loft built up, a plank thwack, generator, 3 cable runs, breaker, lamp, power on', () => {
  const { sim, bot } = play(L4, D3);
  ok(sim.complete, `complete (${sim.progress.filled}/${sim.progress.required})`);
  ok(bot.thwacks >= 1, 'thwacked the raccoon with a plank');
  ok(sim.power.live, 'power on'); eq(Object.keys(sim.power.runs).length, 3);
  ok(sim.applied.includes('l4-loft-ladder'), 'loft ladder'); eq(bot.skipped, 0);
});
test('Level 4 demo started at 9 PM: home to bed in time and still powers up', () => {
  const { sim, bot, seen } = play(L4, D3, { start: 21, secs: 600 });
  ok(seen.nights >= 1, 'slept'); ok(sim.lastNight.home, 'in his own bed'); ok(sim.complete, 'complete'); eq(bot.skipped, 0);
});

test('every demo script builds every objective its level lists', async () => {
  for (const n of LEVEL_ORDER) {
    const demo = await readJson(`data/demo/${n}.json`), def = await readJson(`data/levels/${n}.json`), steps = new Set(demo.steps.map((s) => s.build ?? s.play ?? s.movie ?? s.rake ?? s.water));
    const missed = def.objects.filter((o) => o.type === 'socket' && !steps.has(o.id)).map((o) => o.id);
    eq(missed.join(), '', n);
  }
});

test('a load knocked onto the rope bridge: the demo walks out along the bridge to it, from a deck or from the ground', async () => {
  const L9 = await loadDefs('level-09'), D9 = await readJson('data/demo/level-09.json');
  for (const [px, py] of [[1700, 1088], [1900, 1344]]) {
    const sim = makeSim(L9), nav = createNav(D9), s = sim.bridge.surface, x = (s.x0 + s.x1) / 2, b = sim.player.body;
    ok(onSpan(sim, x, s.heightAt(x)), 'on the planks'); ok(!onSpan(sim, x, s.heightAt(x) + 200), 'not on the ground below');
    b.x = px - b.w / 2; b.y = py - b.h;
    let there = false;
    for (let f = 0; f < 40 * 60 && !there; f++) { const keys = {}; there = toSpan(nav, sim, x, keys, DT) === 'arrived'; sim.input.setScript(keys); sim.input.sample(DT); sim.step(DT); }
    ok(there && sim.player.ramp?.kind === 'bridge' && Math.abs(b.x + b.w / 2 - x) < 12, `from ${px},${py}: ${Math.round(b.x)}`);
  }
});
