// Level order and persistent additions. applyAddition() patches the tilemap (solid / one-way / ladder
// tiles), adds ramps, spawns decor, and records the id, so finishing a level can save the list and
// the next level can re-apply it in order on top of its base map (the treehouse grows). Milestone: M3
// (apply + record), M5 (re-apply saved Ground Work additions in Expansion Phase), M8 (save to localStorage).
// M10: additions add stair flights (`ramp` spawns with an `id` and a `surface`), finish them
// (`rampSurface`: rough stringer -> tread) and rail them (`rampRail`); Breaking Ground is Level 1.

import { normalizeRamp } from './engine.js';
import { spawnStation } from './entities/stations.js';

export const LEVEL_ORDER = Object.freeze(['level-01', 'level-02', 'level-03', 'level-04', 'level-05', 'level-06', 'level-07', 'level-08', 'level-09', 'level-10', 'level-11', 'level-12']);

/**
 * @param {object} addition JSON from data/additions/
 * @param {{level: object, world: object, applied: string[]}} sim
 */
export function applyAddition(addition, sim, quality = 1) {
  const { map, ramps } = sim.level;
  const patched = (addition.tiles ?? []).map((t) => ({ x: t.x, y: t.y, w: t.w, h: t.h, type: t.type }));
  map.patch(patched);
  const added = [];
  for (const s of addition.spawns ?? []) {
    if (s.type === 'ladder') map.patch([{ x: s.x, y: s.y, w: 1, h: s.h, type: 'ladder' }]);
    else if (s.type === 'ramp') { const r = normalizeRamp(s); ramps.push(r); added.push(r); }
    else if (s.type === 'rampSurface' || s.type === 'rampRail') { // finish or rail a flight another addition laid
      const r = ramps.find((q) => q.id === s.ramp);
      if (r && s.type === 'rampSurface') r.surface = s.surface; else if (r) r.rail = true;
    }
    else if (sim.spawners?.[s.type]) sim.spawners[s.type](s, addition); // bridge, pulley... (sim.js)
    else spawnStation(sim.world, s);
  }
  sim.applied.push(addition.id);
  sim.events?.emit('additionApplied', { def: addition, patched, quality, ramps: added });
}

/** Ids of every addition a level's sockets can apply, plus its default inherited ones and `extra` (to preload). */
export function additionsFor(levelDef, extra = []) {
  const own = (levelDef.objects ?? []).filter((o) => o.type === 'socket' && o.addition).map((o) => o.addition);
  return [...new Set([...own, ...Object.values(levelDef.defaultInherited ?? {}).flat(), ...extra])];
}

/**
 * Addition ids a level inherits from the levels before it: what the save recorded for each level in
 * `def.inherits`, or the level's `defaultInherited` list when there is no save (a fresh start at L3).
 * @param {object} levelDef @param {{additions?: Record<string, string[]>}} [save]
 */
export function inheritedFor(levelDef, save) {
  const out = [];
  for (const lvl of levelDef.inherits ?? []) {
    const saved = save?.additions?.[lvl];
    out.push(...(saved?.length ? saved : (levelDef.defaultInherited?.[lvl] ?? [])));
  }
  return [...new Set(out)];
}

/** Re-apply inherited additions (already-loaded defs) in order, at full quality. */
export function applyInherited(ids, defs, sim) {
  for (const id of ids) if (defs[id]) applyAddition(defs[id], sim, 1);
}

/** Next level id after `id`, or null. */
export const nextLevel = (id) => LEVEL_ORDER[LEVEL_ORDER.indexOf(id) + 1] ?? null;
