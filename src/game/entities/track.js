// The back lot's mud and the board track over it (Level 7, M16). The level's `mud` spans slow Luke
// on foot (mud.foot) and bog the board (mud.board top speed, mud.balance drain); a board track
// addition spawns smooth boardwalk ramps (raised 16 px, art "boardwalk") and a {type: 'track', x0, x1}
// that covers the mud under it. A kicker ramp (`lip`) throws the board into the air at its top
// (entities/board-ride.js). Milestone: M16.

/** @param {object} sim @returns {Record<string, Function>} addition spawners: track */
export function trackSpawners(sim) {
  sim.tracks = [];
  sim.events.on('kicker', () => sim.say(sim.player, sim.strings.get('l7.kicker')));
  return { track: (sp, add) => { sim.tracks.push({ x0: sp.x0, x1: sp.x1, owner: add?.id ?? null }); } };
}

/** Drop a collapsed track's cover. */
export function removeTrack(sim, id) { sim.tracks = (sim.tracks ?? []).filter((t) => t.owner !== id); }

/** Is (x, feetY) in open mud (on the lot's ground, not on a built track)? */
export function mudAt(sim, x, feetY) {
  for (const m of sim.level.def.mud ?? []) {
    if (x < m.x0 || x > m.x1 || Math.abs(feetY - m.y) > 3) continue;
    if ((sim.tracks ?? []).some((t) => x >= t.x0 && x <= t.x1)) return false;
    return true;
  }
  return false;
}

/** Mud spans, covered stretches and the kicker's lip for the debug overlay. */
export function debugTrack(sim, overlay) {
  const mud = sim.level.def.mud ?? [];
  if (!mud.length) return;
  for (const m of mud) overlay.box(m.x0, m.y - 6, m.x1 - m.x0, 6, '#8a5a2a');
  for (const t of sim.tracks ?? []) overlay.box(t.x0, mud[0].y - 22, t.x1 - t.x0, 6, '#9fd09f');
  for (const r of sim.level.ramps) if (r.lip) { const hx = r.y0 < r.y1 ? r.x0 : r.x1; overlay.label(hx - 10, Math.min(r.y0, r.y1) - 14, 'LIP'); }
  const p = sim.player;
  overlay.section('EXPRESS');
  overlay.value('mud', p.slow?.mud ? `in it (foot x${sim.T.mud.foot}, board x${sim.T.mud.board})` : 'clear');
}
