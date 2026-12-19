// Socket graph: which piece rests on which. Load flows down the graph; each node has capacity and
// current load. Game-agnostic: nodes are ids with numbers, no knowledge of what is being built.
// Milestone: M4. See docs/MILESTONES.md.

/**
 * TODO(M4): implement.
 * @returns {{addNode(id: string, opts: {capacity: number, load: number, supports?: string[]}): void, removeNode(id: string): void, loadOn(id: string): number, nodes(): Iterable<object>}}
 */
export function createStructure() {
  throw new Error('createStructure: not implemented (M4)');
}
