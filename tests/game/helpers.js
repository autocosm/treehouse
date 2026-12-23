// Shared test setup: load a level's JSON, strings and additions, build a sim, and drive it.
import { createEvents, createRng } from '../../src/engine/core/index.js';
import { createInput } from '../../src/engine/input/index.js';
import { buildLevel } from '../../src/game/levels.js';
import { createSim } from '../../src/game/sim.js';
import { additionsFor, inheritedFor } from '../../src/game/progression.js';
import { createStrings } from '../../src/game/ui/strings.js';
import { tunables } from '../../src/game/tunables.js';

export const DT = 1 / 60;
const isNode = typeof process !== 'undefined' && process.versions?.node;
export const readJson = async (rel) => {
  const url = new URL(`../../${rel}`, import.meta.url);
  return isNode ? JSON.parse((await import('node:fs')).readFileSync(url, 'utf8')) : (await fetch(url)).json();
};
const cache = {};
export async function loadDefs(levelId) {
  if (cache[levelId]) return cache[levelId];
  const def = await readJson(`data/levels/${levelId}.json`);
  const additions = {};
  for (const id of additionsFor(def)) additions[id] = await readJson(`data/additions/${id}.json`);
  return (cache[levelId] = { def, additions, table: await readJson('data/strings/en.json') });
}

/**
 * @param {{def: object, additions: object, table: object}} defs @param {(T: object) => void} [tune]
 * @param {object} [extra] more createSim options (bolts, hearts)
 * @param {object} [save] a save to inherit earlier levels' additions from (default: the level's defaults)
 */
export function makeSim(defs, tune, save = null, extra = {}) {
  const rng = createRng(1);
  const T = structuredClone(tunables);
  tune?.(T);
  const sim = createSim({ level: buildLevel(structuredClone(defs.def)), T, input: createInput(), rng, events: createEvents(), strings: createStrings(defs.table, rng), additions: defs.additions, inherited: inheritedFor(defs.def, save), ...extra });
  sim.run = (frames, held = {}) => { for (let i = 0; i < frames; i++) { sim.input.setScript(held); sim.input.sample(DT); sim.step(DT); } };
  sim.until = (pred, max, held) => { for (let i = 0; i < max && !pred(); i++) sim.run(1, held); return pred(); };
  sim.put = (x, y) => { const b = sim.player.body; b.x = x - b.w / 2; b.y = y - b.h; b.px = b.x; b.py = b.y; b.vx = b.vy = 0; sim.player.airTop = null; sim.player.fsm.go('fall'); };
  sim.tap = (held) => { sim.run(1, held); sim.run(1, {}); };
  return sim;
}
