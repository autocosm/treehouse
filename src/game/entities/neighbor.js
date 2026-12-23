// The neighbor over the fence: pops up when anger peaks (neighborAnger.js) and says a one-liner,
// then ducks back down. Pure comic relief; the HOA comes later. Milestone: M4.
// M19 (Level 10): with the neighbor out in the yard (neighbor-yard.js) nobody is behind the fence.

import { FONTS } from '../ui/fonts.js';

export function spawnNeighbor(sim, def) {
  const n = { x: def.x, y: def.y, up: 0, line: '' };
  sim.neighbor = n;
  sim.events.on('neighbor:appear', ({ line }) => { if (n.yard) return; n.up = 3.5; n.line = line; });
  sim.events.on('neighbor:say', ({ line }) => { if (n.yard) return; n.up = 4; n.line = line; });
  return n;
}

export function updateNeighbor(n, dt) { if (n) n.up = Math.max(0, n.up - dt); }

export function drawNeighbor(ctx, n, view) {
  if (!n) return;
  const x = Math.round(n.x - view.x), y = Math.round(n.y - view.y);
  ctx.fillStyle = '#8a6a4a'; ctx.fillRect(x - 40, y - 56, 80, 56); // fence
  if (n.up <= 0) return;
  const rise = Math.min(1, n.up * 3, (3.5 - Math.min(3.5, n.up)) * 6 + 0.01);
  ctx.fillStyle = '#e0b090'; ctx.fillRect(x - 10, y - 56 - Math.round(22 * rise), 20, 22);
  ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x - 10, y - 56 - Math.round(22 * rise), 20, 5);
  if (rise > 0.9) {
    const w = FONTS.body.measure(n.line) + 8;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - w / 2, y - 100, w, 14);
    FONTS.body.draw(ctx, n.line, x - w / 2 + 4, y - 97, '#2a2236');
  }
}
