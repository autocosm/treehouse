// Value model: every state is a number (usually 0..1) with named bands, plus the couplings between
// values (wind -> sway -> integrity, light -> raccoon boldness, night noise -> neighbor anger,
// haste -> build quality). The debug panel reads the chain from here.
// Milestone: M4. See docs/MILESTONES.md.

// TODO(M4): implement.
export const BANDS = Object.freeze({});

/**
 * TODO(M4): implement.
 * @param {object} tunables
 * @returns {{health: object, stamina: number, haste: number, precarity: number, wind: number, light: number, anger: number, strength: number}}
 */
export function createValues(tunables) {
  void [tunables];
  throw new Error('createValues: not implemented (M4)');
}

/**
 * TODO(M4): implement.
 * @param {object} values
 * @param {object} tunables
 * @param {number} dt
 */
export function couple(values, tunables, dt) {
  void [values, tunables, dt];
  // not implemented (M4)
}
