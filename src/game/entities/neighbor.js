// The neighbor over the fence: pops up when anger peaks (neighborAnger.js) and says a one-liner,
// then ducks back down. Pure comic relief; the HOA comes later. Milestone: M4.

export function spawnNeighbor(sim, def) {
  const n = { x: def.x, y: def.y, up: 0, line: '' };
  sim.neighbor = n;
  sim.events.on('neighbor:appear', ({ line }) => { n.up = 3.5; n.line = line; });
  sim.events.on('neighbor:say', ({ line }) => { n.up = 4; n.line = line; });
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
    ctx.font = '8px monospace';
    const w = ctx.measureText(n.line).width + 8;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - w / 2, y - 100, w, 14);
    ctx.fillStyle = '#2a2236'; ctx.fillText(n.line, x - w / 2 + 4, y - 90);
  }
}
