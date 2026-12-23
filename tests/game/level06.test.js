// M15: Level 6 (Crow's Nest). The taller world again, the coyote and every counter to it (swing,
// board, stair gate, floodlight, air horn), its thefts and the lunch cooler, the electric winch on
// the breaker, the crow's nest's fittings, and the demo's happy path.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { nextLevel } from '../../src/game/progression.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { gustWarning } from '../../src/game/entities/nest.js';

const L6 = await loadDefs('level-06'), D6 = await readJson('data/demo/level-06.json');
const calm = (T) => { T.raccoon.aggroRange = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.wind.pushScale = 0; };
const coyoteOf = (sim) => sim.world.get([...sim.world.query('coyote')][0], 'coyote');
const feet = (b) => b.y + b.h, mid = (b) => b.x + b.w / 2;
/** Night, the coyote out at x and bold, Luke at (lx, ly). */
function night(tune, { x = 2400, bold = 0.6, lx = 2600, ly = 1344, state = 'roam' } = {}) {
  const sim = makeSim(L6, (T) => { calm(T); tune?.(T); });
  sim.clock.t = 0.88; sim.put(lx, ly); sim.run(2);
  const c = coyoteOf(sim); c.out = true; c.fsm.go(state); c.body.x = x - c.body.w / 2; c.body.y = 1344 - c.body.h; c.bold = bold;
  return { sim, c };
}

test('Level 6 follows Level 5: 12 rows taller, Levels 1-5 sit 384 px lower', () => {
  eq(nextLevel('level-05'), 'level-06');
  const sim = makeSim(L6, calm);
  eq(sim.level.map.height, 44); eq(sim.level.def.raise['6'], 384);
  ok(sim.applied.includes('l5-storey') && sim.applied.includes('l4-loft'), 'Levels 1-5 inherited');
  eq(sim.level.map.typeAt(56, 26), 'oneway', 'the second storey at row 26 (was 14)');
  eq(sim.tackle.top, 1024); eq(sim.tackle.ground, 1344); eq(feet(sim.player.body), 1312, 'Luke starts on the hill');
  let failed = 0; sim.events.on('objectiveFailed', () => failed++); sim.run(30 * 60); eq(failed, 0, 'no false shortfall at the start');
});

test('the coyote keeps to its den by day and comes out at dusk with a howl', () => {
  const sim = makeSim(L6, calm), c = coyoteOf(sim);
  let howls = 0; sim.events.on('howl', () => howls++);
  sim.run(60 * 10); eq(c.fsm.state, 'den', 'daytime: in the den'); eq(howls, 0);
  sim.clock.t = 0.84; sim.run(60 * 3);
  ok(c.fsm.state !== 'den', `out (${c.fsm.state})`); eq(howls, 1, 'one howl on the way out');
});

test('boldness rises at night with Luke on the ground; a bold coyote stalks and pounces for a whole heart', () => {
  const { sim, c } = night((T) => { T.coyote.stealAt = 2; }, { bold: 0, x: 2300, lx: 2500 });
  sim.run(60 * 4); ok(c.bold > 0.15, `bolder in the dark (${c.bold.toFixed(2)})`);
  const q = sim.player.quarters; let bit = 0; sim.events.on('coyoteBite', () => bit++);
  ok(sim.until(() => bit > 0, 60 * 30), 'it bit'); eq(q - sim.player.quarters, 4, 'a whole heart (no hard hat)'); ok(sim.player.floorT > 0, 'on his back');
});

test('a swing in reach: it dodges about half, and the rest of the time it runs for the den', () => {
  let dodged = 0, fled = 0;
  for (let i = 0; i < 12; i++) {
    const { sim, c } = night((T) => { T.coyote.lungeAt = 2; }, { x: 2560, lx: 2600, state: 'stalk' });
    sim.rng.next = ((n) => () => ((n = (n * 9301 + 49297) % 233280) / 233280))(i * 7919 + 1);
    sim.player.facing = -1; sim.player.inv.horn = 0; sim.run(1); sim.tap({ tool: true });
    if (c.fsm.state === 'dodge') dodged++; else if (c.fsm.state === 'thwacked' || c.fsm.state === 'flee') fled++;
  }
  ok(dodged >= 3 && fled >= 3 && dodged + fled === 12, `dodged ${dodged}, fled ${fled}`);
});

