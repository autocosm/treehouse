// Factories for generic components. Components are plain objects; game-specific ones live in
// src/game/entities/. Milestone: M3.

/** @param {number} x @param {number} y */
export const position = (x, y) => ({ x, y });
/** Axis-aligned area relative to the entity's position (interaction zones, pickups). */
export const trigger = (w, h, kind = 'area', ox = 0, oy = 0) => ({ w, h, kind, ox, oy });
/** @param {number} quarters health in quarter units (hearts x 4) */
export const health = (quarters) => ({ quarters, max: quarters, iFrames: 0 });
export const sprite = (atlasKey, anim, z = 0) => ({ atlasKey, anim, t: 0, flip: false, z });
