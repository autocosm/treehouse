import { test, eq, ok, near } from '../harness.js';
import { createInput } from '../../src/engine/input/index.js';
import { buildLevel } from '../../src/game/levels.js';
import { createPlayer, updatePlayer, feet } from '../../src/game/entities/player.js';
import { tunables } from '../../src/game/tunables.js';

const DT = 1 / 60;
const url = new URL('../../data/levels/test-room.json', import.meta.url);
const roomDef = typeof process !== 'undefined' && process.versions?.node
  ? JSON.parse((await import('node:fs')).readFileSync(url, 'utf8'))   // Node
  : await (await fetch(url)).json();                                  // browser

/** Run a script of [frames, {action: true}] pairs; returns the player and a trace of feet positions. */
function play(script, setup) {
  const T = structuredClone(tunables);
  const level = buildLevel(roomDef);
  const input = createInput();
  const p = createPlayer(level.spawn, T);
  const trace = [];
  setup?.(p);
  for (const [frames, held] of script) for (let i = 0; i < frames; i++) {
    input.setScript(held); input.sample(DT);
    updatePlayer(p, { input, map: level.map, ramps: level.ramps, T }, DT);
    trace.push(feet(p));
  }
  return { p, trace, level };
}

test('spawns and settles on the ground', () => {
  const { p } = play([[30, {}]]);
  eq(p.fsm.state, 'ground'); near(feet(p).y, 480, 1e-6);
});
test('full jump peaks about 3.2 tiles high', () => {
  const { trace } = play([[10, {}], [60, { jump: true }]]);
  const peak = 480 - Math.min(...trace.map((t) => t.y));
  ok(peak > 95 && peak < 106, `peak ${peak.toFixed(1)}`);
});
test('releasing jump early cuts the jump', () => {
  const { trace } = play([[10, {}], [6, { jump: true }], [60, {}]]);
  const peak = 480 - Math.min(...trace.map((t) => t.y));
  ok(peak < 75, `short hop ${peak.toFixed(1)} should be well under the full ~103`);
});
test('run is faster than walk', () => {
  const walk = play([[10, {}], [40, { right: true }]]).p.body.vx;
  const run = play([[10, {}], [40, { right: true, run: true }]]).p.body.vx;
  near(walk, tunables.runSpeed, 1); near(run, tunables.runSpeed * tunables.sprint.mult, 1);
});
test('walks past the ramp foot unless up is held', () => {
  const { p } = play([[10, {}], [40, { right: true }]]);
  eq(p.fsm.state, 'ground'); near(feet(p).y, 480, 1e-6);
});
test('holding up at the ramp foot climbs the 15° ramp onto mezzanine 1', () => {
  const { p, trace } = play([[10, {}], [100, { right: true, up: true }], [20, { right: true }], [20, {}]]);
  ok(trace.some((t) => t.y < 480 && t.y > 416), 'went up the slope');
  near(feet(p).y, 416, 1e-6, 'standing on mezzanine 1');
});
test('same inputs give the same result (determinism)', () => {
  const s = [[10, {}], [30, { right: true, run: true }], [12, { right: true, jump: true }], [40, { left: true }]];
  eq(play(s).trace, play(s).trace);
});
test('climbs the ladder to mezzanine 2, then drops through with S + jump', () => {
  const at = (x) => (p) => { p.body.x = x - p.body.w / 2; };
  const up = play([[20, {}], [120, { up: true }], [20, {}]], at(1040)).p;
  eq(up.fsm.state, 'ground'); near(feet(up).y, 352, 1e-6, 'on the ladder top');
  const drop = play([[20, {}]], (p) => { p.body.x = 900; p.body.y = 352 - p.body.h - 40; });
  near(feet(drop.p).y, 352, 1e-6, 'lands on mezzanine 2');
  const fell = play([[20, {}], [3, { down: true, jump: true }], [60, {}]], (p) => { p.body.x = 900; p.body.y = 352 - p.body.h - 40; });
  near(feet(fell.p).y, 480, 1e-6, 'dropped to the yard');
});
test('coyote time allows a jump just after walking off a ledge', () => {
  // stand on mezzanine 2's right edge region and walk left off its left end (x 832)
  const { trace } = play([[20, {}], [18, { left: true }], [4, { left: true, jump: true }], [30, { left: true }]],
    (p) => { p.body.x = 850; p.body.y = 352 - p.body.h - 1; });
  const minY = Math.min(...trace.slice(20).map((t) => t.y));
  ok(minY < 352, `jumped from the ledge (min feet y ${minY.toFixed(1)})`);
});
