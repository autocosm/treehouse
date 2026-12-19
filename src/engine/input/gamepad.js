// Gamepad source (stub for the MVP). Same shape as the keyboard source so input.js can merge them.
// TODO(post-MVP): map navigator.getGamepads() buttons/axes to actions, with deadzone in tunables.

export function createGamepad() {
  return {
    /** @returns {Record<string, number>} action -> value (-1..1 for axes, 0/1 for buttons) */
    poll: () => ({}),
    dispose() {},
  };
}
