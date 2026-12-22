// Thought bubbles over things Luke can pick up (Mike, 2026-12-22): loose items on the ground and
// the wearables (hard hat, gloves, rubber gloves), so they read from across the yard. A bubble
// holds the item's picture and trails two small puffs down to it; it bobs, fades in from
// tunables.ui.bubbleRange px away, and hides once the L prompt takes over (in reach) or while his
// hands are full (except wearables). World-anchored, drawn in screen space by ui/hud-layout.js.
// M14: crow loot (dropped nails or tape) gets one too.

import { itemIcon } from './hud-bottom.js';

const WEARABLE = new Set(['hat', 'gloves', 'rubber']);

/** Everything a bubble should mark: [{x, y (top of the thing), kind}] */
export function bubbleTargets(sim) {
  const out = [], { world } = sim;
  for (const id of world.query('item', 'body')) {
    const b = world.get(id, 'body'), it = world.get(id, 'item');
    if (it.kind === 'board') continue; // the board is ridden, not carried off by L; it reads on its own
    out.push({ x: b.x + b.w / 2, y: b.y, kind: it.kind, wear: false });
  }
  for (const id of world.query('pickup')) {
    const q = world.get(id, 'pickup');
    if (!q.taken && WEARABLE.has(q.kind) && !sim.player.armor[q.kind]) out.push({ x: q.x, y: q.y - 14, kind: q.kind, wear: true });
    if (!q.taken && q.kind === 'loot') out.push({ x: q.x, y: q.y - 8, kind: 'loot', wear: true }); // M14: what a crow dropped (shows with full hands too)
  }
  return out;
}

/** Draw the bubbles (screen space; `view` is the camera offset). */
export function drawPickupBubbles(ctx, sim, view, kit, colours = {}) {
  const U = sim.T.ui, p = sim.player, fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
  for (const q of bubbleTargets(sim)) {
    if (p.carry && !q.wear) continue;
    const d = Math.hypot(q.x - fx, q.y - fy);
    if (d > U.bubbleRange || d < U.bubbleHide) continue;
    const a = Math.min(1, (U.bubbleRange - d) / (U.bubbleRange * 0.3));
    const bob = Math.round(Math.sin(sim.t * U.bubbleBobRate + q.x * 0.05) * U.bubbleBob);
    const sx = Math.round(q.x - view.x), sy = Math.round(q.y - view.y) - U.bubbleLift + bob;
    if (sx < -30 || sx > 670 || sy < -30 || sy > 390) continue;
    ctx.globalAlpha = a;
    puff(ctx, sx + 3, sy + 18, 2); puff(ctx, sx + 1, sy + 13, 3);
    const w = 26, h = 18, x = sx - w / 2, y = sy - h;
    ctx.fillStyle = '#2a2236'; ctx.fillRect(x + 1, y - 1, w - 2, h + 2); ctx.fillRect(x - 1, y + 1, w + 2, h - 2); ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fbf6ea'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4);
    itemIcon(ctx, kit, q.kind, sx, y + h / 2, w - 6, h - 6, colours);
    ctx.globalAlpha = 1;
  }
}

function puff(ctx, x, y, r) {
  ctx.fillStyle = '#2a2236'; ctx.fillRect(x - r - 1, y - r, (r + 1) * 2, r * 2); ctx.fillRect(x - r, y - r - 1, r * 2, (r + 1) * 2);
  ctx.fillStyle = '#fbf6ea'; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
