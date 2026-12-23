import { test, eq, ok, near } from '../harness.js';
import { createRng } from '../../src/engine/core/index.js';
import { createParticles, createPixelFont, createLighting, mixColor } from '../../src/engine/render/index.js';
import { createHud, createBubbles } from '../../src/engine/ui/index.js';
import { skyAt, sampleStops, dayPhase } from '../../src/game/art/themes.js';
import { readJson } from '../game/helpers.js';

test('particles: fixed pool, emits drop when full, they age out, same seed same result', () => {
  const run = () => {
    const P = createParticles({ capacity: 10, rand: createRng(5).next });
    P.emit({ count: 6, life: [0.2, 0.4] }, 0, 0); P.emit({ count: 6 }, 0, 0);
    const full = P.live();
    for (let i = 0; i < 60; i++) P.update(1 / 60);
    return [full, P.live()];
  };
  eq(run().join(), '10,0'); eq(run().join(), run().join());
});
test('particles: wind pushes only presets with wind', () => {
  const P = createParticles({ capacity: 4, rand: createRng(2).next });
  P.windX = 200;
  P.emit({ count: 1, speed: 0, gravity: 0, life: 5, wind: 1 }, 0, 0);
  for (let i = 0; i < 30; i++) P.update(1 / 60);
  eq(P.live(), 1);
});
test('pixel font: measure uses glyph widths and gaps, lowercase falls back', async () => {
  const f = createPixelFont(await readJson('assets/fonts/pixel-5x7.json'));
  ok(f.measure('Hello') > 20 && f.measure('Hello') < 40, `${f.measure('Hello')}`);
  eq(f.measure(''), 0);
  const small = createPixelFont(await readJson('assets/fonts/pixel-3x5.json'));
  eq(small.measure('abc'), small.measure('ABC'));
});
test('HUD slots ease in and out; bubbles time out', () => {
  const h = createHud({ rate: 5 });
  h.slot('a', () => {}, false);
  h.show('a', true); h.update(0.1); near(h.alpha('a'), 0.5, 1e-9);
  h.update(1); eq(h.alpha('a'), 1);
  h.show('a', false); h.update(1); eq(h.alpha('a'), 0);
  const b = createBubbles({ measure: () => 10, height: 9 }, { w: 640, h: 360 });
  b.say({ x: 0, y: 0 }, 'hi', 1); eq(b.count, 1); b.update(1.1); eq(b.count, 0);
});
test('sky blends toward night as light falls', () => {
  eq(mixColor('#000000', '#ffffff', 0.5), '#808080');
  const day = [[0, '#5a9ad8'], [1, '#cfe6f4']], night = [[0, '#0a0c1e'], [1, '#2a2a4a']];
  eq(skyAt(day, night, 1)[0][1], '#5a9ad8');
  eq(skyAt(day, night, 0)[2][1], '#2a2a4a');
  eq(sampleStops(day, 0.5), mixColor('#5a9ad8', '#cfe6f4', 0.5));
});
test('dayPhase: day, then dawn or evening by the clock, then night', () => {
  const B = { dayAt: 0.7, lowAt: 0.4, nightAt: 0.2 };
  eq(JSON.stringify(dayPhase(1, 0.5, B)), '{"from":"day","to":"evening","k":0}');
  eq(dayPhase(0.55, 0.3, B).to, 'dawn'); near(dayPhase(0.55, 0.3, B).k, 0.5, 1e-9);
  eq(dayPhase(0.55, 0.7, B).to, 'evening');
  const n = dayPhase(0.1, 0.9, B); eq(n.from, 'evening'); eq(n.to, 'night'); eq(n.k, 1);
  // no jump where the two halves meet
  eq(dayPhase(0.4, 0.8, B).k, 1); near(dayPhase(0.3999, 0.8, B).k, 0, 1e-2);
});
test('lighting: each update starts a fresh set of lights, however often it is drawn', () => {
  const L = createLighting({ width: 640, height: 360 }), view = { x: 0, y: 0 };
  L.update(1 / 60); L.addLight(10, 10, 20); L.draw(null, view, 1);
  eq(L.count, 1, 'a second draw of the same step still has its light');
  L.update(1 / 60); L.addLight(10, 10, 20);
  eq(L.count, 1, 'a step that was never drawn leaves nothing behind');
});
