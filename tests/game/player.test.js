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
test('walks past the stair foot unless up is held', () => {
  const { p } = play([[10, {}], [30, { right: true }]]);
  eq(p.fsm.state, 'ground'); near(feet(p).y, 480, 1e-6);
});
test('switchback: W at the foot climbs stair A, then W again climbs stair B to landing 2', () => {
  // spawn x 64; stair A foot at x 160 rises right to landing 1 (y 416); stair B rises left from x 528 to landing 2 (y 352)
  const a = play([[10, {}], [90, { right: true, up: true }], [20, { right: true }], [10, {}]]);
  near(feet(a.p).y, 416, 1e-6, 'on landing 1');
  const b = play([[10, {}], [90, { right: true, up: true }], [40, { right: true }], [150, { up: true }], [10, {}]]);
  ok(b.trace.some((t) => t.y < 410 && t.y > 352), 'went up stair B');
  near(feet(b.p).y, 352, 1e-6, 'on landing 2');
});
test('S at the top of stair B walks back down it to landing 1', () => {
  const { p } = play([[10, {}], [150, { down: true }], [10, {}]], (p) => { p.body.x = 300 - p.body.w / 2; p.body.y = 352 - p.body.h; });
  near(feet(p).y, 416, 1e-6);
});
test('terrain hills are followed without any key', () => {
  const { trace } = play([[10, {}], [240, { right: true }]], (p) => { p.body.x = 560; });
  const ys = trace.map((t) => t.y);
  ok(Math.min(...ys) <= 448.01, 'over the hill top'); ok(ys.some((y) => y > 480 && y <= 512.01), 'down into the dip');
  ok(ys.every((y) => y <= 512.01), 'never below the dip floor');
});
test('same inputs give the same result (determinism)', () => {
  const s = [[10, {}], [30, { right: true, run: true }], [12, { right: true, jump: true }], [40, { left: true }]];
  eq(play(s).trace, play(s).trace);
});
test('climbs the ladder to mezzanine 2, then drops through with S + jump', () => {
  const at = (x) => (p) => { p.body.x = x - p.body.w / 2; };
  const up = play([[20, {}], [120, { up: true }], [20, {}]], at(1552)).p;
  eq(up.fsm.state, 'ground'); near(feet(up).y, 352, 1e-6, 'on the ladder top');
  const drop = play([[20, {}]], (p) => { p.body.x = 1620; p.body.y = 352 - p.body.h - 40; });
  near(feet(drop.p).y, 352, 1e-6, 'lands on mezzanine 2');
  const fell = play([[20, {}], [3, { down: true, jump: true }], [60, {}]], (p) => { p.body.x = 1620; p.body.y = 352 - p.body.h - 40; });
  near(feet(fell.p).y, 480, 1e-6, 'dropped to the yard');
});
test('coyote time allows a jump just after walking off a ledge', () => {
  // stand near the ladder mezzanine's left end (x 1568) and walk left off it
  const { trace } = play([[20, {}], [18, { left: true }], [4, { left: true, jump: true }], [30, { left: true }]],
    (p) => { p.body.x = 1590; p.body.y = 352 - p.body.h - 1; });
  const minY = Math.min(...trace.slice(20).map((t) => t.y));
  ok(minY < 352, `jumped from the ledge (min feet y ${minY.toFixed(1)})`);
});
