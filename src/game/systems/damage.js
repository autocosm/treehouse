// Hearts in quarter steps. hurt() applies armor (hard hat subtracts quarters, gloves stop rope
// burn, rubber gloves stop shocks, which the hat can't), knockback and i-frames. Falls over fall.safeDrop and hazard tiles hurt. Hearts at 0 or
// falling off the map: -1 life, respawn at the checkpoint (respawn() returns the item, costs nails).
// Lives at 0: game over (the scene restarts the level). Milestone: M4.
// Mike (2026-12-23): a drop of fall.deadly (a whole screen) or more takes a life whatever his hearts say; he
// lies there for lives.koTime first. Bites can floor him (p.floorT), and any real blow stops the job in hand.

import { respawn } from './checkpoints.js';

const NO_HAT = new Set(['hazard', 'shock', 'scratch', 'cling', 'acornSide']); // what a hard hat does nothing for

/**
 * @param {number} quarters @param {string} kind @param {number|null} fromX where it came from
 * @param {{knock?: number, hold?: boolean, floor?: number, through?: boolean}} [o] knock: share of the usual knockback (0: none, he
 *   carries on); hold: he keeps his load and his ladder; floor: s on his back; through: ignores i-frames
 * @returns {boolean} true if damage landed
 */
export function hurt(sim, quarters, kind, fromX, { knock = 1, hold = false, floor = 0, through = false } = {}) {
  const p = sim.player, T = sim.T;
  if ((p.iFrames > 0 && !through) || p.koT > 0 || sim.over) return false;
  let q = quarters;
  if (kind === 'ropeBurn' && p.armor.gloves) q = 0;
  else if (kind === 'shock' && p.armor.rubber) q = 0;
  else if (p.armor.hat && !NO_HAT.has(kind)) q -= T.armor.hatDefense;
  q -= p.defense;
  q = Math.max(kind === 'fall' ? 1 : 0, q);
  if (q <= 0) { sim.say(p, 'Blocked'); return false; }
  p.quarters = Math.max(0, p.quarters - q);
  p.iFrames = T.hurt.iFrames;
  sim.events.emit('hurt', { kind, quarters: q });
  if (!knock) { if (p.quarters <= 0) loseLife(sim, kind); return true; }
  p.stun = Math.max(T.hurt.stun * knock, floor); p.floorT = floor;
  if (!hold) p.action = null;
  const dir = fromX == null ? -p.facing : Math.sign(p.body.x + p.body.w / 2 - fromX) || 1;
  p.body.vx = dir * T.hurt.knockback * knock; if (!hold) p.body.vy = -T.hurt.knockback * 0.6 * knock;
  if (p.carry && kind !== 'fall' && !hold) { sim.dropCarried?.(dir * T.carry.dropToss); }
  if (!hold && (p.fsm.state === 'climb' || p.fsm.state === 'ramp' || p.fsm.state === 'ride')) p.fsm.go('air'); // knocked off (the board stays)
  sim.camera?.shake(0.35 * knock);
  if (p.quarters <= 0) loseLife(sim, kind);
  return true;
}

export function loseLife(sim, why) {
  const p = sim.player;
  p.lives--; p.koT = 0; p.floorT = 0;
  sim.events.emit('lifeLost', { why, lives: p.lives });
  if (p.lives <= 0) { sim.over = true; sim.events.emit('gameOver', {}); return; }
  p.quarters = p.maxQuarters;
  respawn(sim);
  p.iFrames = sim.T.hurt.iFrames;
}

/** Down a whole screen's height: no hearts can help. He lies there for a moment, then it costs a life. */
function splat(sim) {
  const p = sim.player, K = sim.T.lives.koTime;
  if (p.carry) sim.dropCarried?.(0);
  if (p.fsm.state === 'ride') p.fsm.go('fall');
  p.action = null; p.koT = K; p.stun = K; p.iFrames = K; p.body.vx = 0; p.locked = true;
  sim.events.emit('splat', { x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h });
  sim.camera?.shake(0.9);
}

export const damageSystem = {
  name: 'damage',
  update(sim, dt) {
    const p = sim.player, T = sim.T;
    p.iFrames = Math.max(0, p.iFrames - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.floorT = Math.max(0, (p.floorT ?? 0) - dt);
    p.locked = p.locked || p.stun > 0;
    if (p.koT > 0) { p.koT -= dt; p.locked = true; if (p.koT <= 0) loseLife(sim, 'splat'); return; }
    const fy = p.body.y + p.body.h;
    // fall damage: track the highest point since leaving the ground (climbing and ramps reset it)
    const riding = p.fsm.state === 'ride', airborne = p.fsm.state === 'air' || p.fsm.state === 'fall' || (riding && !p.onGround);
    if (airborne) p.airTop = Math.min(p.airTop ?? fy, fy);
    else {
      const drop = p.airTop == null ? 0 : fy - p.airTop;
      if (drop >= T.fall.deadly && (p.onGround || p.ramp)) { p.airTop = null; return splat(sim); }
      if (drop > T.fall.safeDrop && !riding) hurt(sim, T.damage.fall, 'fall', null); // on the board a hard landing costs balance instead
      p.airTop = null;
    }
    if (p.contacts?.hazard && hurt(sim, 2, 'hazard', null)) p.body.vy = -T.hazardKnock;
    if (fy > sim.level.bounds.h + T.objective.lostBelow) loseLife(sim, 'fell');
  },
};
