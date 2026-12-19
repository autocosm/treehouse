// Procedural sound effects from JSON parameter presets (oscillator type, pitch envelope, noise, filter,
// ADSR). No sample files.
// Milestone: M7. See docs/MILESTONES.md.

/**
 * TODO(M7): implement.
 * @param {object} mixer
 * @param {Record<string, object>} presets
 * @returns {{play(name: string, opts?: {pitch?: number, volume?: number, pan?: number}): void}}
 */
export function createSfx(mixer, presets) {
  void [mixer, presets];
  throw new Error('createSfx: not implemented (M7)');
}
