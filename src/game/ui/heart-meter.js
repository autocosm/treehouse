// The heart meter: Luke's hearts from the drawn sheet (assets/sprites/hearts), each emptying a quarter
// at a time clockwise from the top. It moves so a glance is enough: lost quarters flash white and the
// heart jolts, healed ones swell, a new container bursts into place, and the last heart beats when he
// is nearly out. View only. Feel values: tunables.heartMeter. Without the sheet: a pixel heart.
// Milestone: M3 (pixel hearts), redrawn for Mike 2026-12-23.

import { blitPart, imgW, imgH } from '../engine.js';

/** Width of one heart and its gap, px. */
export const HEART_W = 18, HEART_STEP = 19;
// the quarters lost in turn: top right, bottom right, bottom left, top left (as fractions of the picture)
const QUADS = [[0.5, 0], [0.5, 0.5], [0, 0.5], [0, 0]];
// 7x7 pixel heart for the greybox: k outline, r fill
const PIXELS = ['.kk.kk.', 'krrkrrk', 'krrrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'];

/** Quarters left in heart `i` (0..4). */
export const quartersIn = (quarters, i) => Math.max(0, Math.min(4, quarters - i * 4));

/** One heart at its top left with `q` quarters (0..4) filled. @param {Record<string, HTMLCanvasElement>|null} icons kit.icons */
export function drawHeart(ctx, icons, x, y, q) {
  if (!icons) { pixelHeart(ctx, x + 2, y + 1, q); return; }
  const w = imgW(icons.full), h = imgH(icons.full);
  if (q < 4) blitPart(ctx, icons.empty, 0, 0, w, h, x, y);
  if (q >= 4) blitPart(ctx, icons.full, 0, 0, w, h, x, y);
  else for (let k = 4 - q; k < 4; k++) quarter(ctx, icons.full, x, y, k);
}

function quarter(ctx, img, x, y, k) {
  const w = imgW(img) / 2, h = imgH(img) / 2, [u, v] = QUADS[k];
  blitPart(ctx, img, u * 2 * w, v * 2 * h, w, h, x + u * 2 * w, y + v * 2 * h, w, h);
}

function pixelHeart(ctx, x, y, q) {
  PIXELS.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.') return;
    ctx.fillStyle = ch === 'k' ? '#1a1018' : c < Math.ceil((q / 4) * 7) ? '#e8484a' : '#3a3046';
    ctx.fillRect(x + c * 2, y + r * 2, 2, 2);
  }));
}

/** @param {object} sim */
export function createHeartMeter(sim) {
  const m = { quarters: sim.player.quarters, max: sim.player.maxQuarters, from: 0, lossT: 0, gainT: 0, newT: 0, t: 0 };
  return {
    state: m,
    /** Once per rendered step. */
    update(dt) {
      const p = sim.player, H = sim.T.heartMeter;
      m.t += dt;
      for (const k of ['lossT', 'gainT', 'newT']) m[k] = Math.max(0, m[k] - dt);
      if (p.maxQuarters > m.max) m.newT = H.burst;
      if (p.quarters !== m.quarters) { m.from = m.quarters; if (p.quarters < m.quarters) m.lossT = H.loss; else m.gainT = H.gain; }
      m.quarters = p.quarters; m.max = p.maxQuarters;
    },
    /** The row of hearts from its top left. @param {Record<string, HTMLCanvasElement>|null} icons kit.icons */
    draw(ctx, x, y, icons) {
      const H = sim.T.heartMeter, n = m.max / 4, last = Math.ceil(m.quarters / 4) - 1, low = m.quarters <= H.lowAt;
      for (let i = 0; i < n; i++) {
        const q = quartersIn(m.quarters, i), was = quartersIn(m.from, i), cx = x + i * HEART_STEP + HEART_W / 2, cy = y + 8;
        let k = 1, dx = 0;
        if (m.lossT > 0 && was > q) dx = Math.sin(m.t * 70) * 2 * (m.lossT / H.loss);
        if (m.gainT > 0 && was < q) k = 1 + H.swell * Math.sin((m.gainT / H.gain) * Math.PI);
        if (low && i === last) k *= 1 + H.swell * Math.max(0, Math.sin(m.t * H.beat * Math.PI * 2)) ** 3;
        const fresh = m.newT > 0 && i === n - 1, u = 1 - m.newT / H.burst;
        if (fresh && icons) { ctx.save(); ctx.globalAlpha = 1 - u * u; const s = 0.6 + 0.9 * u, b = icons.burst; blitPart(ctx, b, 0, 0, imgW(b), imgH(b), cx - (imgW(b) * s) / 2, cy - (imgH(b) * s) / 2, imgW(b) * s, imgH(b) * s); ctx.restore(); k = 1 + 0.8 * (1 - u) * (1 - u); }
        ctx.save(); ctx.translate(cx + dx, cy); ctx.scale(k, k);
        drawHeart(ctx, icons, -HEART_W / 2, -8, q);
        if (m.lossT > 0 && was > q && Math.floor(m.t * 16) % 2 && icons) { // what he just lost, still flashing
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let j = 4 - was; j < 4 - q; j++) { quarter(ctx, icons.full, -HEART_W / 2, -8, j); quarter(ctx, icons.full, -HEART_W / 2, -8, j); } ctx.restore();
        }
        ctx.restore();
      }
    },
  };
}
