// Kinematic body integration: gravity, velocity caps, stacked state modifiers (multipliers supplied by
// the game), carrying on moving platforms, external forces such as wind.
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @returns {{x:number,y:number,w:number,h:number,vx:number,vy:number,px:number,py:number,forceX:number,forceY:number,rider:object|null}}
 */
export function createBody(x, y, w, h) {
  void [x, y, w, h];
  throw new Error('createBody: not implemented (M2)');
}

/**
 * TODO(M2): implement.
 * @param {object} body
 * @param {{gravity:number, maxFall:number, maxStep:number}} params
 * @param {number} dt
 */
export function integrate(body, params, dt) {
  void [body, params, dt];
  // not implemented (M2)
}

/**
 * TODO(M2): implement.
 * @param {Record<string, number>[]} mods
 * @returns {Record<string, number>}
 */
export function combineModifiers(mods) {
  void [mods];
  throw new Error('combineModifiers: not implemented (M2)');
}
