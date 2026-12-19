// Build socket: a slot that accepts one material kind (`count` of them), costs supplies, and needs
// other sockets filled first (`requires`). Holding interact with the right item builds it (an
// interruptible hold, faster but weaker when rushed). When full, it applies its addition and sets a
// checkpoint. Milestone: M3.

/** @returns {number} entity id */
export function spawnSocket(world, def) {
  return world.spawn({
    socket: {
      id: def.id, accepts: def.accepts, need: def.count ?? 1, have: 0, filled: false,
      addition: def.addition, required: def.required !== false, requires: def.requires ?? [],
      cost: def.cost ?? {}, x: def.x, y: def.y, w: def.w ?? 64, quality: 1,
    },
  }, ['socket']);
}

/** Is a socket open for building (not filled, prerequisites done)? */
export function socketOpen(world, s) {
  if (s.filled) return false;
  return s.requires.every((rid) => {
    for (const id of world.query('socket')) { const o = world.get(id, 'socket'); if (o.id === rid) return o.filled; }
    return true;
  });
}

export function drawSockets(ctx, world, view, t) {
  for (const id of world.query('socket')) {
    const s = world.get(id, 'socket');
    if (s.filled || !socketOpen(world, s)) continue;
    const x = Math.round(s.x - view.x), y = Math.round(s.y - view.y);
    const on = Math.floor(t * 3) % 2 === 0;
    ctx.strokeStyle = on ? '#ffffff' : '#9fd0ff';
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x + 0.5, y - 7.5, s.w - 1, 8);
    ctx.setLineDash([]);
    if (s.need > 1) { ctx.fillStyle = '#ffffff'; ctx.font = '8px monospace'; ctx.fillText(`${s.have}/${s.need}`, x + 2, y - 12); }
  }
}
