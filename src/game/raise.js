// Taller levels (M14, Q2.2 default: levels grow taller level by level). A level taller than the
// ones before it has the same yard with more sky above, so everything from those levels sits lower
// in it. Its JSON `raise` map {"<level n>": px} says how far: an addition from a level before n moves
// down by px (the sum over every entry it is before). px is a whole number of tiles. The level's own
// base map and objects are written already lowered (tools/levels/level05.py); only the inherited
// additions move here, as the sim loads them. Milestone: M14.

const PX = new Set(['y', 'y0', 'y1', 'ay', 'by', 'groundY', 'top']); // pixel y keys in addition spawns
const PTS = new Set(['points', 'wire']);                            // [[x, y], ...] lists (a string marks a bridge hop)

/** Pixels an addition from level `addLevel` sits lower in a level whose def is `def`. */
export function raiseOf(def, addLevel) {
  let dy = 0;
  for (const [n, px] of Object.entries(def?.raise ?? {})) if ((addLevel ?? 0) < Number(n)) dy += px;
  return dy;
}

/** A copy of a spawn (or any nested piece of one) moved down dy px; ladder spawns count in tiles. */
function lower(o, dy, rows) {
  if (Array.isArray(o)) return o.map((v) => lower(v, dy, rows));
  if (!o || typeof o !== 'object') return o;
  const out = {};
  for (const [k, v] of Object.entries(o)) {
    if (k === 'y' && o.type === 'ladder') out[k] = v + rows;
    else if (PX.has(k) && typeof v === 'number') out[k] = v + dy;
    else if (PTS.has(k) && Array.isArray(v)) out[k] = v.map((q) => (Array.isArray(q) ? [q[0], q[1] + dy] : q));
    else out[k] = lower(v, dy, rows);
  }
  return out;
}

/** One addition moved down dy px (tiles by dy / tile size rows). Pure. */
export function lowerAddition(a, dy, tile = 32) {
  if (!dy) return a;
  const rows = dy / tile;
  return {
    ...a,
    tiles: (a.tiles ?? []).map((t) => ({ ...t, y: t.y + rows })),
    spawns: lower(a.spawns ?? [], dy, rows),
    ...(a.span ? { span: { ...a.span, y: a.span.y + dy } } : {}),
  };
}

/**
 * The addition defs as this level sees them: inherited ones from shorter levels moved down.
 * @param {Record<string, object>} additions @param {object} def level JSON @param {number} [tile]
 */
export function raiseAdditions(additions, def, tile = 32) {
  if (!def?.raise) return additions;
  const out = {};
  for (const [id, a] of Object.entries(additions)) out[id] = lowerAddition(a, raiseOf(def, a.level), tile);
  return out;
}
