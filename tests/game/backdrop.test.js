import { test, eq, ok, near } from '../harness.js';
import { readJson } from './helpers.js';
import { createBackdrop } from '../../src/game/art/backdrop.js';
import { PHASES, PLATE_ORDER } from '../../src/game/art/themes.js';
import { tunables } from '../../src/game/tunables.js';

const LEVELS = ['level-01', 'level-02', 'level-03', 'level-04', 'level-05', 'level-06', 'level-07', 'level-08'];
const SETS = ['afternoon', 'dusk', 'overcast', 'autumn', 'lateautumn', 'frost', 'winter', 'spring'];
const isNode = typeof process !== 'undefined' && process.versions?.node;
const exists = async (rel) => {
  const url = new URL(`../../${rel}`, import.meta.url);
  return isNode ? (await import('node:fs')).existsSync(url) : (await fetch(url, { method: 'HEAD' })).ok;
};
const themes = {}, places = {}, missing = [];
for (const id of SETS) {
  const def = themes[id] = await readJson(`data/themes/${id}.json`);
  const place = places[id] = await readJson(`assets/plates/${def.plates}/plates.json`);
  const files = PHASES.filter((p) => def.skies[p]).map((p) => `skies/${def.skies[p]}`);
  for (const k of PLATE_ORDER) files.push(`${def.plates}/${k}`, ...(place[k].lit ? [`${def.plates}/${k}_lit`] : []));
  for (const f of files) if (!(await exists(`assets/plates/${f}.png`))) missing.push(f);
}
const levels = [];
for (const id of LEVELS) levels.push(await readJson(`data/levels/${id}.json`));

test('backdrop: every season has a day and a night sky, three double-density plates, and all its pictures', () => {
  eq(missing.join(), '');
  for (const id of SETS) {
    eq(places[id].density, 2, id);
    for (const p of ['day', 'night']) ok(themes[id].skies[p], `${id}: ${p} sky (a missing dawn or evening is the day's)`);
    for (const k of ['far', 'town']) ok(themes[id].moonlit[k], `${id}: ${k} lifted at night`);
    eq(!!themes[id].moon, themes[id].skies.night === 'night', `${id}: a moon to light only where one is painted`);
  }
});
test('backdrop: every level uses one of the seasons', () => {
  for (const l of levels) ok(SETS.includes(l.theme), `${l.id}: ${l.theme}`);
});

const pic = (name) => ({ name, width: 100, height: 50, density: 2 });
const theme = () => ({
  def: { moon: [127, 62] },
  plates: Object.fromEntries(PLATE_ORDER.map((k) => [k, { image: pic(k), y: 0, mirror: true, lit: k === 'far' ? null : pic(`${k}_lit`) }])),
  skies: Object.fromEntries(PHASES.map((p) => [p, pic(p)])),
});
test('backdrop: skies follow the clock, windows light after dark, the moon waits for night', () => {
  const T = tunables.backdrop, B = createBackdrop(theme(), { viewY: 0 }), [sky, far, town] = B.layers;
  B.update(1, 0.5, T);
  eq(sky.image.name, 'day'); eq(sky.over.length, 0); eq(B.windows, 0); eq(B.moon(), null);
  B.update((T.dayAt + T.lowAt) / 2, 0.75, T);
  eq(sky.image.name, 'day'); eq(sky.over[0].image.name, 'evening'); near(sky.over[0].alpha, 0.5, 1e-9); eq(B.moon(), null);
  B.update(0.05, 0.9, T);
  eq(sky.image.name, 'night'); eq(B.windows, 1); eq(B.moon().k, 1); eq(B.dawn, 0);
  eq(town.over.at(-1).image.name, 'town_lit'); eq(far.over.length, 0);
  B.update(T.lowAt, 0.28, T);
  eq(sky.image.name, 'dawn'); eq(B.dawn, 1);
});
test('backdrop: the valley sinks less than the street when the camera climbs', () => {
  const T = tunables.backdrop;
  ok(T.farY < T.townY && T.townY < T.nearY, 'height opens a view');
});
