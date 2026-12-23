// The three heart containers (Mike, 2026-12-23): the second oak's bridge, the crow's nest and the sycamore's
// landing. Each is one heart for good, carried into every later level, so Luke tops out at 6.
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, DT } from './helpers.js';
import { freshSave, recordHeart, migrate, newGame } from '../../src/game/save.js';
import { createSim } from '../../src/game/sim.js';
import { LEVEL_ORDER } from '../../src/game/progression.js';

const defs = {};
for (const id of LEVEL_ORDER) defs[id] = await loadDefs(id);
const PLACES = ['bridge', 'nest', 'sycamore'];
const calm = (T) => { T.raccoon.aggroRange = 0; T.crow.firstDelay = T.hawk.firstDelay = 1e6; T.wind.pushScale = 0; T.squirrel.throwRange = 0; T.coyote.arriveLight = 0; };
/** A level started with these containers already Luke's, as play.js does from the save. */
const start = (id, hearts) => { const s = makeSim(defs[id], calm); return createSim({ level: s.level, T: s.T, input: s.input, rng: s.rng, strings: s.strings, additions: defs[id].additions, inherited: [], hearts }); };
const containers = (sim) => [...sim.world.query('pickup')].map((e) => sim.world.get(e, 'pickup')).filter((q) => q.kind === 'heart');

test('the whole game has three heart containers, first met in Levels 3, 6 and 7', () => {
  const first = {};
  for (const id of LEVEL_ORDER) for (const q of containers(start(id, []))) { ok(PLACES.includes(q.id), `${id}: ${q.id}`); first[q.id] ??= id; }
  eq(JSON.stringify(first), JSON.stringify({ bridge: 'level-03', nest: 'level-06', sycamore: 'level-07' }));
  for (const id of LEVEL_ORDER) { const ids = containers(start(id, [])).map((q) => q.id); eq(new Set(ids).size, ids.length, `${id}: one of each`); }
});

test('hearts carry across levels: 3, 4 at the bridge, 5 in the nest, 6 at the sycamore, 6 in Levels 8 to 12', () => {
  let save = freshSave();
  const play = (id, place) => {
    const run = start(id, save.hearts), had = run.player.maxQuarters / 4;
    eq(run.player.quarters, run.player.maxQuarters, `${id} starts full`);
    if (place) {
      const q = containers(run).find((c) => c.id === place); ok(q, `${place} is in ${id}`);
      run.events.on('heartContainer', (e) => recordHeart(save, e.id));
      Object.assign(run.player.body, { x: q.x - run.player.body.w / 2, y: q.y - run.player.body.h });
      run.player.quarters = 2; run.step(DT);
      ok(q.taken, `${place} taken`); eq(run.player.quarters, run.player.maxQuarters, 'and he is healed');
    }
    save = migrate(JSON.parse(JSON.stringify(save))); // through storage and back
    return `${had}>${run.player.maxQuarters / 4}`;
  };
  eq(play('level-03', 'bridge'), '3>4'); eq(play('level-04'), '4>4'); eq(play('level-05'), '4>4');
  eq(play('level-06', 'nest'), '4>5'); eq(play('level-07', 'sycamore'), '5>6'); eq(play('level-08'), '6>6'); eq(play('level-09'), '6>6'); eq(play('level-10'), '6>6'); eq(play('level-11'), '6>6'); eq(play('level-12'), '6>6');
  for (const id of LEVEL_ORDER) eq(containers(start(id, save.hearts)).length, 0, `${id}: none left to find`);
  eq(newGame(save).hearts.length, 0, 'a new game starts at 3');
});

test('a container he missed still hangs there in the next level', () => {
  eq(containers(start('level-04', [])).map((q) => q.id).join(), 'bridge');
  eq(containers(start('level-07', ['nest'])).map((q) => q.id).join(), 'bridge,sycamore');
});

test('hearts saved by level, as they were at first, become the three places', () => {
  const old = (hearts) => migrate({ ...freshSave(), hearts }).hearts.join();
  eq(old(['level-04', 'level-05', 'level-06', 'level-07', 'level-08']), 'bridge,nest,sycamore', 'five become three');
  eq(old(['level-08']), 'nest'); eq(old(['level-05']), '', 'the second storey one is gone'); eq(old(undefined), '');
});
