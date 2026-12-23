// Pickups: wearables (hard hat, gloves, rubber gloves for live wires (Level 4): walk into one to wear it, Mike 2026-12-22), strength tokens (walk over; 3 make a strength
// step), heart containers (walk over; +1 max heart, full refill). Milestone: M4. There are three heart containers in the whole
// game (Mike, 2026-12-23), each with an `id`: `bridge`, `nest` and `sycamore`. Each hangs in its place in every level that has
// that place until Luke takes it; then it is his for good (save.hearts) and never shows again.
// M14: loot a crow dropped (walk over: the nails or tape come back; entities/crow.js). M15: the air horn (walk over: blasts).

import { collectLoot } from './crow.js';

export function spawnPickup(world, def) {
  return world.spawn({ pickup: { kind: def.kind, id: def.id ?? null, x: def.x, y: def.y, taken: false } }, ['pickup']);
}

export const pickupsSystem = {
  name: 'pickups',
  update(sim) {
    const p = sim.player, fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
    for (const id of sim.world.query('pickup')) {
      const q = sim.world.get(id, 'pickup');
      if (q.taken || Math.abs(fx - q.x) > 18 || Math.abs(fy - q.y) > 30) continue;
      if (q.kind === 'hat' || q.kind === 'gloves' || q.kind === 'rubber') { // Mike (2026-12-22): on by touch, no key
        if (!p.armor[q.kind]) { q.taken = true; p.armor[q.kind] = true; sim.say(p, WORN[q.kind]); }
      } else if (q.kind === 'token') {
        q.taken = true; p.tokens++;
        if (p.tokens % sim.T.strength.tokensPerStep === 0 && p.strength < sim.T.strength.steps) { p.strength++; sim.say(p, `Strength ${p.strength}`); }
        else sim.say(p, `Token ${p.tokens % sim.T.strength.tokensPerStep}/${sim.T.strength.tokensPerStep}`);
      } else if (q.kind === 'horn') { // M15: the air horn (J blasts it at a coyote in range; entities/coyote.js)
        q.taken = true; p.inv.horn = (p.inv.horn ?? 0) + sim.T.coyote.hornBlasts; sim.say(p, `Air horn: ${p.inv.horn} blasts.`);
      } else if (q.kind === 'loot') {
        collectLoot(sim, q);
      } else if (q.kind === 'heart') {
        q.taken = true;
        p.maxQuarters = Math.min(sim.T.hearts.max * 4, p.maxQuarters + 4); p.quarters = p.maxQuarters;
        sim.say(p, `Heart container! ${p.maxQuarters / 4} hearts.`);
        sim.events.emit('heartContainer', { id: q.id, hearts: p.maxQuarters / 4, x: q.x, y: q.y });
      }
    }
  },
};

const WORN = { hat: 'Hard hat on.', gloves: 'Gloves on.', rubber: 'Rubber gloves on. Live wires next.' };
const COL = { loot: '#d8d8e0', hat: '#f0c020', gloves: '#c08040', rubber: '#f0a020', token: '#c88ae0', heart: '#e05a6a', horn: '#e04040' };
export function drawPickups(ctx, world, view, t) {
  for (const id of world.query('pickup')) {
    const q = world.get(id, 'pickup');
    if (q.taken) continue;
    const bob = Math.round(Math.sin(t * 3 + q.x) * 2);
    ctx.fillStyle = COL[q.kind] ?? '#fff';
    ctx.fillRect(Math.round(q.x - 7 - view.x), Math.round(q.y - 16 - view.y) + bob, 14, 12);
  }
}
