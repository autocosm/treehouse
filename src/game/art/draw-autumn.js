// Level 5 art (M14), drawn over the art kit: the birds (crow and hawk: perched,
// flapping, diving, a crow with a glint of loot), the loot crows drop (a little pile of nails or a tape roll with a sparkle), the
// block and tackle (a rope over a block lashed to W1's end, a hook and its sling of lumber) and the
// falling leaves of a level with `leaves` (screen space, drifting with the wind). Same inputs as
// the greybox draws in entities/birds.js and entities/pulley.js. Milestone: M14.

import { blit } from '../engine.js';
import { frameAt } from './sprites.js';
import { drawFoe } from './foe-alerts.js';
import { drawWindlass } from './luke-props.js';
import { drawCarried } from './draw-world.js';
import { BIRDS } from '../entities/birds.js';
import { rope, wheel } from './draw-lines.js';

const X = (x, v) => Math.round(x - v.x), Y = (y, v) => Math.round(y - v.y);
const px = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

const DIVE_DRAWN = Math.PI / 4; // the slant the dive frame is drawn at
/** Crows and hawks: perched, beating their wings, hovering, or folded in a dive along its slant; a glint under the beak when carrying loot. */
export function drawBirdsArt(ctx, kit, sim, view, t) {
  for (const kind of BIRDS) for (const e of sim.world.query(kind)) {
    const c = sim.world.get(e, kind), atlas = kit[kind], st = c.state, fly = st !== 'perch', x = c.x - view.x, y = c.y - view.y;
    if (st === 'dive' && !(c.tumble > 0)) {
      ctx.save(); ctx.translate(x, y); ctx.rotate((c.angle - DIVE_DRAWN) * (c.face > 0 ? 1 : -1));
      drawFoe(ctx, sim, atlas, frameAt(atlas, 'dive', t), c, 0, 14, c.face <= 0); ctx.restore();
      continue;
    }
    const clip = st === 'hover' ? 'hover' : st === 'pull' && c.t < 0.18 ? 'strike' : fly ? 'fly' : 'perch';
    drawFoe(ctx, sim, atlas, frameAt(atlas, clip, t + c.x * 0.01), c, x, y + (fly ? 6 : 4), c.face <= 0, c.tumble > 0);
    if (fly && c.loot) { const f = c.face > 0 ? 1 : -1; px(ctx, '#d8dce8', Math.round(x + f * 15), Math.round(y) - 2, 3, 2); if (Math.floor(t * 6) % 2) px(ctx, '#ffffff', Math.round(x + f * 16), Math.round(y) - 4); }
  }
}

/** Dropped loot: a few nails (or a roll of tape) with a sparkle so it reads from afar. */
export function drawLootArt(ctx, sim, view, t) {
  for (const e of sim.world.query('pickup')) {
    const q = sim.world.get(e, 'pickup');
    if (q.taken || q.kind !== 'loot') continue;
    const x = X(q.x, view), y = Y(q.y, view);
    if (q.tape) { px(ctx, '#5a5a62', x - 5, y - 6, 10, 6); px(ctx, '#9a9aa8', x - 3, y - 5, 6, 4); px(ctx, '#3a3a42', x - 1, y - 4, 2, 2); }
    else for (let i = 0; i < Math.min(5, q.nails ?? 2); i++) { px(ctx, '#b8bcc8', x - 6 + i * 3, y - 3 - (i % 2), 1, 3); px(ctx, '#e0e4ee', x - 7 + i * 3, y - 4 - (i % 2), 3, 1); }
    const s = Math.floor(t * 4 + q.x) % 4;
    if (s < 2) { px(ctx, '#fffbe0', x + 3, y - 10 + s, 1, 3); px(ctx, '#fffbe0', x + 2, y - 9 + s, 3, 1); }
  }
}

/** Block and tackle: block lashed to the landing's end, a doubled rope, the hook and its sling. */
export function drawTackleArt(ctx, kit, sim, view) {
  const k = sim.tackle;
  if (!k) return;
  const x = X(k.x, view), top = Y(k.top, view), sx = X(k.x + (k.sway ?? 0), view), hy = Y(k.y - k.h, view);
  blit(ctx, kit.timber(30, 9, 2), x - 24, top - 7);                                       // the outrigger off the landing
  for (const dx of [-2.5, 2.5]) rope(ctx, [[x + dx, top + 6], [sx + dx, hy]], 1.5);
  drawWindlass(ctx, kit, k, view, sim.T, sim.player.cranking === k);
  wheel(ctx, x, top + 5, 6); wheel(ctx, sx, hy + 1, 5);                                    // upper and lower block
  ctx.strokeStyle = '#1c1a20'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, hy + 9.5, 3, -1.2, 2.6); ctx.stroke();
  ctx.strokeStyle = '#b4bcc8'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.lineWidth = 1;       // the hook
  k.stack.forEach((it, i) => drawCarried(ctx, kit, it.kind, sx, hy + 20 - i * 9));
  if (k.stack.length) { const y = hy + 20 - (k.stack.length - 1) * 9 - 5; rope(ctx, [[sx - 14, y], [sx, hy + 11], [sx + 14, y]], 1.5); }
}

const LEAF = ['#c0702a', '#d89a3a', '#a84a22', '#e0b040'];
/** Falling leaves over the view, more in wind; their count follows the level's leaf fall. */
export function drawLeaves(ctx, sim, VIEW, view, t) {
  const rate = sim.level.def.leaves?.rate;
  if (!rate) return;
  const wind = sim.values.wind ?? 0, n = Math.round(18 + 30 * wind);
  for (let i = 0; i < n; i++) {
    const a = (i * 97.13) % 1, b = (i * 53.71) % 1, fall = 18 + 22 * b, drift = (10 + 70 * wind) * (0.6 + a);
    const yy = (b * VIEW.h + t * fall - view.y * 0.2) % (VIEW.h + 20), xx = (a * VIEW.w + t * drift + Math.sin(t * 1.7 + i) * 10 - view.x * 0.2) % (VIEW.w + 20);
    const x = Math.round(((xx % (VIEW.w + 20)) + VIEW.w + 20) % (VIEW.w + 20)) - 10, y = Math.round(((yy % (VIEW.h + 20)) + VIEW.h + 20) % (VIEW.h + 20)) - 10;
    const flip = Math.floor(t * 3 + i) % 2;
    px(ctx, LEAF[(i + 2) % 4], x, y, flip ? 4 : 2.5, flip ? 2.5 : 4); px(ctx, LEAF[i % 4], x + 0.5, y + 0.5, flip ? 3 : 1.5, flip ? 1.5 : 3);
  }
}
