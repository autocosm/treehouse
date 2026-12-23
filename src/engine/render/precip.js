// Rain and snow in front of the world: streaks or flakes on a drifting lattice, worked out from the
// time alone (no state, no pool), so a full screen costs one path per depth. Nothing falls through a
// roof: `covers` are world rects kept dry. Milestone: M17.

import { hash2 } from '../core/rng.js';

const DEPTHS = [{ speed: 0.75, size: 0.7, alpha: 0.35, share: 0.4 }, { speed: 1, size: 1, alpha: 0.6, share: 0.6 }];
const wrap = (v, n) => ((v % n) + n) % n;

/**
 * @param {CanvasRenderingContext2D} ctx @param {{x: number, y: number}} view the camera @param {{w: number, h: number}} screen
 * @param {{t: number, rain: number, snow: number, wind: number, rainCount?: number, snowCount?: number, covers?: {x: number, y: number, w: number, h: number}[]}} o
 *   rain, snow: 0..1; wind: px/s sideways
 */
export function drawPrecip(ctx, view, screen, { t, rain, snow, wind, rainCount = 260, snowCount = 220, covers = [] }) {
  const W = screen.w + 80, H = screen.h + 60;
  const near = covers.filter((c) => c.x < view.x + W && c.x + c.w > view.x - 40 && c.y < view.y + H && c.y + c.h > view.y - 40);
  const dry = (x, y) => near.some((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
  ctx.save();
  DEPTHS.forEach((d, k) => {
    for (const kind of ['rain', 'snow']) {
      const amount = kind === 'rain' ? rain : snow;
      if (amount <= 0.02) continue;
      const n = Math.round((kind === 'rain' ? rainCount : snowCount) * d.share * amount), vy = (kind === 'rain' ? 620 : 62) * d.speed, vx = wind * (kind === 'rain' ? 0.6 : 0.45) * d.speed;
      const slant = (vx / vy) * 12 * d.size;
      ctx.globalAlpha = d.alpha; ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = hash2(i, k, 11), b = hash2(i, k, 23), sway = kind === 'snow' ? Math.sin(t * (0.8 + a) + i) * 9 : 0;
        const x = wrap(a * W + t * vx * (0.8 + 0.4 * b) + sway - view.x, W) - 40, y = wrap(b * H + t * vy * (0.8 + 0.4 * a) - view.y, H) - 30;
        if (near.length && dry(x + view.x, y + view.y)) continue;
        if (kind === 'rain') { ctx.moveTo(x, y); ctx.lineTo(x + slant, y + 12 * d.size); } else { const s = a > 0.7 ? 2.5 : 1.5; ctx.rect(x, y, s * d.size + 0.5, s * d.size + 0.5); }
      }
      if (kind === 'rain') { ctx.strokeStyle = '#c4d4ec'; ctx.lineWidth = 1; ctx.stroke(); } else { ctx.fillStyle = '#f6faff'; ctx.fill(); }
    }
  });
  ctx.restore();
}
