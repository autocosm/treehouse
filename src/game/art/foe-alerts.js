// How a pest shows its mood, the same for all four: a red "!" over one that is coming for Luke, a
// scared face, an amber and white flash and flying sweat on one that has had a fright and runs, and
// for a hit a white-hot frame that hangs for a beat, then spins away. Its state comes from
// systems/foes.js; feel values are tunables.foes. View only. Milestone: enemy alerts (Mike, 2026-12-23).

import { drawFrame, drawFrameTinted, blitPart, imgW, imgH } from '../engine.js';
import { frameAt } from './sprites.js';
import { pestsOf, threatens } from '../systems/foes.js';

const AMBER = '#ffc61a', HOT = '#ffffff', MARK_H = 24; // px: the "!"
const DROPS = [[-1, 0], [0.55, 0.35], [-0.35, 0.7]]; // sweat: side, start in the cycle

/**
 * What the flash looks like at this moment.
 * @param {object} c the creature @param {number} t sim time @param {object} F tunables.foes
 * @returns {{colour: string, alpha: number}|null}
 */
export function flashOf(c, t, F) {
  const hit = c.hitAt == null ? Infinity : t - c.hitAt, fright = c.spookAt == null ? Infinity : t - c.spookAt;
  if (hit < F.flashTime / 2) return { colour: HOT, alpha: hit < F.hitPause ? 0.9 : 0.55 * (1 - hit / (F.flashTime / 2)) };
  if (fright < F.flashTime) return Math.floor(fright * F.flashRate * 2) % 2 ? null : { colour: AMBER, alpha: 0.75 };
  return null;
}

/**
 * Draw a pest at its feet (screen px) in its normal frame, or its hit or scared one.
 * @param {boolean} hit knocked about right now @returns {object} the frame drawn
 */
export function drawFoe(ctx, sim, atlas, frame, c, x, y, flip, hit = false) {
  const t = sim.t, F = sim.T.foes, f = hit ? frameAt(atlas, 'hit', 0) : c.scared ? frameAt(atlas, 'scared', t, 1.3) : frame, flash = flashOf(c, t, F);
  const put = (px, py) => (flash ? drawFrameTinted(ctx, atlas, f, px, py, flip, flash.colour, flash.alpha) : drawFrame(ctx, atlas, f, px, py, flip));
  if (hit && c.hitAt != null) {
    const u = t - c.hitAt, mid = f.h / atlas.density / 4, still = u < F.hitPause;
    ctx.save();
    ctx.translate(x + (still ? (Math.floor(t * 60) % 2) * 2 - 1 : 0), y - mid); // it shakes for the beat it hangs, then turns over and over
    ctx.rotate(still ? 0 : (Math.sign(c.body?.vx ?? c.knock ?? 1) || 1) * F.spin * (u - F.hitPause));
    put(0, mid);
    ctx.restore();
    return f;
  }
  put(x, y);
  if (c.scared) sweat(ctx, x, y - (c.body?.h ?? 14) - 6, t);
  return f;
}

/** Drops flying off it as it runs. */
function sweat(ctx, x, y, t) {
  for (const [side, at] of DROPS) {
    const u = (t * 2.2 + at) % 1, dx = x + side * (8 + u * 12), dy = y - Math.sin(u * Math.PI) * 8 + u * 6;
    ctx.globalAlpha = 1 - u * 0.7;
    ctx.fillStyle = '#163a5c'; ctx.fillRect(dx - 1.5, dy - 2, 3, 5); ctx.fillStyle = '#9fe0ff'; ctx.fillRect(dx - 1, dy - 1.5, 2, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(dx - 1, dy - 1, 1, 1);
  }
  ctx.globalAlpha = 1;
}

/** The "!" over every pest that is coming for Luke (UI layer, so the dark does not dim it). @param {HTMLCanvasElement|null} mark */
export function drawThreats(ctx, sim, view, mark) {
  for (const f of pestsOf(sim)) {
    if (!threatens(f)) continue;
    const beat = 1 + 0.12 * Math.sin(sim.t * 14), h = MARK_H * beat, x = f.x - view.x, y = Math.max(h + 2, f.top - view.y - sim.T.foes.markRise); // on screen even when the pest is at its top edge
    if (mark) { const w = (h * imgW(mark)) / imgH(mark); blitPart(ctx, mark, 0, 0, imgW(mark), imgH(mark), x - w / 2, y - h, w, h); continue; }
    ctx.fillStyle = '#e3202a'; ctx.fillRect(x - 2, y - h, 4, h * 0.65); ctx.fillRect(x - 2, y - 5, 4, 4);
  }
}
