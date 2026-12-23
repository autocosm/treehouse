// Grip (M13): a 0..1 value under Luke's feet on decks and limbs. Leaf litter lowers it (level JSON
// `litter`: [{x0, x1, y, amount 0..1}] spans on a walk line; a live limb's own `litter`). Low grip
// lengthens stopping (player-states.js reads p.grip) and can slip a carried beam out of his hands
// while he moves. Any swing with empty hands sweeps litter in its reach. Debug: every litter span
// tinted by its grip. Feel values: tunables.grip. Milestone: M13.
// M14: falling leaves. A level's `leaves` {rate} drops litter on every span all the time, faster in
// wind (up to each span's `max`, default 1), so a swept deck gets slick again; sweeping is upkeep.

import { weatherGrip } from './weather.js';

/** Litter under the feet: a span on this walk line, or the live limb Luke is on. */
function litterAt(sim, fx, fy) {
  const p = sim.player;
  const limb = sim.limbs?.find((l) => l.flex === p.ramp);
  if (limb) return { amount: limb.litter, ref: limb };
  const s = sim.litter.find((q) => fx >= q.x0 && fx <= q.x1 && Math.abs(fy - q.y) <= 3);
  return s ? { amount: s.amount, ref: s } : null;
}

/** Grip for a litter amount. */
export const gripFor = (T, amount) => Math.max(0, 1 - amount * T.grip.litterLoss);

export function createGrip(sim) {
  sim.litter = (sim.level.def.litter ?? []).map((s) => ({ ...s }));
  sim.events.on('swing', ({ x, y, facing, reach, big }) => { // a swing sweeps the litter in its reach
    if (sim.player.carry) return;
    const G = sim.T.grip, amt = G.sweep * (big ? G.bigSweep : 1);
    const lo = Math.min(x, x + facing * reach), hi = Math.max(x, x + facing * reach);
    let swept = false;
    for (const s of sim.litter) if (s.amount > 0 && s.x1 >= lo && s.x0 <= hi && Math.abs(s.y - y) <= 6) { s.amount = Math.max(0, s.amount - amt); swept = true; }
    for (const l of sim.limbs ?? []) if (l.litter > 0 && sim.player.ramp === l.flex) { l.litter = Math.max(0, l.litter - amt); swept = true; }
    if (swept) sim.events.emit('sweep', { x: (lo + hi) / 2, y });
  });
  return {
    name: 'grip',
    update(s, dt) {
      const fall = s.level.def.leaves?.rate ?? 0;
      if (fall) { const k = fall * (1 + s.T.grip.leafWind * (s.values.wind ?? 0)) * dt; for (const q of s.litter) q.amount = Math.min(q.max ?? 1, q.amount + k); s.leafFall = fall * (1 + s.T.grip.leafWind * (s.values.wind ?? 0)); }
      const p = s.player, G = s.T.grip, fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
      const here = p.onGround ? litterAt(s, fx, fy) : null;
      p.grip = (here ? gripFor(s.T, here.amount) : 1) * weatherGrip(s); // M17: wet and icy decks
      s.values.grip = p.grip;
      // a beam can slip on bad footing while moving
      if (p.carry?.kind === 'beam' && p.grip < G.slipBelow && Math.abs(p.body.vx) > s.T.runSpeed * G.slipSpeed) {
        if (s.rng.next() < G.slipRate * (G.slipBelow - p.grip) * dt) { s.dropCarried(p.facing * 80); s.say(p, 'Whoa, slippery!'); s.events.emit('slip', {}); }
      }
    },
  };
}

/** Debug: litter spans tinted by grip (green good, red slick). */
export function debugGrip(sim, overlay) {
  for (const s of sim.litter ?? []) {
    const g = gripFor(sim.T, s.amount);
    overlay.box(s.x0, s.y - 4, s.x1 - s.x0, 4, g > 0.7 ? '#6f6' : g > 0.4 ? '#fc4' : '#f44');
  }
  if (sim.values.grip != null) { overlay.section('GRIP'); overlay.meter('grip', sim.values.grip, { note: sim.values.grip < sim.T.grip.slipBelow ? 'SLICK' : '' }); }
  if (sim.leafFall) overlay.value('leaf fall', `${sim.leafFall.toFixed(3)}/s per span`);
}
