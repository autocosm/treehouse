// Reusable finite state machine for the player and AI. States are {enter, update, exit}; update may
// return the next state name. Keeps time-in-state and the previous state for animation and debug.
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {Record<string, {enter?: Function, update?: Function, exit?: Function}>} states
 * @param {string} initial
 * @param {object} owner
 * @returns {{state: string, prev: string, time: number, update(dt: number): void, go(name: string): void}}
 */
export function createFSM(states, initial, owner) {
  void [states, initial, owner];
  throw new Error('createFSM: not implemented (M2)');
}
