// Level order and persistent additions. applyAddition() patches the tilemap (solid / one-way / ladder
// tiles), adds ramps, spawns decor, and records the id, so finishing a level can save the list and
// the next level can re-apply it in order on top of its base map (the treehouse grows). Milestone: M3
// (apply + record), M5 (re-apply saved Level 1 additions in Level 2), M8 (save to localStorage).

import { normalizeRamp } from './engine.js';
import { spawnStation } from './entities/stations.js';

export const LEVEL_ORDER = Object.freeze(['level-01', 'level-02']);

/**
 * @param {object} addition JSON from data/additions/
 * @param {{level: object, world: object, applied: string[]}} sim
 */
export function applyAddition(addition, sim, quality = 1) {
  const { map, ramps } = sim.level;
  const patched = (addition.tiles ?? []).map((t) => ({ x: t.x, y: t.y, w: t.w, h: t.h, type: t.type }));
  map.patch(patched);
  for (const s of addition.spawns ?? []) {
    if (s.type === 'ladder') map.patch([{ x: s.x, y: s.y, w: 1, h: s.h, type: 'ladder' }]);
    else if (s.type === 'ramp') ramps.push(normalizeRamp(s));
    else spawnStation(sim.world, s);
  }
  sim.applied.push(addition.id);
  sim.events?.emit('additionApplied', { def: addition, patched, quality });
}

/** Ids of every addition a level's sockets can apply (to preload). */
export function additionsFor(levelDef) {
  return [...new Set((levelDef.objects ?? []).filter((o) => o.type === 'socket' && o.addition).map((o) => o.addition))];
}

/** Re-apply additions saved from earlier levels (M5). */
export async function applySaved(saved, sim, assets) {
  for (const id of saved) {
    const def = await assets.json(`addition:${id}`, `data/additions/${id}.json`);
    if (def) applyAddition(def, sim);
  }
}
