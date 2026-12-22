// The crow's nest's fittings (M15, Level 6): the telescope (the gag: stand at it and Luke reports
// what he can see from up here, a line every nest.scopeEvery s) and the weather vane extra, which
// feeds the wind panel: it shows from then on and warns of a scripted gust nest.vaneWarn s ahead.
// Also the lunch cooler: walk into it for a lunch break (cooler.quarters and stamina back, once a
// day); the coyote drags it off to its den if it is left lying in the yard. Feel values:
// tunables.nest, tunables.cooler. Debug view: the scope and vane spots, the next gust, lunch.
// Milestone: M15.

/** Addition spawners for the telescope and the vane. */
export function nestSpawners(sim) {
  sim.nest = { scope: null, vane: null, scopeT: 0, lunchDay: 0 };
  return {
    telescope: (sp) => { sim.nest.scope = { x: sp.x, y: sp.y }; sim.events.emit('telescope', {}); },
    vane: (sp) => { sim.nest.vane = { x: sp.x, y: sp.y, angle: 0 }; },
  };
}

/** Seconds until the next scripted gust when the vane is up and it is close (else null). */
export function gustWarning(sim) {
  if (!sim.nest?.vane) return null;
  const t = sim.wind.t, g = sim.wind.scripted?.find((q) => q.at > t && q.at - t <= sim.T.nest.vaneWarn);
  return g ? g.at - t : null;
}

export const nestSystem = {
  name: 'nest',
  update(sim, dt) {
    const N = sim.nest, p = sim.player, fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
    if (!N) return;
    N.scopeT = Math.max(0, N.scopeT - dt);
    if (N.scope && p.onGround && Math.abs(fx - N.scope.x) <= sim.T.nest.scopeReach && Math.abs(fy - N.scope.y) < 20 && N.scopeT <= 0) {
      N.scopeT = sim.T.nest.scopeEvery; sim.say(p, sim.strings.get('l6.scope'));
    }
    if (N.vane) N.vane.angle += ((sim.wind.dir ?? 1) * (0.4 + sim.wind.value) - N.vane.angle) * Math.min(1, dt * 3) + Math.sin(sim.t * 7) * sim.wind.gust * 0.05;
    // the lunch cooler: a break once a day when Luke walks into it
    const C = sim.T.cooler, day = sim.day ?? 1;
    if (N.lunchDay === day || (p.quarters >= p.maxQuarters && p.stamina > 0.9)) return;
    for (const id of sim.world.query('item', 'body')) {
      const it = sim.world.get(id, 'item'), b = sim.world.get(id, 'body');
      if (it.kind !== 'cooler' || it.dragged || Math.abs(b.x + b.w / 2 - fx) > C.reach || Math.abs(b.y + b.h - fy) > 30) continue;
      N.lunchDay = day; p.quarters = Math.min(p.maxQuarters, p.quarters + C.quarters); p.stamina = Math.max(p.stamina, C.stamina);
      sim.say(p, 'Lunch break. Sandwich, still cold.'); sim.events.emit('lunch', { day });
      break;
    }
  },
};

/** Debug: scope and vane spots, the next gust warning, lunch eaten today. */
export function debugNest(sim, overlay) {
  const N = sim.nest;
  if (!N || (!N.scope && !N.vane && !sim.level.def.id?.startsWith('level-06'))) return;
  overlay.section('NEST');
  overlay.value('scope / vane', `${N.scope ? 'mounted' : '-'} / ${N.vane ? 'mounted' : '-'}`);
  const g = gustWarning(sim); overlay.value('gust warning', g == null ? '-' : `${g.toFixed(1)}s`);
  overlay.value('lunch', N.lunchDay === (sim.day ?? 1) ? 'eaten today' : 'not yet');
  if (N.scope) { overlay.box(N.scope.x - sim.T.nest.scopeReach, N.scope.y - 30, sim.T.nest.scopeReach * 2, 30, '#9cf'); overlay.label(N.scope.x - 14, N.scope.y - 40, 'scope'); }
}
