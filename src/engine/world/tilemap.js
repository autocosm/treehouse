// Tile layers from level JSON. Each tile id has flags (solid, oneway, ladder, hazard, ramp, shelter).
// Queries by tile or by pixel; patch() applies addition geometry.
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {{tileSize: number, width: number, height: number, layers: object[], tileTypes: object}} level
 * @returns {{tileSize: number, width: number, height: number, flagsAt(tx: number, ty: number): number, flagsAtPx(x: number, y: number): number, patch(rects: object[]): void, unpatch(rects: object[]): void}}
 */
export function createTilemap(level) {
  void [level];
  throw new Error('createTilemap: not implemented (M2)');
}

/** Tile flags (bitmask); tile types in level JSON map to these. */
export const FLAG = Object.freeze({ SOLID: 1, ONEWAY: 2, LADDER: 4, HAZARD: 8, RAMP: 16, SHELTER: 32 });
