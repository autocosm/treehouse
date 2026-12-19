// Seeded random numbers (mulberry32) so the simulation stays deterministic.
// Never use the global random function in simulation code; render-only effects may use their own rng.

/**
 * @param {number} seed
 * @returns {{next: () => number, range: (a: number, b: number) => number, int: (n: number) => number, pick: <T>(arr: T[]) => T, state: () => number}}
 */
export function createRng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (n) => Math.floor(next() * n),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    state: () => a,
  };
}

/** Stateless 2D hash in [0,1), for noise and procedural art. */
export function hash2(x, y, seed = 0) {
  let n = (x | 0) * 374761393 + (y | 0) * 668265263 + seed * 1442695041;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
