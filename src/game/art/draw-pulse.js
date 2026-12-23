// The inspector's pulse (Level 12, M21): a band of light that runs from the deck they stand on down through its
// posts to the ground, green where the stop holds and red where something in it would fail. Paths and times come
// from sim.inspection.pulses. Milestone: M21.

const TAIL = 90, OK = [140, 255, 170], BAD = [255, 96, 70]; // px of light behind the head

/** Point `d` px along a path of [x, y] points, or null before its start or past its end. */
export function alongPath(points, d) {
  if (d < 0) return null;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i], len = Math.hypot(x1 - x0, y1 - y0);
    if (d <= len) return [x0 + ((x1 - x0) * d) / len, y0 + ((y1 - y0) * d) / len];
    d -= len;
  }
  return null;
}

/** @param {(stop: object) => boolean} holds does that stop pass as it stands */
export function drawPulses(ctx, sim, view, holds) {
  const V = sim.inspection;
  if (!V?.pulses.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const q of V.pulses) {
    const head = q.t * sim.T.inspector.pulseSpeed, [r, g, b] = holds(q.stop) ? OK : BAD;
    for (let k = 0; k < TAIL; k += 3) {
      const p = alongPath(q.points, head - k), a = 1 - k / TAIL;
      if (!p) continue;
      const x = p[0] - view.x, y = p[1] - view.y, s = 5 + 7 * a;
      ctx.fillStyle = `rgba(${r},${g},${b},${(0.16 * a).toFixed(3)})`; ctx.fillRect(x - s, y - s, s * 2, s * 2);
      ctx.fillStyle = `rgba(${r},${g},${b},${(0.5 * a).toFixed(3)})`; ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    const end = q.points.at(-1), len = q.points.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - q.points[i - 1][0], p[1] - q.points[i - 1][1]) : 0), 0), past = (head - len) / 160;
    if (past > 0 && past < 1) { ctx.fillStyle = `rgba(${r},${g},${b},${(0.45 * (1 - past)).toFixed(3)})`; ctx.fillRect(end[0] - view.x - 60 * past, end[1] - view.y - 2, 120 * past, 3); } // into the ground
  }
  ctx.restore();
}
