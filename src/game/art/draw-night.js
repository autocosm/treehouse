// Level 6 art (M15): the coyote on its sheet (trot, stand, stalk, coil, pounce, snap, skid, howl, eyes that catch the light at
// night), the electric winch (motor and drum on the main
// platform, a sheave arm on the second storey's edge, the hook and its load), stair gates, the
// motion floodlight (its cone when lit), the crow's nest's telescope and weather vane.
// Everything but the coyote also draws in the greybox, with `kit` null. Same inputs as the sim state in entities/coyote.js, pulley.js,
// nest.js and systems/power.js. Milestone: M15.

import { blit, blitPart, stand, imgW, imgH } from '../engine.js';
import { frameAt } from './sprites.js';
import { drawFoe } from './foe-alerts.js';
import { drawCarried } from './draw-world.js';
import { rope, wheel, box } from './draw-lines.js';
import { FONTS } from '../ui/fonts.js';

const X = (x, v) => Math.round(x - v.x), Y = (y, v) => Math.round(y - v.y);
const px = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

const COYOTE = { crouch: 'crouch', lunge: 'pounce', snap: 'snap', skid: 'skid', stalk: 'stalk', howl: 'howl' };
/** The coyote: a trot, a stand, a crouched stalk, its attacks; its eyes glint after dark. */
export function drawCoyotesArt(ctx, kit, sim, view, t) {
  const dark = 1 - (sim.values.light ?? 1), K = kit.coyote;
  for (const id of sim.world.query('coyote')) {
    const c = sim.world.get(id, 'coyote'), st = c.fsm.state;
    if (st === 'den') continue;
    const b = c.body, x = b.x + b.w / 2 - view.x, y = b.y + b.h - view.y, moving = Math.abs(b.vx) > 8;
    const clip = COYOTE[st] ?? (moving ? 'trot' : 'stand');
    const f = frameAt(K, clip, t, st === 'flee' ? 1.5 : 1);
    const shown = drawFoe(ctx, sim, K, f, c, x, y + 1, c.face < 0, st === 'thwacked');
    if (dark > 0.5 && shown === f && f.eye) px(ctx, '#ffe870', Math.round((x + f.eye[0] * (c.face < 0 ? -1 : 1)) * 2) / 2 - 1, Math.round((y + 1 + f.eye[1]) * 2) / 2 - 0.5, 2, 1.5);
  }
}

/** The electric winch: motor and drum on the platform, rope up to a sheave arm on the storey's edge, the hook and its load. */
export function drawWinchArt(ctx, kit, sim, view, colours) {
  const k = sim.winch;
  if (!k) return;
  const x = X(k.x, view), top = Y(k.top, view), gy = Y(k.ground, view), hy = Y(k.y - k.h, view);
  rope(ctx, [[x + 3, top - 3], [x + 3, gy - 14]], 1.5);
  if (kit) stand(ctx, kit.items.winch, x - 6, gy + 1); else box(ctx, x - 20, gy - 16, 28, 16, '#4a5662');
  box(ctx, x - 24, gy - 26, 4, 4, sim.power?.live ? '#7fe07a' : '#a04030');                                           // the power light
  if (kit) blit(ctx, kit.timber(36, 9, 1), x - 24, top - 11); else box(ctx, x - 18, top - 6, 30, 4, '#5a4632');        // sheave arm off the storey
  wheel(ctx, x, top - 4, 5.5);
  rope(ctx, [[x - 2, top], [x - 2, hy]], 1.5);
  ctx.strokeStyle = '#1c1a20'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x - 1, hy + 4, 3, -1.4, 2.6); ctx.stroke();
  ctx.strokeStyle = '#d04a34'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.lineWidth = 1;                                   // the hook
  k.stack.forEach((it, i) => drawCarried(ctx, kit, it.kind, x, Y(k.y, view) - i * 9, colours));
  if (k.hoisting) { const s = Math.floor(sim.t * 12) % 2; px(ctx, '#fff4a0', x - 10 + s, gy - 36, 2, 1); }
}

