// Build socket: a slot that accepts one material kind (`count` of them), costs supplies, and needs
// other sockets filled first (`requires`). Holding interact with the right item builds it (an
// interruptible hold, faster but weaker when rushed). When full, it applies its addition and sets a
// checkpoint. Level 4: a socket can name its prompt `verb` ("Lay cable", "Pull start"), its own hold
// `time` in s, and `needsPower` (the switch: only once power reaches it). Milestone: M3, Level 4.
// M14: a `requires` entry "prune:<limb id>" holds the socket shut until that limb is down (limb.js clears it).

import { FONTS } from '../ui/fonts.js';

/** @returns {number} entity id */
export function spawnSocket(world, def) {
  return world.spawn({
    socket: {
      id: def.id, accepts: def.accepts, need: def.count ?? 1, have: 0, filled: false,
      addition: def.addition, required: def.required !== false, requires: def.requires ?? [],
      cost: def.cost ?? {}, x: def.x, y: def.y, w: def.w ?? 64, quality: 1, ghost: def.ghost ?? null,
      verb: def.verb ?? 'Build', time: def.time ?? null, needsPower: !!def.needsPower, play: def.play ?? false, // not built by hand: M19 played at the drums (true), M20 the movie ('movie'), M21 the hot tub's water ('tub') and the leaves ('leaves')
    },
  }, ['socket']);
}

/** Is a socket open for building (not filled, prerequisites done)? */
export function socketOpen(world, s) {
  if (s.filled) return false;
  return s.requires.every((rid) => {
    if (rid.startsWith('prune:') || rid.startsWith('weather:') || rid.startsWith('inspection:')) return false; // M14: that limb is still in the way; M17: the storm isn't through (systems/weather.js); M21: nothing is signed yet (systems/inspection.js)
    for (const id of world.query('socket')) { const o = world.get(id, 'socket'); if (o.id === rid) return o.filled; }
    return true;
  });
}

/** Open sockets that take what Luke is carrying (or, empty-handed, rope-only ones). */
export function targetsFor(world, carry) {
  const out = [];
  for (const id of world.query('socket')) {
    const s = world.get(id, 'socket');
    if (!socketOpen(world, s)) continue;
    if (carry ? s.accepts === carry.kind : false) out.push(s);
  }
  return out;
}

/** Where to build next, marked even with empty hands: the main goal's open sockets, then, once the main goal is done, whatever else is left on the list. */
export function goalSockets(world) {
  const open = { main: [], rest: [] };
  let mainLeft = false;
  for (const id of world.query('socket')) {
    const s = world.get(id, 'socket');
    if (s.required && !s.filled) mainLeft = true;
    if (socketOpen(world, s)) (s.required ? open.main : open.rest).push(s);
  }
  return mainLeft ? open.main : open.rest;
}

/**
 * Open sockets: dashed slot. The next goals (goalSockets) get a white "build here" arrow. When Luke carries what one takes, a bobbing arrow marks it and its
 * `ghost` (a preview of the finished piece, e.g. the string lights' hooks and line) shows.
 * Locked sockets for the carried item show faintly with a lock. Milestone: M3, M6 (targets).
 */
export function drawSockets(ctx, world, view, t, carry = null) {
  const goals = goalSockets(world);
  for (const id of world.query('socket')) {
    const s = world.get(id, 'socket');
    if (s.filled || typeof s.play === 'string') continue; // M20: nothing gets built there
    const open = socketOpen(world, s), wanted = carry && s.accepts === carry.kind, goal = goals.includes(s);
    if (!open && !wanted) continue;
    const x = Math.round(s.x - view.x), y = Math.round(s.y - view.y);
    const on = Math.floor(t * 3) % 2 === 0;
    ctx.save();
    if (!open) ctx.globalAlpha = 0.35;
    if (s.ghost && (wanted || goal || !open)) drawGhost(ctx, s, x, y, t);
    ctx.strokeStyle = wanted && open ? (on ? '#fff3a0' : '#ffd24a') : on ? '#ffffff' : '#9fd0ff';
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x + 0.5, y - 7.5, s.w - 1, 8);
    ctx.setLineDash([]);
    if (s.need > 1) { FONTS.body.draw(ctx, `${s.have}/${s.need}`, x + 2, y - 19); }
    if (wanted || goal) {
      const ax = x + s.w / 2, ay = y - 40 - Math.round(Math.sin(t * 5) * 3);
      ctx.fillStyle = wanted ? (open ? '#ffd24a' : '#9a9aa8') : '#ffffff';
      ctx.beginPath(); ctx.moveTo(ax - 6, ay); ctx.lineTo(ax + 6, ay); ctx.lineTo(ax, ay + 8); ctx.closePath(); ctx.fill();
      ctx.fillRect(ax - 2, ay - 8, 4, 8);
      if (!open) { FONTS.body.draw(ctx, 'later', ax, ay - 19, '#e8e0d0', 'center'); }
    }
    ctx.restore();
  }
}

function drawGhost(ctx, s, x, y, t) {
  const g = s.ghost, gy = Math.round(g.y - s.y) + y;
  ctx.strokeStyle = 'rgba(255,240,160,0.8)'; ctx.fillStyle = 'rgba(255,240,160,0.8)';
  if (g.type === 'lights') { // two hook posts and the sag of the string
    ctx.fillRect(x, gy, 3, y - gy); ctx.fillRect(x + s.w - 3, gy, 3, y - gy);
    ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(x + 1, gy); ctx.quadraticCurveTo(x + s.w / 2, gy + 16, x + s.w - 1, gy); ctx.stroke(); ctx.setLineDash([]);
    return;
  }
  if (g.type === 'deck') { // the plank section the beam becomes (overhead when g.y is above the socket: the loft)
    ctx.setLineDash([3, 3]); ctx.strokeRect(x + 0.5, gy + 0.5, s.w - 1, g.h ?? 10); ctx.setLineDash([]);
    return;
  }
  if (g.type === 'ladder') { // rails and rungs up to g.y
    ctx.setLineDash([2, 3]); ctx.strokeRect(x + 6.5, gy + 0.5, s.w - 13, y - gy - 1); ctx.setLineDash([]);
    for (let ry = gy + 8; ry < y; ry += 12) ctx.fillRect(x + 7, ry, s.w - 14, 1);
    return;
  }
  if (g.type === 'flight') { // M10: the stair the stringer becomes, from foot to top (world coords)
    const X = (v) => Math.round(v - s.x) + x + 0.5, Y = (v) => Math.round(v - s.y) + y + 0.5;
    ctx.setLineDash([4, 3]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(g.x0), Y(g.y0)); ctx.lineTo(X(g.x1), Y(g.y1)); ctx.stroke();
    ctx.lineWidth = 1; ctx.setLineDash([]);
    return;
  }
  if (g.type === 'lamp') { ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(x + s.w / 2, gy + 8, 8, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); return; }
  ctx.setLineDash([2, 3]); ctx.strokeRect(x + 0.5, gy + 0.5, s.w - 1, y - gy - 1); ctx.setLineDash([]);
  void t;
}
