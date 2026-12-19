// Entity registry: ids, components as plain objects, tags, spawn/despawn queued to the end of a step.
// query() iterates entities that have all named components.
// Milestone: M3. See docs/MILESTONES.md.

/**
 * TODO(M3): implement.
 * @returns {{spawn(components: object, tags?: string[]): number, despawn(id: number): void, get(id: number, comp: string): any, has(id: number, comp: string): boolean, query(...comps: string[]): Iterable<number>, tagged(tag: string): Iterable<number>, flush(): void, count(): number}}
 */
export function createWorld() {
  throw new Error('createWorld: not implemented (M3)');
}
