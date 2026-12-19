// Kinematic body integration: gravity, velocity caps, stacked state modifiers (multipliers supplied by
// the game), and external forces such as wind. Milestone: M2 (bodies), M5 (forces, riding).

/** @returns {{x:number,y:number,w:number,h:number,vx:number,vy:number,px:number,py:number,forceX:number,forceY:number,dropThrough:boolean,climbing:boolean}} */
export function createBody(x, y, w, h) {
  return { x, y, w, h, vx: 0, vy: 0, px: x, py: y, forceX: 0, forceY: 0, dropThrough: false, climbing: false };
}

/** Remember the previous position for render interpolation. Call at the start of a step. */
export function snapshot(body) { body.px = body.x; body.py = body.y; }

/**
 * Apply gravity and forces, then cap velocity so no body moves more than maxStep px per step.
 * @param {ReturnType<typeof createBody>} body
 * @param {{gravity: number, maxFall: number, maxStep: number, gravityScale?: number}} p
 * @param {number} dt
 */
export function integrate(body, p, dt) {
  body.vy += (p.gravity * (p.gravityScale ?? 1) + body.forceY) * dt;
  body.vx += body.forceX * dt;
  if (body.vy > p.maxFall) body.vy = p.maxFall;
  const cap = p.maxStep / dt;
  if (body.vx > cap) body.vx = cap; else if (body.vx < -cap) body.vx = -cap;
  if (body.vy > cap) body.vy = cap; else if (body.vy < -cap) body.vy = -cap;
  body.forceX = 0; body.forceY = 0;
}

/**
 * Multiply named modifier sets together: [{speed: 0.7}, {speed: 0.9, jump: 0.8}] -> {speed: 0.63, jump: 0.8}.
 * @param {Record<string, number>[]} mods
 */
export function combineModifiers(mods) {
  const out = {};
  for (const m of mods) for (const k in m) out[k] = (out[k] ?? 1) * m[k];
  return out;
}

/** Interpolated draw position. */
export function lerpPos(body, alpha) {
  return [body.px + (body.x - body.px) * alpha, body.py + (body.y - body.py) * alpha];
}
