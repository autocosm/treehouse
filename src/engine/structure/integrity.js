// Per-node integrity 0..1: wear from load over capacity and from named external sources (wind, sway,
// gnawing, rushed build). Repair restores it. Emits weak/critical/collapse events through the bus.
// Milestone: M4. See docs/MILESTONES.md.

/**
 * TODO(M4): implement.
 * @param {object} structure
 * @param {Record<string, Record<string, number>>} wear
 * @param {{wearAboveLoad: number, wearRate: number, weakAt: number}} params
 * @param {number} dt
 * @param {object} events
 */
export function updateIntegrity(structure, wear, params, dt, events) {
  void [structure, wear, params, dt, events];
  // not implemented (M4)
}

/**
 * TODO(M4): implement.
 * @param {object} structure
 * @param {string} id
 * @param {number} amount
 * @returns {number}
 */
export function repair(structure, id, amount) {
  void [structure, id, amount];
  throw new Error('repair: not implemented (M4)');
}
