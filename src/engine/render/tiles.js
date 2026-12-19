// Tile drawing: pre-renders static tile layers into 512 px chunk canvases (a few drawImage calls per
// frame instead of ~720), re-baking only chunks an addition patched.
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {object} map
 * @param {CanvasImageSource | null} tileset
 * @param {Record<string, string>} colors
 * @returns {{order: number, parallax: number, draw: Function, invalidate(rect: {x:number,y:number,w:number,h:number}): void}}
 */
export function createTileRenderer(map, tileset, colors) {
  void [map, tileset, colors];
  throw new Error('createTileRenderer: not implemented (M2)');
}
