// Anchor solver: what holds what up. Nodes are pieces (an axis-aligned rect or a line segment);
// roots are nodes that hold themselves (the ground, a tree trunk, a wall). Links are supports
// (a post, a ledger, a hook, a stair's end): the end at (x0, y0) is the held end, the end at
// (x1, y1) the holder end. A node is anchored when it is a root or any node holding it is anchored.
// Anything left over is floating; a link end that touches nothing is dangling. Game-agnostic: ids
// and geometry only. Milestone: M9.

/**
 * @typedef {{id: string, root?: boolean, rect?: {x: number, y: number, w: number, h: number},
 *   seg?: {x0: number, y0: number, x1: number, y1: number}}} AnchorNode
 * @typedef {{id: string, x0: number, y0: number, x1: number, y1: number, held?: string}} AnchorLink
 *   held: the node the held end belongs to (for a zero-length link where two nodes meet)
 */

/** Does node n contain point (x, y), within tol px? */
export function nodeContains(n, x, y, tol = 3) {
  if (n.rect) { const r = n.rect; return x >= r.x - tol && x <= r.x + r.w + tol && y >= r.y - tol && y <= r.y + r.h + tol; }
  if (n.seg) {
    const s = n.seg, dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = dx * dx + dy * dy;
    const u = L ? Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / L)) : 0;
    return Math.hypot(x - (s.x0 + u * dx), y - (s.y0 + u * dy)) <= tol;
  }
  return false;
}

/**
 * Solve which nodes are anchored.
 * @param {AnchorNode[]} nodes @param {AnchorLink[]} links @param {number} [tol] contact tolerance, px
 * @returns {{anchored: Set<string>, floating: string[], dangling: string[], holds: Map<string, {link: string, by: string[]}[]>}}
 *   holds: for each held node, the links holding it and the node ids at each link's holder end
 */
export function solveAnchors(nodes, links, tol = 3) {
  const at = (x, y) => nodes.filter((n) => nodeContains(n, x, y, tol)).map((n) => n.id);
  const holds = new Map(), dangling = [];
  for (const l of links) {
    const held = l.held ? [l.held] : at(l.x0, l.y0);
    const by = at(l.x1, l.y1).filter((id) => !held.includes(id));
    if (!held.length || !by.length) dangling.push(l.id);
    for (const h of held) { if (!holds.has(h)) holds.set(h, []); holds.get(h).push({ link: l.id, by }); }
  }
  const anchored = new Set(nodes.filter((n) => n.root).map((n) => n.id));
  for (let changed = true; changed;) { // fixed point: anchoring flows up through the links
    changed = false;
    for (const n of nodes) {
      if (anchored.has(n.id)) continue;
      if ((holds.get(n.id) ?? []).some((h) => h.by.some((id) => anchored.has(id)))) { anchored.add(n.id); changed = true; }
    }
  }
  return { anchored, floating: nodes.filter((n) => !anchored.has(n.id)).map((n) => n.id), dangling, holds };
}
