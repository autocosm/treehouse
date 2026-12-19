// Rolling per-frame timings (update, render) and counters; feeds the overlay. Milestone: M1.

export function createProfiler(samples = 60) {
  const series = new Map();
  const counts = new Map();
  let lastFrame = 0, fps = 0;
  const push = (name, v) => {
    let s = series.get(name);
    if (!s) series.set(name, (s = []));
    s.push(v);
    if (s.length > samples) s.shift();
  };
  return {
    frame({ updateMs, renderMs, steps }) {
      const now = performance.now();
      if (lastFrame) fps = fps * 0.9 + (1000 / (now - lastFrame)) * 0.1;
      lastFrame = now;
      push('update', updateMs); push('render', renderMs); push('steps', steps);
    },
    count(name, n) { counts.set(name, n); },
    avg(name) { const s = series.get(name); return s?.length ? s.reduce((a, b) => a + b, 0) / s.length : counts.get(name) ?? 0; },
    fps: () => fps,
  };
}
