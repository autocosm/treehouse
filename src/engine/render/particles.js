// Fixed pool of particles (default 400), allocated once; emit() reuses dead slots and drops the
// emit when the pool is full. Presets are plain data: {life, speed, angle (deg, 0 = right, -90 =
// up), spread, gravity, drag, size, colors, wind?}. Randomness comes from a function passed in, so
// a render-side seeded rng keeps the simulation's rng untouched. Milestone: M6.

/**
 * @param {{capacity?: number, rand: () => number, order?: number}} o
 */
export function createParticles({ capacity = 400, rand, order = 9 }) {
  const pool = Array.from({ length: capacity }, () => ({ alive: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 1, size: 1, color: '#fff', g: 0, drag: 0, wind: 0 }));
  const range = (v) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * rand() : v ?? 0);
  let live = 0;
  const P = {
    order, parallax: 0,
    windX: 0, // px/s² pushed onto particles whose preset has `wind`
    /** @param {object} preset @param {number} x @param {number} y @param {number} [count] */
    emit(preset, x, y, count = preset.count ?? 1) {
      for (let n = 0, i = 0; n < count && i < capacity; i++) {
        const p = pool[i];
        if (p.alive) continue;
        const a = ((preset.angle ?? -90) + (rand() - 0.5) * (preset.spread ?? 360)) * (Math.PI / 180);
        const s = range(preset.speed ?? [20, 60]);
        Object.assign(p, { alive: true, x: x + range(preset.jitter ?? 0) * (rand() - 0.5), y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0,
          life: range(preset.life ?? [0.4, 0.8]), size: Math.max(1, Math.round(range(preset.size ?? [1, 2]))),
          color: preset.colors ? preset.colors[Math.floor(rand() * preset.colors.length)] : '#ffffff',
          g: preset.gravity ?? 300, drag: preset.drag ?? 0, wind: preset.wind ?? 0 });
        n++; live++;
      }
    },
    update(dt) {
      for (const p of pool) {
        if (!p.alive) continue;
        p.t += dt;
        if (p.t >= p.life) { p.alive = false; live--; continue; }
        p.vx += P.windX * p.wind * dt; p.vy += p.g * dt;
        const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    },
    live: () => live,
    clear() { for (const p of pool) p.alive = false; live = 0; },
    draw(ctx, view, alpha, stats) {
      if (!live) return;
      for (const p of pool) {
        if (!p.alive) continue;
        ctx.globalAlpha = Math.min(1, 2 * (1 - p.t / p.life));
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - view.x), Math.round(p.y - view.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;
      if (stats) stats.drawCalls += live;
    },
  };
  return P;
}
