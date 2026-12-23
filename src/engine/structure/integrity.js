// Per-node integrity 0..1. Wear comes from load over `wearAboveLoad` x capacity and from named
// outside sources the game feeds each step (wind, sway, gnawing, rushed builds), each a rate per
// second. Repair restores it. Emits events on the bus: structure:weak (crossed below weakAt),
// structure:ok (repaired above it), structure:collapse (hit 0). A node marked `fixed` never wears or
// takes damage. Milestone: M4.

/**
 * @param {ReturnType<import('./graph.js').createStructure>} structure
 * @param {Record<string, Record<string, number>>} wear node id -> { source: rate per s }
 * @param {{wearAboveLoad: number, wearRate: number, weakAt: number}} p
 * @param {number} dt
 * @param {{emit: Function}} events
 */
export function updateIntegrity(structure, wear, p, dt, events) {
  for (const n of [...structure.nodes()]) {
    if (n.fixed) { n.wearBy = {}; n.wearRate = 0; continue; }
    const ratio = n.capacity > 0 ? n.carried / n.capacity : 0;
    let rate = ratio > p.wearAboveLoad ? (ratio - p.wearAboveLoad) * p.wearRate : 0;
    n.wearBy = { load: rate };
    for (const [src, r] of Object.entries(wear[n.id] ?? {})) { rate += r; n.wearBy[src] = r; }
    n.wearRate = rate;
    if (rate <= 0 || n.integrity <= 0) continue;
    n.integrity = Math.max(0, n.integrity - rate * dt);
    if (!n.weak && n.integrity < p.weakAt) { n.weak = true; events.emit('structure:weak', { id: n.id }); }
    if (n.integrity <= 0) events.emit('structure:collapse', { id: n.id });
  }
}

/** Restore integrity; returns the new value. */
export function repair(structure, id, amount, weakAt = 0.7, events) {
  const n = structure.get(id);
  if (!n) return 0;
  n.integrity = Math.min(1, n.integrity + amount);
  if (n.weak && n.integrity >= weakAt) { n.weak = false; events?.emit('structure:ok', { id }); }
  return n.integrity;
}

/** Instant damage (something pulls a fastener). */
export function damage(structure, id, amount, weakAt, events) {
  const n = structure.get(id);
  if (!n || n.fixed || n.integrity <= 0) return;
  n.integrity = Math.max(0, n.integrity - amount);
  if (!n.weak && n.integrity < weakAt) { n.weak = true; events.emit('structure:weak', { id }); }
  if (n.integrity <= 0) events.emit('structure:collapse', { id });
}
