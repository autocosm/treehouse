// Simulation clock: counts fixed steps, holds the time scale (slow motion) and pause state.

export const STEP = 1 / 60; // seconds per simulation step; never changes at runtime

/** @returns {{frame: number, t: number, scale: number, paused: boolean, stepOnce: boolean}} */
export function createTime() {
  return { frame: 0, t: 0, scale: 1, paused: false, stepOnce: false };
}

/** Cycle 1x -> 0.5x -> 0.25x (F4). */
export function cycleSlowMo(time) {
  time.scale = time.scale === 1 ? 0.5 : time.scale === 0.5 ? 0.25 : 1;
  return time.scale;
}
