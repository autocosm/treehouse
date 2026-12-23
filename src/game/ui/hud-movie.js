// Movie night's arrows (Level 11, M20): an orange arrow at the screen's edge for each thing that is wrong, with
// what it is, and the same word over the spot once it is in view. Milestone: M20.

import { troubles } from '../systems/movie.js';

const HOT = '#ff8a3a', INK = '#2a2236', TOP = 130; // px: clear of the objectives and the power panel

/** @param {Function} edgeArrow hud-layout.js: (ctx, sx, sy, colour, mark, top) */
export function drawTroubles(ctx, sim, view, font, edgeArrow) {
  for (const q of troubles(sim)) drawMark(ctx, sim, view, font, edgeArrow, q, sim.strings.get(`l11.mark.${q.kind}`));
}

/** One of them: the word over the spot, or with an arrow at the edge while it is off screen. */
export function drawMark(ctx, sim, view, font, edgeArrow, q, word) {
  const x = q.x - view.x, y = q.y - 50 - view.y;
  edgeArrow(ctx, x, y, HOT, (ax, ay) => { font.draw(ctx, '!', ax - 1, ay - 4, INK); font.draw(ctx, word, Math.max(30, Math.min(610, ax)), ay + 10, HOT, 'center'); }, TOP);
  if (x > 0 && x < 640 && y > 0 && y < 360) font.draw(ctx, word, Math.round(x), Math.round(y - 14 - Math.abs(Math.sin(sim.t * 4)) * 4), HOT, 'center');
}
