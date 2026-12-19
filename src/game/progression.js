// Level order, unlocks, and persistent additions: applies addition JSON (tile patches, spawns, load)
// in order on top of a level's base map, so the treehouse grows across levels.
// Milestone: M3. See docs/MILESTONES.md.

// TODO(M3): implement.
export const LEVEL_ORDER = Object.freeze({});

/**
 * TODO(M3): implement.
 * @param {object} addition
 * @param {{map: object, world: object, structure: object}} ctx
 */
export function applyAddition(addition, ctx) {
  void [addition, ctx];
  // not implemented (M3)
}

/**
 * TODO(M3): implement.
 * @param {object} save
 * @param {string} levelId
 * @param {object} ctx
 * @param {object} assets
 * @returns {Promise<void>}
 */
export function applySaved(save, levelId, ctx, assets) {
  void [save, levelId, ctx, assets];
  throw new Error('applySaved: not implemented (M3)');
}
