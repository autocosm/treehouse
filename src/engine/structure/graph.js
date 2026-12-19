// Socket graph: which piece rests on which. Each node has its own load, a capacity, an integrity
// 0..1 and the ids it rests on (`supports`). Load flows down: a node carries its own load plus
// everything resting on it, split evenly between its supports. Game-agnostic: nodes are ids with
// numbers, no knowledge of what is being built. Milestone: M4.

export function createStructure() {
  const nodes = new Map();
  const s = {
    /** @param {string} id @param {{capacity: number, load: number, supports?: string[], integrity?: number, meta?: object}} o */
    addNode(id, o) {
      nodes.set(id, { id, capacity: o.capacity, load: o.load, supports: (o.supports ?? []).filter((x) => nodes.has(x)),
        integrity: o.integrity ?? 1, extra: 0, meta: o.meta ?? {}, weak: false, carried: 0 });
      recompute();
      return nodes.get(id);
    },
    removeNode(id) {
      nodes.delete(id);
      for (const n of nodes.values()) n.supports = n.supports.filter((x) => x !== id);
      recompute();
    },
    /** Temporary extra load (a body standing on it, a crate). Call recompute() after a batch. */
    setExtra(id, kg) { const n = nodes.get(id); if (n) n.extra = kg; },
    get: (id) => nodes.get(id),
    has: (id) => nodes.has(id),
    loadOn: (id) => nodes.get(id)?.carried ?? 0,
    nodes: () => nodes.values(),
    /** Nodes resting on `id`. */
    dependents: (id) => [...nodes.values()].filter((n) => n.supports.includes(id)),
    recompute,
  };
  /** carried = own load + extra + share of everything resting on it */
  function recompute() {
    for (const n of nodes.values()) n.carried = 0;
    const order = topo();
    for (const n of order) n.carried += n.load + n.extra;
    for (let i = order.length - 1; i >= 0; i--) {
      const n = order[i];
      if (!n.supports.length) continue;
      const share = n.carried / n.supports.length;
      for (const sid of n.supports) nodes.get(sid).carried += share;
    }
  }
  /** Supports before dependents. */
  function topo() {
    const out = [], seen = new Set();
    const visit = (n) => { if (seen.has(n.id)) return; seen.add(n.id); for (const sid of n.supports) visit(nodes.get(sid)); out.push(n); };
    for (const n of nodes.values()) visit(n);
    return out;
  }
  return s;
}
