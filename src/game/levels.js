// Level loader: reads a level JSON, builds the tilemap, spawns entities from its object list, then asks
// progression to re-apply saved additions on top.
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {string} id
 * @param {object} assets
 * @returns {Promise<{map: object, def: object}>}
 */
export function loadLevel(id, assets) {
  void [id, assets];
  throw new Error('loadLevel: not implemented (M2)');
}
