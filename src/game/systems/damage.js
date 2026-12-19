// Hearts in quarter steps. hurt() applies armor (hard hat subtracts quarters, gloves stop rope
// burn, rubber gloves stop shocks, which the hat can't), knockback and i-frames. Falls over fall.safeDrop and hazard tiles hurt. Hearts at 0 or
// falling off the map: -1 life, respawn at the checkpoint (respawn() returns the item, costs nails).
// Lives at 0: game over (the scene restarts the level). Milestone: M4.

import { respawn } from './checkpoints.js';

/** @returns {boolean} true if damage landed */
export function hurt(sim, quarters, kind, fromX) {
  const p = sim.player, T = sim.T;
  if (p.iFrames > 0 || sim.over) return false;
  let q = quarters;
  if (kind === 'ropeBurn' && p.armor.gloves) q = 0;
  else if (kind === 'shock' && p.armor.rubber) q = 0;
  else if (p.armor.hat && kind !== 'hazard' && kind !== 'shock') q -= T.armor.hatDefense;
  q -= p.defense;
  q = Math.max(kind === 'fall' ? 1 : 0, q);
  if (q <= 0) { sim.say(p, 'Blocked'); return false; }
  p.quarters = Math.max(0, p.quarters - q);
  p.iFrames = T.hurt.iFrames;
  p.stun = T.hurt.stun;
  const dir = fromX == null ? -p.facing : Math.sign(p.body.x + p.body.w / 2 - fromX) || 1;
  p.body.vx = dir * T.hurt.knockback; p.body.vy = -T.hurt.knockback * 0.6;
  if (p.carry && kind !== 'fall') { sim.dropCarried?.(dir * T.carry.dropToss); }
  if (p.fsm.state === 'climb' || p.fsm.state === 'ramp' || p.fsm.state === 'ride') p.fsm.go('air'); // knocked off (the board stays)
  sim.events.emit('hurt', { kind, quarters: q });
  sim.camera?.shake(0.35);
  if (p.quarters <= 0) loseLife(sim, kind);
  return true;
}

export function loseLife(sim, why) {
  const p = sim.player;
  p.lives--;
  sim.events.emit('lifeLost', { why, lives: p.lives });
  if (p.lives <= 0) { sim.over = true; sim.events.emit('gameOver', {}); return; }
  p.quarters = p.maxQuarters;
  respawn(sim);
  p.iFrames = sim.T.hurt.iFrames;
}

export const damageSystem = {
  name: 'damage',
  update(sim, dt) {
    const p = sim.player, T = sim.T;
    p.iFrames = Math.max(0, p.iFrames - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.locked = p.locked || p.stun > 0;
    const fy = p.body.y + p.body.h;
    // fall damage: track the highest point since leaving the ground (climbing and ramps reset it)
    const airborne = p.fsm.state === 'air' || p.fsm.state === 'fall';
    if (airborne) p.airTop = Math.min(p.airTop ?? fy, fy);
    else {
      if (p.airTop != null && fy - p.airTop > T.fall.safeDrop) hurt(sim, T.damage.fall, 'fall', null);
      p.airTop = null;
    }
    if (p.contacts?.hazard && hurt(sim, 2, 'hazard', null)) p.body.vy = -T.hazardKnock;
    if (fy > sim.level.bounds.h + T.objective.lostBelow) loseLife(sim, 'fell');
  },
};