/** Stair gates: a little picket gate at a flight's foot. */
export function drawGatesArt(ctx, sim, view, kit = null) {
  for (const g of sim.gates?.values() ?? []) {
    const x = X(g.x, view), y = Y(g.y, view);
    if (kit) { stand(ctx, kit.sprites.gate, x - 1, y + 1); continue; }
    for (const dx of [-15, 10]) box(ctx, x + dx, y - 30, 5, 30, '#8a5a34');
    for (const dy of [-23, -10]) box(ctx, x - 10, y + dy, 20, 4, '#d8c8a4');
    for (let i = 0; i < 4; i++) box(ctx, x - 9 + i * 5, y - 27, 3.5, 25, '#f4ecd8');
  }
}

/** The motion floodlight on the stair tree; its cone over the yard while lit. */
export function drawFloodlightArt(ctx, sim, view, kit = null) {
  for (const d of sim.power?.devices ?? []) {
    if (d.kind !== 'floodlight') continue;
    const x = X(d.x, view), y = Y(d.y, view);
    if (d.lit > 0) {
      ctx.fillStyle = 'rgba(255,244,200,0.12)'; ctx.beginPath();
      ctx.moveTo(x - 4, y + 4); ctx.lineTo(X(d.x0, view), Y(d.groundY, view)); ctx.lineTo(X(d.x1, view), Y(d.groundY, view)); ctx.closePath(); ctx.fill();
    }
    if (kit) { stand(ctx, kit.sprites[d.lit > 0 ? 'floodlight' : 'floodlightOff'], x, y + 12); continue; }
    box(ctx, x - 2, y - 3, 10, 4, '#4a4c56'); box(ctx, x - 9, y - 1, 11, 9, '#34363e'); box(ctx, x - 11, y, 2, 7, d.lit > 0 ? '#fffbe0' : '#8a8a80');
    box(ctx, x + 2, y + 3, 4, 4, '#c04030'); // the motion sensor's eye
  }
}

/** The crow's nest's fittings: a brass telescope on a tripod, a weather vane on the mast. */
export function drawNestArt(ctx, kit, sim, view, t) {
  const N = sim.nest;
  if (N?.scope) {
    const x = X(N.scope.x, view), y = Y(N.scope.y, view);
    if (kit) stand(ctx, kit.sprites.telescope, x, y + 1); else { box(ctx, x - 1, y - 14, 2, 14, '#5a4632'); box(ctx, x - 9, y - 20, 18, 4, '#c8a040'); }
    if (Math.floor(t * 2) % 6 === 0) px(ctx, '#ffffff', x + 14, y - 34, 2, 2);
  }
  if (N?.vane) {
    const x = X(N.vane.x, view), y = Y(N.vane.y, view), a = Math.max(-1, Math.min(1, N.vane.angle));
    if (kit) { drawVane(ctx, kit, x, y, a); return; }
    box(ctx, x - 0.5, y, 2, 86, '#5a5e68');                                                // the mast pole above the nest
    px(ctx, '#3a3a40', x - 8, y + 8, 17, 1); px(ctx, '#3a3a40', x, y + 4, 1, 9);
    FONTS.small.draw(ctx, 'W', x - 11, y + 5, '#e8e0c8', 'center'); FONTS.small.draw(ctx, 'E', x + 12, y + 5, '#e8e0c8', 'center');
    const len = Math.round(9 * Math.abs(a) + 3), dir = a >= 0 ? 1 : -1;
    px(ctx, '#202024', x - len * dir, y - 1, len * 2, 2);                               // the arrow swings with the wind
    px(ctx, '#202024', x + len * dir - (dir > 0 ? 0 : 2), y - 3, 3, 6);                  // its head points downwind
    px(ctx, '#c04030', x - len * dir - (dir > 0 ? 3 : 0), y - 3, 3, 4);                  // the tail fin
  }
}

/** The rooster on the mast: he turns as the wind swings round, so his picture narrows and flips; the arrow points downwind. */
function drawVane(ctx, kit, x, y, a) {
  const img = kit.sprites.vane, w = imgW(img), h = imgH(img), turn = (a >= 0 ? 1 : -1) * (0.35 + 0.65 * Math.min(1, Math.abs(a) * 1.6));
  blit(ctx, kit.timber(5, 84, 2), x - 2, y + 6);
  ctx.save(); ctx.translate(x + 0.5, y + 10 - h); ctx.scale(turn, 1); blitPart(ctx, img, 0, 0, w, h, -w / 2, 0); ctx.restore();
  FONTS.small.draw(ctx, 'W', x - 11, y + 8, '#f4ead0', 'center'); FONTS.small.draw(ctx, 'E', x + 12, y + 8, '#f4ead0', 'center');
}
