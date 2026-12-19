// Point-and-stick chains (rope bridge, crane rope, cables). Fixed iteration count, so the result is
// deterministic. Both ends pinned; loads pull on the two points around an x; external forces come
// from a callback. heightAt(x) turns the chain into a walkable surface. Milestone: M5.

/**
 * @param {{ax:number, ay:number, bx:number, by:number, segments:number, slack:number, sag?:number}} o
 */
export function createChain({ ax, ay, bx, by, segments, slack, sag = 14 }) {
  const points = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments, x = ax + (bx - ax) * u, y = ay + (by - ay) * u + sag * Math.sin(Math.PI * u);
    points.push({ x, y, ox: x, oy: y, pinned: i === 0 || i === segments });
  }
  const rest = (Math.hypot(bx - ax, by - ay) / segments) * slack;
  return { points, rest, loads: [], motion: 0 };
}

/**
 * Add a downward pull at x for the next step (a body standing on it).
 * @param {ReturnType<typeof createChain>} chain @param {number} x @param {number} force px/s²
 */
export function applyLoad(chain, x, force) { chain.loads.push({ x, force }); }

/**
 * @param {ReturnType<typeof createChain>} chain
 * @param {{gravity: number, damping: number, stiffness: number, iterations: number}} p
 * @param {number} dt
 * @param {(i: number, pt: object) => number} [liftAt] extra vertical acceleration per point (wind)
 */
export function stepChain(chain, p, dt, liftAt) {
  const P = chain.points, d2 = dt * dt;
  const extra = new Array(P.length).fill(0);
  for (const l of chain.loads) {
    for (let i = 0; i < P.length - 1; i++) {
      if (l.x < P[i].x || l.x > P[i + 1].x) continue;
      const f = (l.x - P[i].x) / (P[i + 1].x - P[i].x || 1);
      extra[i] += l.force * (1 - f); extra[i + 1] += l.force * f;
      break;
    }
  }
  chain.loads.length = 0;
  let motion = 0;
  for (let i = 0; i < P.length; i++) {
    const q = P[i];
    if (q.pinned) continue;
    const vx = (q.x - q.ox) * p.damping, vy = (q.y - q.oy) * p.damping;
    q.ox = q.x; q.oy = q.y;
    q.x += vx;
    q.y += vy + (p.gravity + extra[i] + (liftAt ? liftAt(i, q) : 0)) * d2;
    motion += Math.abs(vy);
  }
  for (let it = 0; it < p.iterations; it++) {
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const diff = ((d - chain.rest) / d) * 0.5 * p.stiffness;
      if (!a.pinned) { a.x += dx * diff; a.y += dy * diff; }
      if (!b.pinned) { b.x -= dx * diff; b.y -= dy * diff; }
    }
  }
  chain.motion = motion / Math.max(1, P.length - 2);
}

/** Surface height at x (null outside the chain). */
export function heightAt(chain, x) {
  const P = chain.points;
  if (x < P[0].x || x > P[P.length - 1].x) return null;
  for (let i = 0; i < P.length - 1; i++) {
    if (x > P[i + 1].x) continue;
    const f = (x - P[i].x) / (P[i + 1].x - P[i].x || 1);
    return P[i].y + (P[i + 1].y - P[i].y) * f;
  }
  return P[P.length - 1].y;
}

/** Slope (dy/dx) at x, for footing tilt. */
export function slopeAt(chain, x) {
  const a = heightAt(chain, x - 3), b = heightAt(chain, x + 3);
  return a == null || b == null ? 0 : (b - a) / 6;
}

/** 0..1 motion measure: average point speed per step, scaled. */
export function chainSway(chain, scale = 1.1) { return Math.min(1, chain.motion / scale); }
