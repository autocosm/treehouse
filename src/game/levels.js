// Level loader: reads a level JSON, builds the tilemap and ramp list, and hands back the object list
// for the scene to spawn. From M3, progression re-applies saved additions on top. Milestone: M2.

import { createTilemap, normalizeRamp } from './engine.js';

/**
 * Build a level from already-loaded JSON (pure: no fetch, so tests can use it).
 * @param {object} def level JSON
 */
export function buildLevel(def) {
  const map = createTilemap(def);
  return {
    def,
    map,
    ramps: (def.ramps ?? []).map(normalizeRamp),
    spawn: def.spawn,
    bounds: { x: def.left ?? 0, y: 0, w: map.pixelWidth - (def.left ?? 0), h: map.pixelHeight }, // `left`: the yard walled off left of the house
  };
}

/**
 * Fetch and build a level by id (data/levels/<id>.json).
 * @param {string} id
 * @param {ReturnType<import('../engine/assets/loader.js').createLoader>} assets
 */
export async function loadLevel(id, assets) {
  const def = await assets.json(`level:${id}`, `data/levels/${id}.json`);
  if (!def) throw new Error(`Level ${id} could not be loaded`);
  return buildLevel(def);
}