test('the board outruns it: it gives up and roams', () => {
  const { sim, c } = night((T) => { T.coyote.lungeAt = 2; }, { x: 2200, lx: 2300, state: 'stalk' });
  sim.run(30); eq(c.fsm.state, 'stalk');
  sim.put(2300, 1344); const b = sim.player.body;
  for (let i = 0; i < 60 * 6 && c.fsm.state === 'stalk'; i++) { b.x += 6; sim.run(1); } // 360 px/s: board speed, the coyote does 150
  eq(c.fsm.state, 'roam', 'lost him'); ok(mid(b) - mid(c.body) > sim.T.coyote.giveUp - 12, 'far behind');
});

test('it takes the stairs after Luke, not with a stair gate at the foot', () => {
  const climb = (gate) => {
    const { sim, c } = night((T) => { T.coyote.lungeAt = 2; T.coyote.stealAt = 2; }, { x: 1150, bold: 0.6, lx: 1700, ly: 1248 });
    if (gate) sim.applyAddition('l6-gate');
    let top = 1344; for (let i = 0; i < 60 * 8; i++) { sim.run(1); top = Math.min(top, feet(c.body)); }
    return top;
  };
  ok(climb(false) < 1300, 'up flight A toward the landing');
  ok(climb(true) >= 1330, 'the gate keeps it on the ground');
});

test('a motion floodlight lights at night when something moves under it, draws load, and scares the coyote off', () => {
  const { sim, c } = night((T) => { T.coyote.lungeAt = 2; }, { x: 1400, lx: 1700, ly: 1088, state: 'roam' });
  sim.applyAddition('l6-floodlight');
  const d = sim.power.devices.find((q) => q.kind === 'floodlight'), load0 = sim.power.load;
  let scared = null; sim.events.on('coyoteScared', (e) => { scared = e.why; });
  ok(sim.until(() => d.lit > 0, 60 * 5), 'lit by the coyote moving under it');
  ok(sim.until(() => scared, 60 * 2), 'scared'); eq(scared, 'light');
  ok(sim.power.load > load0 + 0.15, `load up while lit (${load0.toFixed(2)} -> ${sim.power.load.toFixed(2)})`);
  sim.power.on = false; sim.run(2); eq(d.lit, 0, 'no power, no light');
});

test('the air horn: walk over it for 3 blasts; J near the coyote sends it running, raccoons too, and the neighbor hears', () => {
  const { sim, c } = night((T) => { T.coyote.lungeAt = 2; }, { x: 2450, lx: 2600, state: 'stalk' });
  sim.player.inv.horn = 0;
  const horn = [...sim.world.query('pickup')].map((e) => sim.world.get(e, 'pickup')).find((q) => q.kind === 'horn');
  sim.put(horn.x, horn.y); sim.run(3); eq(sim.player.inv.horn, 3, 'three blasts');
  sim.put(2600, 1344); sim.run(2); c.fsm.go('stalk'); c.body.x = 2450;
  const anger = sim.values.anger; sim.player.facing = 1; sim.tap({ tool: true }); // facing away: the horn does not care
  eq(c.fsm.state, 'flee'); eq(sim.player.inv.horn, 2); ok(sim.values.anger > anger + 0.2, 'the neighbor heard it');
});

test('it steals what is left on the ground, drags it to the den, and raccoons bolt from it', () => {
  const { sim, c } = night((T) => { T.coyote.stalkAt = 2; T.coyote.stealAt = 0.3; T.raccoon.aggroRange = 220; }, { x: 2000, lx: 700, ly: 1312 });
  let stash = null; sim.events.on('coyoteStash', (e) => { stash = e; });
  const r = sim.world.get([...sim.world.query('raccoon')][0], 'raccoon'); r.body.x = 2050; r.fsm.go('patrol');
  sim.run(10); eq(r.fsm.state, 'flee', 'the raccoon bolts');
  ok(sim.until(() => stash, 60 * 60), 'stashed something'); eq(stash.kind, 'cooler', 'the lunch cooler, the only thing lying about');
  const cooler = [...sim.world.query('item')].map((e) => sim.world.get(e, 'body')).find((b, i) => sim.world.get([...sim.world.query('item')][i], 'item').kind === 'cooler');
  ok(Math.abs(mid(cooler) - c.den.x) < 30, 'in the den');
});

