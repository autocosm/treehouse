// Tile layers from level JSON. Each tile type has flags (solid, oneway, ladder, hazard, shelter).
// Queries by tile or by pixel; patch() / unpatch() apply addition geometry. Milestone: M2.
//
// Level format (see data/levels/test-room.json):
//   tileSize, width, height (tiles), tileTypes: { char: typeName }, layers: [{ name, rows: string[] }]
// Only the "geometry" layer collides. Out-of-bounds tiles read as solid at the sides and bottom, empty above.

/** Tile flags (bitmask); tile types in level JSON map to these. */
export const FLAG = Object.freeze({ SOLID: 1, ONEWAY: 2, LADDER: 4, HAZARD: 8, RAMP: 16, SHELTER: 32 });

/** Default flags for each type name. A level may add its own types with `flags`. */
export const TYPE_FLAGS = Object.freeze({
  empty: 0, solid: FLAG.SOLID, oneway: FLAG.ONEWAY, ladder: FLAG.LADDER, hazard: FLAG.HAZARD, shelter: FLAG.SHELTER,
});

/**
 * @param {{tileSize: number, width: number, height: number, layers: {name: string, rows: string[]}[], tileTypes: Record<string, string>, typeFlags?: Record<string, number>}} level
 */
export function createTilemap(level) {
  const { tileSize: T, width: W, height: H } = level;
  const typeFlags = { ...TYPE_FLAGS, ...(level.typeFlags ?? {}) };
  const types = ['empty'];               // type index -> name
  const typeIndex = new Map([['empty', 0]]);
  const indexOf = (name) => {
    if (!typeIndex.has(name)) { typeIndex.set(name, types.length); types.push(name); }
    return typeIndex.get(name);
  };
  const geo = new Uint8Array(W * H);     // geometry layer: type index per tile
  const geoLayer = level.layers.find((l) => l.name === 'geometry') ?? { rows: [] };
  geoLayer.rows.forEach((row, ty) => {
    for (let tx = 0; tx < Math.min(row.length, W); tx++) {
      const name = level.tileTypes[row[tx]] ?? 'empty';
      geo[ty * W + tx] = indexOf(name);
    }
  });
  const patches = [];  // stack of { rect, before } so additions can be removed (collapse)
  let version = 0;     // bumps on every patch, so renderers re-bake

  const inBounds = (tx, ty) => tx >= 0 && ty >= 0 && tx < W && ty < H;
  const map = {
    tileSize: T, width: W, height: H, pixelWidth: W * T, pixelHeight: H * T,
    get version() { return version; },
    typeAt(tx, ty) { return inBounds(tx, ty) ? types[geo[ty * W + tx]] : ty < 0 ? 'empty' : 'solid'; },
    flagsAt(tx, ty) {
      if (!inBounds(tx, ty)) return ty < 0 ? 0 : FLAG.SOLID;
      return typeFlags[types[geo[ty * W + tx]]] ?? 0;
    },
    flagsAtPx(x, y) { return map.flagsAt(Math.floor(x / T), Math.floor(y / T)); },
    /** Pixel rect -> inclusive tile range. */
    tileRange(x, y, w, h) {
      return [Math.floor(x / T), Math.floor(y / T), Math.floor((x + w - 1e-6) / T), Math.floor((y + h - 1e-6) / T)];
    },
    /** @param {{x: number, y: number, w: number, h: number, type: string}[]} rects in tiles */
    patch(rects) {
      for (const r of rects) {
        const before = [];
        for (let ty = r.y; ty < r.y + r.h; ty++) for (let tx = r.x; tx < r.x + r.w; tx++) {
          if (!inBounds(tx, ty)) continue;
          before.push([tx, ty, geo[ty * W + tx]]);
          geo[ty * W + tx] = indexOf(r.type);
        }
        patches.push({ rect: r, before });
      }
      version++;
    },
    /** Undo the most recent patch of each given rect (used when an addition collapses). */
    unpatch(rects) {
      for (const r of rects) {
        const i = patches.findLastIndex((p) => p.rect === r);
        if (i < 0) continue;
        for (const [tx, ty, v] of patches[i].before) geo[ty * W + tx] = v;
        patches.splice(i, 1);
      }
      version++;
    },
    /** Visit every non-empty tile: fn(tx, ty, typeName). */
    forEach(fn, tx0 = 0, ty0 = 0, tx1 = W - 1, ty1 = H - 1) {
      for (let ty = Math.max(0, ty0); ty <= Math.min(H - 1, ty1); ty++)
        for (let tx = Math.max(0, tx0); tx <= Math.min(W - 1, tx1); tx++) {
          const v = geo[ty * W + tx];
          if (v) fn(tx, ty, types[v]);
        }
    },
  };
  return map;
}
