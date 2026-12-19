// Web Audio mixer: master, sfx and (later) music buses with volume, unlocked on the first user gesture.
// Milestone: M7. See docs/MILESTONES.md.

/**
 * TODO(M7): implement.
 * @returns {{ctx: AudioContext|null, bus(name: string): GainNode|null, setVolume(bus: string, v: number): void, unlock(): void}}
 */
export function createMixer() {
  throw new Error('createMixer: not implemented (M7)');
}
