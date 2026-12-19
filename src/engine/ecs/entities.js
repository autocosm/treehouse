// Entity registry: numeric ids, components as plain objects keyed by name, tags, and spawn/despawn
// queued to flush() at the end of a step so systems can iterate safely. Iteration order is spawn
// order, so the simulation stays deterministic. Milestone: M3.

export function createWorld() {
  let nextId = 1;
  const entities = new Map();          // id -> { comps: Map<string, object>, tags: Set<string> }
  const toSpawn = [], toDespawn = new Set();

  function add(id, components, tags) {
    entities.set(id, { comps: new Map(Object.entries(components)), tags: new Set(tags) });
  }
  const world = {
    /** Spawn now (visible to queries immediately) and return the id. */
    spawn(components, tags = []) { const id = nextId++; add(id, components, tags); return id; },
    /** Spawn at the next flush (safe inside a system loop). */
    spawnLater(components, tags = []) { const id = nextId++; toSpawn.push([id, components, tags]); return id; },
    despawn(id) { toDespawn.add(id); },
    alive: (id) => entities.has(id) && !toDespawn.has(id),
    get: (id, comp) => entities.get(id)?.comps.get(comp),
    has: (id, comp) => !!entities.get(id)?.comps.has(comp),
    set(id, comp, value) { entities.get(id)?.comps.set(comp, value); return value; },
    remove(id, comp) { entities.get(id)?.comps.delete(comp); },
    tag(id, t) { entities.get(id)?.tags.add(t); },
    hasTag: (id, t) => !!entities.get(id)?.tags.has(t),
    /** Ids that have every named component, in spawn order. */
    *query(...comps) {
      for (const [id, e] of entities) if (!toDespawn.has(id) && comps.every((c) => e.comps.has(c))) yield id;
    },
    *tagged(tag) { for (const [id, e] of entities) if (!toDespawn.has(id) && e.tags.has(tag)) yield id; },
    flush() {
      for (const id of toDespawn) entities.delete(id);
      toDespawn.clear();
      for (const [id, c, t] of toSpawn.splice(0)) add(id, c, t);
    },
    count: () => entities.size,
  };
  return world;
}
