// M11: the board hauls. A plank rides along, beams don't (Q3.1 default), flights are taken with W at
// the foot, climbing drains charge faster, a stall puts Luke on foot, treads rattle and a board lane
// doesn't, and the demo autopilot rides a plank from the curb to the top of the stairs.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { tunables } from '../../src/game/tunables.js';

const L1 = await loadDefs('level-01'), L2 = await loadDefs('level-02'), L3 = await loadDefs('level-03');
const D2 = await readJson('data/demo/level-02.json');
const calm = (T) => { T.raccoon.aggroRange = 0; T.wind.pushScale = 0; };
const boardAt = (sim) => { for (const id of sim.world.query('item', 'board')) { const b = sim.world.get(id, 'body'); return b.x + b.w / 2; } return null; };
const flight = (sim, id) => sim.level.ramps.find((r) => r.id === id);
const feetY = (p) => p.body.y + p.body.h;
/** Stand on the board at x, holding `kind`, and get on. */
function mount(sim, x, kind) {
  for (const id of sim.world.query('item', 'board')) { const b = sim.world.get(id, 'body'); b.x = x - b.w / 2; b.y = 640 - b.h; b.vx = 0; }
  sim.put(x, 640); sim.player.facing = 1; sim.run(10);
  if (kind) sim.player.carry = { kind, weight: tunables.materials[kind], home: null };
  sim.tap({ interact: true });
}

test('the board and its outlet arrive in Ground Work, not Breaking Ground', () => {
  ok(!L1.def.objects.some((o) => o.type === 'board'), 'no board in Level 1 (Mike, 2026-12-22): it arrives in Level 2');
  ok(L2.def.objects.some((o) => o.type === 'board') && L2.def.objects.some((o) => o.type === 'outlet'), L2.def.id);
});

test('a plank rides along with no carry slowdown; a beam is too heavy for the board', () => {
  const sim = makeSim(L2, calm);
  mount(sim, 600, 'plank');
  eq(sim.player.fsm.state, 'ride'); eq(sim.player.carry?.kind, 'plank', 'still in hand');
  sim.run(90, { right: true });
  ok(sim.player.body.vx > tunables.runSpeed * 1.4, `fast with a plank: ${sim.player.body.vx.toFixed(0)}`);
  const s2 = makeSim(L2, calm);
  mount(s2, 600, 'beam');
  ok(s2.player.fsm.state !== 'ride', 'no ride with a beam');
  eq(s2.player.carry, null, 'L dropped the beam instead');
});

test('W at a flight foot rides up it; climbing drains charge faster', () => {
  const sim = makeSim(L2, calm), p = sim.player, A = flight(sim, 'l1-flight-a');
  mount(sim, A.x0 - 100, 'plank'); // clear of the board-lane socket at the foot and the toolbox
  ok(sim.until(() => p.riding?.surface === A, 120, { right: true, up: true }), 'on flight A');
  eq(p.riding.climbDrain, tunables.board.climbChargeMult, 'climb drain');
  ok(sim.until(() => feetY(p) <= A.y1 + 0.5 && !p.riding?.surface, 300, { right: true, up: true }), 'reached landing 1');
  eq(p.fsm.state, 'ride'); eq(p.carry?.kind, 'plank');
});

test('stalling on a climb puts Luke on the stair on foot and the board slides back to the foot', () => {
  const sim = makeSim(L2, calm), p = sim.player, A = flight(sim, 'l1-flight-a');
  mount(sim, A.x0 - 100, null);
  ok(sim.until(() => p.riding?.surface === A, 120, { right: true, up: true }), 'on flight A');
  p.riding.charge = 0; // flat battery: no drive
  ok(sim.until(() => p.fsm.state !== 'ride', 120, { right: true }), 'stalled');
  eq(p.fsm.state, 'ramp', 'on the stair, on foot');
  ok(Math.abs(boardAt(sim) - A.x0) < 40, `board at the foot (${boardAt(sim)?.toFixed(0)})`);
});

test('treads rattle, a rough stringer rattles more, a board lane is smooth', () => {
  const drain = (surface) => {
    const sim = makeSim(L2, calm), p = sim.player, A = flight(sim, 'l1-flight-a');
    A.surface = surface;
    mount(sim, A.x0 - 100, null);
    sim.until(() => p.riding?.surface === A, 120, { right: true, up: true });
    p.riding.surface = A; p.body.vx = tunables.board.maxSpeed * 0.6; p.riding.balance = 0.5; // net of recovery
    const b0 = p.riding.balance; sim.run(1, {}); return b0 - (p.riding?.balance ?? b0);
  };
  const rough = drain('rough'), tread = drain('tread'), smooth = drain('smooth');
  ok(rough > tread && tread > smooth, `rough ${rough.toFixed(4)} > tread ${tread.toFixed(4)} > smooth ${smooth.toFixed(4)}`);
});

test('the board lane extra makes its flight smooth (Ground Work flight A, Expansion Phase flight B)', () => {
  const sim = makeSim(L2, calm);
  eq(flight(sim, 'l1-flight-a').surface, 'tread');
  sim.applyAddition('l2-board-lane');
  eq(flight(sim, 'l1-flight-a').surface, 'smooth');
  const s3 = makeSim(L3, calm);
  s3.applyAddition('l3-board-lane');
  eq(flight(s3, 'l1-flight-b').surface, 'smooth');
  ok(L2.def.objectives.extras.includes('l2-board-lane') && L3.def.objectives.extras.includes('l3-board-lane'), 'both are extras');
});

test('a bail drops the carried plank where it lands', () => {
  const sim = makeSim(L2, calm), p = sim.player;
  mount(sim, 600, 'plank');
  p.riding.balance = 0.01; sim.run(1, {});
  ok(p.fsm.state !== 'ride', 'bailed'); eq(p.carry, null, 'plank gone from hand');
  sim.run(60);
  let planks = 0; for (const id of sim.world.query('item')) if (sim.world.get(id, 'item').kind === 'plank') planks++;
  eq(planks, 1, 'the plank is on the ground');
});

test('done when: the autopilot rides a plank from the curb to the top landing on the board', () => {
  const sim = makeSim(L2, calm), p = sim.player;
  const bot = createAutopilot({ ...D2, steps: [{ take: 'plank' }, { ride: { x: 1700, floor: 'top' } }] }, sim);
  let rode = false, climbed = 0, onStair = null;
  for (let i = 0; i < 60 * 40 && !bot.done; i++) {
    sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT);
    if (p.fsm.state === 'ride') rode = true;
    const s = p.riding?.surface?.kind === 'stair' ? p.riding.surface : null;
    if (s && s !== onStair) climbed++;
    onStair = s;
  }
  ok(bot.done && !bot.skipped, `done ${bot.done}, skipped ${bot.skipped}`);
  ok(rode && climbed >= 3, `rode the board up ${climbed} flights`);
  eq(p.carry?.kind, 'plank'); ok(Math.abs(feetY(p) - 384) < 1, `on top (${feetY(p).toFixed(1)})`);
});
