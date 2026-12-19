// Factories for generic components (position, body, sprite, trigger, carryable, health). Game-specific
// components live in game/entities/.
// Milestone: M3. See docs/MILESTONES.md.

/**
 * TODO(M3): implement.
 * @param {number} x
 * @param {number} y
 * @returns {{x:number, y:number}}
 */
export function position(x, y) {
  void [x, y];
  throw new Error('position: not implemented (M3)');
}

/**
 * TODO(M3): implement.
 * @param {string} atlasKey
 * @param {string} anim
 * @returns {{atlasKey:string, anim:string, t:number, flip:boolean, z:number}}
 */
export function sprite(atlasKey, anim) {
  void [atlasKey, anim];
  throw new Error('sprite: not implemented (M3)');
}

/**
 * TODO(M3): implement.
 * @param {number} w
 * @param {number} h
 * @param {string} kind
 * @returns {{w:number, h:number, kind:string}}
 */
export function trigger(w, h, kind) {
  void [w, h, kind];
  throw new Error('trigger: not implemented (M3)');
}

/**
 * TODO(M3): implement.
 * @param {number} quarters
 * @returns {{quarters:number, max:number, iFrames:number}}
 */
export function health(quarters) {
  void [quarters];
  throw new Error('health: not implemented (M3)');
}
