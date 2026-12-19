// 30-degree ramps, opt-in: a body follows a ramp only when its controller asks (game holds up at the foot);
// otherwise it walks past on level ground.
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {{x0:number, y0:number, x1:number, y1:number}} ramp
 * @param {number} x
 * @returns {number}
 */
export function rampHeightAt(ramp, x) {
  void [ramp, x];
  throw new Error('rampHeightAt: not implemented (M2)');
}

/**
 * TODO(M2): implement.
 * @param {object} body
 * @param {object} ramp
 * @param {number} snap
 * @returns {boolean}
 */
export function snapToRamp(body, ramp, snap) {
  void [body, ramp, snap];
  throw new Error('snapToRamp: not implemented (M2)');
}