test('the lunch cooler: a break once a day when Luke walks into it', () => {
  const sim = makeSim(L6, calm);
  let lunches = 0; sim.events.on('lunch', () => lunches++);
  sim.player.quarters = 4; sim.player.stamina = 0.2; sim.put(1200, 1344); sim.run(5);
  eq(lunches, 1); eq(sim.player.quarters, 8); eq(sim.player.stamina, 1);
  sim.player.quarters = 4; sim.put(1150, 1344); sim.run(5); sim.put(1200, 1344); sim.run(5); eq(lunches, 1, 'once a day');
});

test('electric winch: 2 beams and 2 planks (capacity 8), no stamina, hauled from below, only with the power on, a load on the breaker', () => {
  const sim = makeSim(L6, calm);
  sim.applyAddition('l6-cable'); sim.applyAddition('l6-winch');
  const w = sim.winch; ok(w && w.ground === 1088 && w.top === 832, 'main platform to the second storey');
  for (const kind of ['beam', 'beam', 'plank', 'plank', 'beam']) { sim.put(w.x, 1088); sim.run(5); sim.player.carry = { kind, weight: 1 }; sim.tap({ interact: true }); }
  eq(w.stack.map((it) => it.kind).join(), 'beam,beam,plank,plank', 'a third beam does not fit'); sim.player.carry = null;
  sim.put(w.x, 1088); sim.run(5); sim.power.on = false; sim.run(2);
  const y0 = w.y; sim.run(60, { interact: true }); eq(w.y, y0, 'no power: it does not move');
  sim.power.on = true; sim.run(2);
  const load0 = sim.power.load, stam = (sim.player.stamina = 0.5); sim.run(30, { interact: true });
  ok(w.y < y0 - 20, 'hauls from the motor end'); ok(sim.power.load >= load0 + 0.29, 'the motor loads the breaker'); eq(sim.player.stamina >= stam, true, 'no stamina');
  ok(sim.until(() => w.y <= w.top + 0.5, 60 * 20, { interact: true }), 'all the way up');
});

test('a tripped breaker beside the winch: L resets it, the dead winch does not get in the way', () => {
  const sim = makeSim(L6, calm);
  sim.applyAddition('l6-cable'); sim.applyAddition('l6-winch'); sim.winch.y = 990; sim.power.tripped = true;
  sim.put(1908, 1088); sim.run(5); sim.tap({ interact: true }); eq(sim.power.tripped, false);
});

test('the crow\'s nest: the tower frame raises a ladder and a top step, the telescope talks, the vane warns of gusts', () => {
  const sim = makeSim(L6, calm);
  for (const id of ['l6-tower-1', 'l6-tower-2', 'l6-tower-3']) sim.applyAddition(id);
  eq(sim.level.map.typeAt(49, 20), 'ladder'); eq(sim.level.map.typeAt(48, 16), 'oneway', 'the top step');
  sim.applyAddition('l6-nest'); sim.applyAddition('l6-telescope'); sim.applyAddition('l6-vane');
  const said = []; const say = sim.say; sim.say = (p, t) => { said.push(t); say(p, t); };
  sim.put(1428, 512); sim.run(10); ok(said.some((t) => L6.table['l6.scope'].includes(t)), `the telescope gag (${said.join(' / ')})`);
  sim.wind.t = 55; eq(Math.round(gustWarning(sim)), 5, 'a gust 5 s out'); sim.wind.t = 40; eq(gustWarning(sim), null);
});

test('Level 6 demo: gate, horn, cable, winch, tower and nest, home to bed, then telescope and vane on day 2, no step skipped', () => {
  const sim = makeSim(L6), bot = createAutopilot(D6, sim);
  let winched = false, ladder = false;
  for (let f = 0; f < 600 * 60 && !bot.done && !sim.over; f++) {
    sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT);
    if (sim.winch?.hoisting) winched = true;
    if (sim.player.fsm.state === 'climb' && feet(sim.player.body) < 800) ladder = true;
  }
  ok(sim.complete, `complete (${sim.progress.filled}/${sim.progress.required})`);
  ok(winched && ladder, `hauled on the winch ${winched}, climbed the tower ${ladder}`);
  for (const id of ['l6-gate', 'l6-floodlight', 'l6-vane']) ok(sim.applied.includes(id), id);
  eq(sim.day, 2, 'took two days'); ok(sim.lastNight.home, 'slept in his own bed'); ok(sim.player.inv.horn > 0, 'picked up the horn');
  eq(bot.skipped, 0); ok(!sim.over, 'no game over'); ok(sim.t < 200, `done in ${Math.round(sim.t)} s`);
});
