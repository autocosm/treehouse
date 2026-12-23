// Engine weather field (M17): seeded, warm fronts rain and cold ones snow, wetness freezes, snow lies,
// lightning only in a front that has it, the push along the wind.
import { test, eq, ok } from '../harness.js';
import { createWeather } from '../../src/engine/world/weather.js';

const P = { ease: 0.5, squall: 0.3, wetRate: 0.1, dryRate: 0.02, freezeRate: 0.1, thawRate: 0.05, coverRate: 0.1, boltEvery: 5, sampleEvery: 1, samples: 20 };
const run = (w, s) => { const bolts = []; for (let i = 0; i < s * 60; i++) { const b = w.update(1 / 60, P); if (b) bolts.push([i, b.strength]); } return bolts; };

test('weather: a warm front rains and wets, a cold one snows, freezes the wet and lies; it dries out after', () => {
  const w = createWeather({ seed: 3 });
  run(w, 5); eq([w.rain, w.snow, w.wet], [0, 0, 0], 'fair until a front comes');
  w.front({ intensity: 1 }); run(w, 15);
  ok(w.rain > 0.6 && w.snow === 0 && w.wet > 0.6 && w.ice === 0, `rain ${w.rain}, wet ${w.wet}`);
  w.front({ cold: 1 }); run(w, 15);
  ok(w.snow > 0.6 && w.rain < 0.01 && w.ice > 0.5 && w.cover > 0.5, `snow ${w.snow}, ice ${w.ice}, cover ${w.cover}`);
  w.front({ intensity: 0, cold: 0 }); run(w, 60);
  ok(w.wet === 0 && w.ice === 0, 'dry again'); eq(w.history.length, 20, 'the graph keeps its last samples');
});

test('weather: lightning is seeded, needs a stormy front, and rain pushes along the wind', () => {
  const storm = (seed) => { const w = createWeather({ seed }); w.front({ intensity: 1, lightning: 1 }); return run(w, 60); };
  const a = storm(7); ok(a.length > 3, `${a.length} flashes`); eq(a, storm(7), 'the same storm every time'); ok(JSON.stringify(a) !== JSON.stringify(storm(8)), 'another seed, another storm');
  const w = createWeather({ seed: 7 }); w.front({ intensity: 1 }); eq(run(w, 60).length, 0);
  ok(w.force(1, 1, 30) > 0 && w.force(-1, 1, 30) < 0); eq(w.force(1, 0, 30), 0, 'nothing under a roof');
});
