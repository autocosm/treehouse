// Ordered system runner. Each system is {name, update(world, dt)}; order is fixed at registration so
// the step is deterministic. Records per-system ms for the profiler.
// Milestone: M3. See docs/MILESTONES.md.

/**
 * TODO(M3): implement.
 * @returns {{add(system: {name: string, update: Function}): void, run(world: object, dt: number): void, timings(): Record<string, number>}}
 */
export function createSystems() {
  throw new Error('createSystems: not implemented (M3)');
}
