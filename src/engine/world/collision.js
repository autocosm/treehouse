// AABB vs tiles (resolve X then Y), AABB vs AABB, one-way logic, triggers. Bodies never move more than
// half a tile per step (velocity caps in physics.js), so no sweep is needed beyond that.
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {{x:number,y:number,w:number,h:number,vx:number,vy:number,dropThrough?:boolean}} body
 * @param {object} map
 * @param {number} dt
 * @returns {{onGround: boolean, hitWall: -1|0|1, hitCeiling: boolean, onLadder: boolean, onRamp: boolean}}
 */
export function moveAndCollide(body, map, dt) {
  void [body, map, dt];
  throw new Error('moveAndCollide: not implemented (M2)');
}

/**
 * TODO(M2): implement.
 * @param {{x:number,y:number,w:number,h:number}} a
 * @param {{x:number,y:number,w:number,h:number}} b
 * @returns {boolean}
 */
export function overlaps(a, b) {
  void [a, b];
  throw new Error('overlaps: not implemented (M2)');
}
