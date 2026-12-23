// M10: Level 1, Breaking Ground. Luke builds the scaffold stairs: landings framed overhead, stringers
// laid rough, treads nailed on, the scaffold top decked from the old ladder. No enemies.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { createAutopilot } from '../../src/game/demo/autopilot.js';
import { LEVEL_ORDER, nextLevel } from '../../src/game/progression.js';
import { tunables } from '../../src/game/tunables.js';
import { objectiveLines } from '../../src/game/systems/objectives.js';

const L1 = await loadDefs('level-01');
const sock = (sim, id) => { for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); if (s.id === id) return s; } return null; };
const fill = (sim, id, quality = 1) => { const s = sock(sim, id); s.filled = true; s.have = s.need; sim.applyAddition(s.addition, quality); };
const flight = (sim, id) => sim.level.ramps.find((r) => r.id === id);
const feet = (p) => ({ x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h });

test('Breaking Ground is Level 1, leads to Ground Work, and has no enemies', () => {
  eq(LEVEL_ORDER[0], 'level-01'); eq(nextLevel('level-01'), 'level-02');
  const sim = makeSim(L1); sim.run(5);
  eq([...sim.world.query('raccoon')].length, 0, 'no raccoons'); eq([...sim.world.query('squirrel')].length, 0, 'no squirrels');
  ok(!L1.def.objects.some((o) => /Spawn$/.test(o.type)), 'no enemy spawns in the level');
  eq(sim.level.ramps.filter((r) => r.kind === 'stair').length, 0, 'no stairs yet');
});

test('a stringer lays a rough flight; treads finish it; rough is slower and more tiring', () => {
  const sim = makeSim(L1);
  fill(sim, 'l1-landing-1'); fill(sim, 'l1-flight-a');
  eq(flight(sim, 'l1-flight-a').surface, 'rough');
  const climb = () => { // time and stamina to walk flight A from its foot
    sim.put(1284, 640); sim.player.stamina = 1; sim.run(10);
    let f = 0; for (; f < 900 && !(feet(sim.player).y <= 544.01 && sim.player.fsm.state === 'ground'); f++) sim.run(1, { right: true, up: true });
    return { f, st: sim.player.stamina };
  };
  const rough = climb();
  fill(sim, 'l1-treads-a');
  eq(flight(sim, 'l1-flight-a').surface, 'tread');
  const tread = climb();
  ok(rough.f > tread.f * 1.2, `rough ${rough.f} frames, tread ${tread.f}`);
  ok(rough.st < tread.st, `stamina after rough ${rough.st.toFixed(2)}, tread ${tread.st.toFixed(2)}`);
});

test('the build order: flight B needs flight A treaded and landing 2; the deck needs landing 1; beams stay off the ladder', () => {
  const sim = makeSim(L1);
  const open = (id) => { const s = sock(sim, id); return (s.requires ?? []).every((r) => sock(sim, r).filled); };
  ok(open('l1-landing-1') && !open('l1-flight-a') && !open('l1-top-deck'));
  fill(sim, 'l1-landing-1'); ok(open('l1-flight-a') && open('l1-top-deck') && !open('l1-landing-2'));
  fill(sim, 'l1-flight-a'); fill(sim, 'l1-treads-a'); ok(open('l1-landing-2') && !open('l1-flight-b'));
  fill(sim, 'l1-landing-2'); ok(open('l1-flight-b'));
  ok(tunables.materials.beam > tunables.carry.ladderMaxWeight, 'beams are too heavy for the ladder');
});

test('a rushed flight wears while Luke carries a beam on it (Q1.2); a solid one does not', () => {
  const run = (quality) => {
    const sim = makeSim(L1);
    fill(sim, 'l1-landing-1'); fill(sim, 'l1-flight-a', quality); fill(sim, 'l1-treads-a');
    sim.put(1284, 640); sim.run(5); sim.player.carry = { kind: 'beam', weight: 1 }; sim.player.stamina = 1;
    sim.run(200, { right: true, up: true });
    return sim.structure.get('l1-flight-a')?.integrity ?? 0;
  };
  const solid = run(1), rushed = run(0.6);
  eq(solid, 1, 'solid flight untouched');
  ok(rushed < 0.6 - 0.01, `rushed flight wore to ${rushed.toFixed(2)}`);
});

test('a collapsed flight takes its stair out and reopens its stringer and treads sockets', () => {
  const sim = makeSim(L1);
  fill(sim, 'l1-landing-1'); fill(sim, 'l1-flight-a'); fill(sim, 'l1-treads-a');
  sim.events.emit('structure:collapse', { id: 'l1-flight-a' });
  ok(!flight(sim, 'l1-flight-a'), 'stair gone');
  ok(!sock(sim, 'l1-flight-a').filled && !sock(sim, 'l1-treads-a').filled, 'sockets open again');
  fill(sim, 'l1-flight-a'); eq(flight(sim, 'l1-flight-a').surface, 'rough', 'rebuilt rough');
});

test('Level 1 completes only when the whole list is done, the handrail and the lights too', () => {
  const sim = makeSim(L1);
  for (const id of ['l1-landing-1', 'l1-flight-a', 'l1-treads-a', 'l1-landing-2', 'l1-flight-b', 'l1-treads-b', 'l1-flight-c', 'l1-treads-c']) fill(sim, id);
  ok(!sim.complete); fill(sim, 'l1-top-deck'); sim.run(2);
  ok(!sim.complete && objectiveLines(sim)[0].done, 'main goal ticked, two lines left'); eq(sim.progress.extras, 2);
  fill(sim, 'l1-handrail'); sim.run(2); ok(flight(sim, 'l1-flight-c').rail, 'railed'); ok(!sim.complete, 'one left');
  fill(sim, 'l1-lights'); sim.run(2); ok(sim.complete, 'complete'); ok(objectiveLines(sim).every((l) => l.done), 'every line ticked');
});

test('Level 1 demo: landings, stringers, treads, the deck from the ladder and both extras, no step skipped', async () => {
  const demo = await readJson('data/demo/level-01.json');
  const sim = makeSim(L1), bot = createAutopilot(demo, sim);
  let ladder = false, stair = false;
  for (let f = 0; f < 600 * 60 && !bot.done && !sim.over; f++) {
    sim.input.setScript(bot.tick(DT)); sim.input.sample(DT); sim.step(DT);
    if (sim.player.fsm.state === 'climb') ladder = true;
    if (sim.player.ramp?.kind === 'stair') stair = true;
  }
  ok(sim.complete, `complete (${sim.progress.filled}/${sim.progress.required}) at ${bot.goal}`);
  for (const id of ['l1-handrail', 'l1-string-lights']) ok(sim.applied.includes(id), id);
  ok(ladder && stair, 'used the ladder and the stairs'); eq(bot.skipped, 0); ok(!sim.over);
});

test('no false "Lost a plank" at the start: the spare beam counts as 2 planks at the saw', () => {
  const sim = makeSim(L1); let failed = 0; sim.events.on('objectiveFailed', () => failed++);
  sim.run(30); eq(failed, 0, 'no objective failure'); ok(sim.player.body.x > 700, 'still where he started');
});
