// Animation player: advances by frame durations in ms, loop or hold-last, reports events (footstep
// frames) for audio and particles.
// Milestone: M7. See docs/MILESTONES.md.

/**
 * TODO(M7): implement.
 * @param {object} atlas
 * @param {string} initial
 * @returns {{play(name: string, restart?: boolean): void, update(dt: number): void, frame(): object, name: string, done: boolean}}
 */
export function createAnimator(atlas, initial) {
  void [atlas, initial];
  throw new Error('createAnimator: not implemented (M7)');
}
