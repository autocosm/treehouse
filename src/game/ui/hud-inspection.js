// The inspection's arrows (Level 12, M21): where the inspector is, and an orange one at each cable, breaker or
// overloaded deck they would tag (weak pieces and the notice's jobs have their own arrows, hud-layout.js); over
// their head, what they say. Milestone: M21.

import { openFaults } from '../systems/inspection.js';
import { drawMark } from './hud-movie.js';

const WHO = '#ffe9b0', MARKED = new Set(['cable', 'power', 'load']), HEAD = 74; // px over their feet

/** @param {Function} edgeArrow hud-layout.js: (ctx, sx, sy, colour, mark, top) */
export function drawVisit(ctx, sim, view, font, edgeArrow) {
  const w = sim.inspection?.who, S = (k) => sim.strings.get(k);
  if (!w) return;
  for (const f of openFaults(sim)) if (MARKED.has(f.kind)) drawMark(ctx, sim, view, font, edgeArrow, f, S(`l12.mark.${f.kind}`));
  const x = w.x - view.x, y = w.y - HEAD - view.y;
  edgeArrow(ctx, x, y, WHO, (ax, ay) => font.draw(ctx, S('l12.mark.inspector'), Math.max(34, Math.min(606, ax)), ay + 10, WHO, 'center'), 150);
}
