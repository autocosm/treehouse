// Point-and-stick chains (rope bridge, crane rope, cables). Fixed iteration count for determinism;
// pinned ends; external load at a point; reports a 0..1 sway measure.
// Milestone: M5. See docs/MILESTONES.md.

/**
 * TODO(M5): implement.
 * @param {{ax:number, ay:number, bx:number, by:number, segments:number, slack:number}} opts
 * @returns {{points: {x:number,y:number,ox:number,oy:number,pinned:boolean}[], sticks: {a:number,b:number,len:number}[]}}
 */
export function createChain(opts) {
  void [opts];
  throw new Error('createChain: not implemented (M5)');
}

/**
 * TODO(M5): implement.
 * @param {object} chain
 * @param {{gravity:number, damping:number, stiffness:number, iterations:number}} params
 * @param {number} dt
 */
export function stepChain(chain, params, dt) {
  void [chain, params, dt];
  // not implemented (M5)
}

/**
 * TODO(M5): implement.
 * @param {object} chain
 * @param {number} x
 * @param {number} force
 */
export function applyLoad(chain, x, force) {
  void [chain, x, force];
  // not implemented (M5)
}

/**
 * TODO(M5): implement.
 * @param {object} chain
 * @returns {number}
 */
export function chainSway(chain) {
  void [chain];
  throw new Error('chainSway: not implemented (M5)');
}
