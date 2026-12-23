// How the coyote attacks (states of its FSM in coyote.js). It coils for a moment, long enough to read,
// then pounces a long way at Luke: a bite costs a whole heart and puts him on his back. A miss leaves
// it skidding, wide open. When Luke is just above it on a ladder or a low deck it leaps straight up
// and snaps at his boots. Feel values: tunables.coyote. Milestone: tougher pests (Mike, 2026-12-23).

import { hurt } from '../systems/damage.js';
import { overlaps } from '../systems/foes.js';

const mid = (b) => b.x + b.w / 2, feet = (b) => b.y + b.h;
const lukeX = (c) => mid(c.sim.player.body);
const C_ = (c) => c.sim.T.coyote;

/** Is Luke right overhead, near enough to snap at? */
export function underLuke(c) {
  const C = C_(c), up = feet(c.body) - feet(c.sim.player.body);
  return up > 24 && up <= C.snapUp && Math.abs(lukeX(c) - mid(c.body)) <= C.snapReach;
}

/** Teeth in Luke: a whole heart (the hard hat takes a quarter off), and he goes down. @returns {boolean} */
function bite(c) {
  const C = C_(c), { sim } = c, b = c.body;
  if (c.hit || !overlaps(b, sim.player.body)) return false;
  c.hit = true;
  if (!hurt(sim, C.bite, 'chomp', mid(b), { floor: C.floorTime })) return false;
  c.bites++; c.bold = Math.max(0, c.bold - C.biteCalm);
  sim.say(sim.player, 'Ow! Bad dog!'); sim.events.emit('coyoteBite', { x: mid(b), y: b.y });
  return true;
}

export const COYOTE_ATTACKS = {
  howl: { // out of its den: everyone within a mile knows
    enter(c) { c.tv = 0; c.face = Math.sign(lukeX(c) - mid(c.body)) || c.face; },
    update(c, dt, f) { c.tv = 0; if (f.time >= C_(c).howlTime) return 'roam'; },
  },
  crouch: { // the tell: down on its elbows, following him with its nose
    enter(c) { c.ramp = null; c.tv = 0; c.up = underLuke(c); c.sim.events.emit('growl', { x: mid(c.body), y: c.body.y }); },
    update(c, dt, f) {
      c.tv = 0; c.face = Math.sign(lukeX(c) - mid(c.body)) || c.face;
      if (f.time >= C_(c).windup) return c.up ? 'snap' : 'lunge';
    },
  },
  lunge: {
    enter(c) {
      const C = C_(c), dx = lukeX(c) - mid(c.body);
      c.ramp = null; c.hit = false; c.face = Math.sign(dx) || c.face;
      c.body.vy = -C.lungeUp; c.tv = c.face * C.lunge; c.body.vx = c.tv;
    },
    update(c, dt, f) {
      const C = C_(c);
      if (bite(c)) { c.cool = C.biteRest; return 'retreat'; }
      if (f.time > C.lungeTime || (f.time > 0.1 && c.grounded)) { c.cool = C.lungeCooldown; return 'skid'; }
    },
  },
  snap: { // straight up at his boots
    enter(c) { c.ramp = null; c.hit = false; c.tv = 0; c.body.vx = 0; c.body.vy = -C_(c).snapJump; },
    update(c, dt, f) {
      c.tv = 0;
      if (bite(c)) c.cool = C_(c).biteRest;
      if (f.time > 0.15 && c.grounded) { c.cool = Math.max(c.cool, C_(c).lungeCooldown); return 'skid'; }
    },
  },
  skid: { // missed: it can't dodge until it has its feet under it
    update(c, dt, f) { const C = C_(c); c.tv = c.face * C.lunge * 0.5 * Math.max(0, 1 - f.time / C.skidTime); if (f.time > C.skidTime) return 'stalk'; },
  },
  retreat: { update(c, dt, f) { c.tv = -c.face * C_(c).stalk * 0.6; if (f.time > C_(c).backOff) return 'stalk'; } },
};
