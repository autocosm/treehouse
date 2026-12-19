// Ordered system runner. Each system is {name, update(ctx, dt)}; the order is fixed at registration
// so the step is deterministic. Records per-system milliseconds for the profiler. Milestone: M3.

export function createSystems() {
  const list = [];
  const ms = {};
  return {
    add(system) { list.push(system); return system; },
    run(ctx, dt) {
      for (const s of list) {
        const t0 = performance.now();
        s.update(ctx, dt);
        ms[s.name] = performance.now() - t0;
      }
    },
    timings: () => ms,
    names: () => list.map((s) => s.name),
  };
}
