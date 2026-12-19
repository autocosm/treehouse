// Reusable finite state machine for the player and AI. States are {enter, update, exit}; update may
// return the next state's name. Keeps time-in-state and the previous state for animation and debug.
// Milestone: M2.

/**
 * @template O
 * @param {Record<string, {enter?: (o: O, fsm: object) => void, update?: (o: O, dt: number, fsm: object) => string|void, exit?: (o: O, fsm: object) => void}>} states
 * @param {string} initial
 * @param {O} owner
 */
export function createFSM(states, initial, owner) {
  const fsm = {
    state: initial, prev: initial, time: 0,
    go(name) {
      if (!states[name]) throw new Error(`fsm: unknown state ${name}`);
      states[fsm.state].exit?.(owner, fsm);
      fsm.prev = fsm.state; fsm.state = name; fsm.time = 0;
      states[name].enter?.(owner, fsm);
    },
    update(dt) {
      fsm.time += dt;
      const next = states[fsm.state].update?.(owner, dt, fsm);
      if (next && next !== fsm.state) fsm.go(next);
    },
  };
  states[initial].enter?.(owner, fsm);
  return fsm;
}
