// Drawing for M9's trees and supports with the baked art kit: the stair tree's trunk strip tiled from
// the ground to above the top of the view, its root flare and high canopy, dormant limbs, supports
// as wood boards along their line (posts can carry knee braces), and string lights hung on cup hooks
// with a sag. Same decor inputs as the greybox in entities/stations.js. Milestone: M9.

import { blit } from '../engine.js';
import { STRIP_H, SUPPORT_TH } from './bake-trees.js';
import { lightsPath, supportActive } from '../systems/supports.js';

const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);
const KNEE = 22; // px: knee brace reach along the post and the beam (art only)

/** The stair tree: trunk strip repeated up past the top of the view, roots, canopy. */
export function drawPoplarArt(ctx, kit, d, view) {
  const p = kit.poplar(d), sx = X(p.sx, view);
  if (sx > 680 || sx + d.trunkW < -40) return;
  const top = Math.min(view.y - STRIP_H, p.cy + 40), bottom = p.by + 8;
  for (let y = bottom - STRIP_H; y > top - STRIP_H; y -= STRIP_H) blit(ctx, p.strip, sx, Y(y, view)); // world-locked tiling, never ends
  blit(ctx, p.base, X(p.bx, view), Y(p.by, view));
}

/** The canopy goes after the limbs, so their tips tuck under it. */
export function drawPoplarCanopy(ctx, kit, d, view) {
  const p = kit.poplar(d);
  if (p.cy + p.canopy.height < view.y) return; // above the view
  blit(ctx, p.canopy, X(p.cx, view), Y(p.cy, view));
}

/** A dormant limb (art only until a later phase makes it a surface). */
export function drawLimbArt(ctx, kit, d, view) {
  const l = kit.limb(d);
  blit(ctx, l.img, X(l.x, view), Y(l.y, view));
}

/** A support: a board along (x0, y0) -> (x1, y1); posts with `knees` get two 45-degree knee braces. */
export function drawSupportArt(ctx, kit, sim, d, view) {
  if (!supportActive(sim, d)) return;
  if (d.kind === 'hook') return; // cup hooks draw with the lights
  board(ctx, kit, d.x0, d.y0, d.x1, d.y1, SUPPORT_TH[d.kind] ?? 5, view);
  if (d.kind === 'post' && d.knees) {
    const top = Math.min(d.y0, d.y1), x = d.x0;
    for (const s of d.knees === 'left' ? [-1] : d.knees === 'right' ? [1] : [-1, 1]) board(ctx, kit, x, top + KNEE, x + s * KNEE, top + 2, SUPPORT_TH.knee, view);
  }
}

function board(ctx, kit, x0, y0, x1, y1, th, view) {
  const len = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0)));
  ctx.save();
  ctx.translate(X((x0 + x1) / 2, view), Y((y0 + y1) / 2, view));
  ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
  ctx.drawImage(kit.board(len, th, (len * 7) % 3), -len / 2, -th / 2);
  ctx.restore();
}

/** String lights: the wire with its sag, a bulb every 16 px, a cup hook or bracket at each end. */
export function drawLightsArt(ctx, kit, d, view) {
  const pts = lightsPath(d, 4), cols = ['#ffe7a0', '#ff9a8a', '#a0e0ff', '#ffe7a0', '#b8f0a0'];
  if (pts.every((q) => X(q.x, view) < -10 || X(q.x, view) > 650)) return;
  ctx.fillStyle = '#2a2230';
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.abs(b.x - a.x) / 2));
    for (let k = 0; k < n; k++) ctx.fillRect(X(a.x + ((b.x - a.x) * k) / n, view), Y(a.y + ((b.y - a.y) * k) / n, view) - 1, 2, 1);
  }
  lightsPath(d).forEach((q, k) => {
    const x = X(q.x, view), y = Y(q.y, view);
    if (x < -8 || x > 648) return;
    ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 1, y, 2, 2);
    ctx.fillStyle = cols[k % cols.length]; ctx.fillRect(x, y + 2, 4, 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y + 3, 1, 1);
  });
  if (d.x0 != null) for (const [hx, hy] of [[d.x0, d.y0], [d.x1, d.y1]]) blit(ctx, kit.hook, X(hx, view) - 3, Y(hy, view) - 7);
}
