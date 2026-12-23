// The art for Levels 10 to 12 (Level 10 loads neighbor, luke_show and soundcheck, Level 11 movienight and family; the rest waits for its level) and the hawk. Mike, 2026-12-23.
import { test, eq, ok } from '../harness.js';
import { readJson } from './helpers.js';
import { createAtlas } from '../../src/game/engine.js';

const sheet = (n) => readJson(`assets/sprites/${n}.json`);
const PEOPLE = {
  neighbor: ['walk', 'stand', 'fist', 'switch', 'eat', 'wave', 'carry', 'sit', 'nap', 'jolt', 'sip', 'pizza', 'clap'],
  inspector: ['walk', 'stand', 'lookup', 'knock', 'write', 'tag', 'thumbsup', 'stunned', 'tub', 'tub_eat', 'tub_sign'],
  family: ['teen_sit', 'teen_wave', 'teen_walk', 'teen_look', 'grown_point', 'grown_walk', 'child_run', 'child_look'],
  luke_show: ['drum', 'cheer', 'munch', 'peel', 'rake', 'proud'],
};

test('the hawk has every clip the crow has, so one draw function serves both', async () => {
  const crow = await sheet('crow'), hawk = await sheet('hawk');
  eq(Object.keys(crow.animations).filter((c) => !hawk.animations[c]), []);
  eq([hawk.meta.facing, hawk.meta.density], [crow.meta.facing, crow.meta.density]);
});

test('the people of Levels 10 to 12 have their poses, on the grid', async () => {
  for (const [name, clips] of Object.entries(PEOPLE)) {
    const j = await sheet(name), [w, h] = j.meta.frameSize;
    eq(clips.filter((c) => !j.animations[c]), [], name);
    for (const a of Object.values(j.animations)) for (const f of a.frames) ok(f.x % w === 0 && f.y % h === 0 && f.ms > 0, `${name} frame on the grid`);
    ok(createAtlas(null, j), `${name} parses`);
  }
});

test("Luke's new poses have their gloves", async () => {
  const j = await sheet('luke_show');
  for (const [c, a] of Object.entries(j.animations)) for (const f of a.frames) ok(f.hands?.length === 6 && f.head && f.grip, c);
});

test('each level has its things', async () => {
  const want = { soundcheck: ['drumkit', 'kick', 'toms', 'cymbals', 'workbench', 'hoist', 'quilts', 'quilt', 'stool', 'dock', 'lemonade', 'mattress', 'lawnchair'],
    movienight: ['tv', 'tvSnow', 'tvCracked', 'tvBox', 'tvBoxDented', 'bracket', 'antenna', 'bench', 'bricks', 'ovenHearth', 'ovenDome', 'oven', 'ovenLit', 'film1', 'film2', 'film3', 'film4'],
    inspection: ['hottub', 'hottubFull', 'hose', 'notice', 'redtag', 'permit', 'plaque', 'groundrod', 'rake', 'leaves', 'brace'] };
  for (const [name, rects] of Object.entries(want)) { const j = await sheet(name); eq(rects.filter((r) => !j.rects[r]), [], name); }
});
