// Flexing surface: a one-way walkable segment fixed at its root end (x0, y0) that bends under load
// toward its free end (x1, y1) like a cantilever (deflection grows with the square of the distance
// from the root), sways with a 0..1 wind value, and wears when the load's moment is over its
// capacity. It plugs into the same `ramps` list as slopes: `walkable: true` plus its own heightAt(x),
// so bodies stand on it and land on it like terrain. Game-agnostic: the game decides what loads it,
// what capacity it has and what happens when it breaks. Milestone: M13.

/**
 * @param {{x0: number, y0: number, x1: number, y1: number, capacity?: number, stiffness?: number, id?: string}} o
 * root at (x0, y0), free end at (x1, y1)
 */
export function createFlex(o) {
  const f = {
    kind: 'flex', walkable: true, id: o.id, rx0: o.x0, ry0: o.y0, rx1: o.x1, ry1: o.y1,
    x0: Math.min(o.x0, o.x1), x1: Math.max(o.x0, o.x1), y0: 0, y1: 0, // ramp-style bounds (low x first) for slope helpers
    capacity: o.capacity ?? 1, stiffness: o.stiffness ?? 1,
    dip: 0, sway: 0, load: 0, stress: 0, integrity: 1, broken: false,
    /** Along-ness from the root: 0 at the root, 1 at the free end; null outside the span. */
    u(x) { const t = (x - f.rx0) / (f.rx1 - f.rx0 || 1); return t < 0 || t > 1 ? null : t; },
    /** Surface height (feet y) at x, bent by the current dip and sway. */
    heightAt(x) {
      const t = f.u(x);
      if (t === null || f.broken) return null;
      return f.ry0 + (f.ry1 - f.ry0) * t + (f.dip + f.sway) * t * t;
    },
  };
  syncEnds(f);
  return f;
}

function syncEnds(f) { // keep the low-x / high-x ends current for helpers that read y0 / y1
  const a = f.heightAt(f.rx0) ?? f.ry0, b = f.heightAt(f.rx1) ?? f.ry1;
  if (f.rx0 <= f.rx1) { f.y0 = a; f.y1 = b; } else { f.y0 = b; f.y1 = a; }
}

/**
 * One step. Loads are point weights; their moment about the root (weight x along-ness) sets the
 * target dip and the stress (moment / capacity). Over 1, integrity drops at wearRate x overload.
 * @param {ReturnType<typeof createFlex>} f
 * @param {{x: number, w: number}[]} loads
 * @param {number} wind 0..1
 * @param {number} t time in s (sway phase)
 * @param {number} dt
 * @param {{give: number, settle: number, swayAmp: number, swayRate: number, wearRate: number}} p
 * @returns {boolean} true on the step it breaks
 */
export function stepFlex(f, loads, wind, t, dt, p) {
  if (f.broken) return false;
  let moment = 0, load = 0;
  for (const l of loads) { const u = f.u(l.x); if (u !== null) { moment += l.w * u; load += l.w; } }
  f.load = load;
  f.stress = moment / (f.capacity || 1);
  const target = (moment * p.give) / (f.stiffness || 1);
  f.dip += (target - f.dip) * Math.min(1, p.settle * dt);
  f.sway = wind * p.swayAmp * Math.sin(t * p.swayRate + f.rx0 * 0.01);
  if (f.stress > 1) f.integrity = Math.max(0, f.integrity - (f.stress - 1) * p.wearRate * dt);
  syncEnds(f);
  if (f.integrity <= 0) { f.broken = true; return true; }
  return false;
}
