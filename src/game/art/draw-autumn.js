// Level 5 art (M14), painted in place like the other prop draws: crows (perched, flapping, carrying
// a glint of loot), the loot they drop (a little pile of nails or a tape roll with a sparkle), the
// block and tackle (a rope over a block lashed to W1's end, a hook and its sling of lumber) and the
// falling leaves of a level with `leaves` (screen space, drifting with the wind). Same inputs as
// the greybox draws in entities/crow.js and entities/pulley.js. Milestone: M14.

import { drawCarried } from './draw-world.js';

const X = (x, v) => Math.round(x - v.x), Y = (y, v) => Math.round(y - v.y);
const px = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

/** Crows: a perched pose, or two wing frames in flight; a glint under the beak when carrying loot. */
export function drawCrowsArt(ctx, sim, view, t) {
  for (const e of sim.world.query('crow')) {
    const c = sim.world.get(e, 'crow'), x = X(c.x, view), y = Y(c.y, view), f = c.face > 0 ? 1 : -1;
    const B = '#16141c', H = '#34304a';
    ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
    if (c.state === 'perch') {
      px(ctx, B, -6, -6, 11, 7); px(ctx, B, 3, -9, 5, 5); px(ctx, H, -5, -5, 6, 1);  // body, head, sheen
      px(ctx, B, -10, -4, 5, 2); px(ctx, '#3a3a40', 8, -7, 3, 2); px(ctx, '#e8e0c0', 5, -8);  // tail, beak, eye
      px(ctx, '#3a3a40', -2, 1, 1, 3); px(ctx, '#3a3a40', 1, 1, 1, 3);                // legs
    } else {
      const up = Math.floor(t * 9 + c.x) % 2 === 0;
      px(ctx, B, -7, -3, 13, 5); px(ctx, B, 5, -5, 5, 4); px(ctx, H, -5, -3, 8, 1);
      px(ctx, B, -11, -2, 4, 2); px(ctx, '#3a3a40', 10, -4, 3, 2); px(ctx, '#e8e0c0', 7, -4);
      if (up) { px(ctx, B, -4, -9, 7, 6); px(ctx, B, -2, -12, 4, 3); }   // wings up
      else { px(ctx, B, -5, 1, 8, 4); px(ctx, B, -3, 5, 5, 2); }         // wings down
      if (c.loot) { px(ctx, '#d8dce8', 9, -1, 3, 2); if (Math.floor(t * 6) % 2) px(ctx, '#ffffff', 10, -3); }
    }
    ctx.restore();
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
  px(ctx, '#5a3e2a', x - 18, top - 4, 22, 4); px(ctx, '#8a6a44', x - 18, top - 4, 22, 1);   // the outrigger off the landing
  px(ctx, '#7a7f8a', x - 4, top - 2, 8, 9); px(ctx, '#b8bcc8', x - 3, top - 1, 6, 3); px(ctx, '#3a3e48', x - 1, top + 3, 2, 2); // block
  ctx.strokeStyle = '#d8c090';
  for (const dx of [-2, 2]) { ctx.beginPath(); ctx.moveTo(x + dx + 0.5, top + 6); ctx.lineTo(sx + dx + 0.5, hy); ctx.stroke(); }
  px(ctx, '#7a7f8a', sx - 3, hy - 1, 6, 5); px(ctx, '#9aa4b0', sx - 1, hy + 4, 2, 4); px(ctx, '#9aa4b0', sx - 1, hy + 7, 4, 2); // lower block, hook
  k.stack.forEach((it, i) => drawCarried(ctx, kit, it.kind, sx, hy + 12 - i * 6));
  if (k.stack.length) { ctx.strokeStyle = '#c8b080'; ctx.beginPath(); ctx.moveTo(sx - 10.5, hy + 12 - (k.stack.length - 1) * 6); ctx.lineTo(sx + 0.5, hy + 8); ctx.lineTo(sx + 10.5, hy + 12 - (k.stack.length - 1) * 6); ctx.stroke(); }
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
    px(ctx, LEAF[i % 4], x, y, flip ? 3 : 2, flip ? 2 : 3);
  }
}
