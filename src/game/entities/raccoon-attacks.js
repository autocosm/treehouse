// How the raccoon attacks (states of its FSM in raccoon.js): it crouches with a wiggle, then leaps with
// its claws out. By day it scratches (a quarter of a heart) and makes off with nails or knocks the load
// out of Luke's hands; in the dark, once bold, it clings to his back, scratching away and slowing him
// down until he swings (J) and shakes it off. The hard hat is no help against claws. Feel values:
// tunables.raccoon. Milestone: tougher pests (Mike, 2026-12-23).

import { hurt } from '../systems/damage.js';
import { overlaps, struck } from '../systems/foes.js';

const mid = (b) => b.x + b.w / 2;

/** Claws land: what happens depends on what Luke has and how dark it is. @returns {string} the next state */
function maul(c) {
  const { sim } = c, p = sim.player, R = sim.T.raccoon, x = mid(c.body);
  if (p.clung) return 'retreat';
  if (p.carry) {
    if (!hurt(sim, sim.T.damage.scratch, 'scratch', x)) sim.dropCarried(c.face * R.knockToss);
    sim.say(p, 'Hey! My lumber!');
    return 'flee';
  }
  const bold = sim.values.boldness >= R.boldAt;
  if (!hurt(sim, sim.T.damage.scratch, 'scratch', x, { knock: bold ? 0.4 : 1, hold: bold })) return 'retreat';
  if (bold) return 'cling';
  if (p.inv.nails > 0) { const n = Math.min(R.nails, p.inv.nails); p.inv.nails -= n; c.loot = n; sim.say(p, 'It took my nails!'); return 'flee'; }
  return 'retreat';
}

/** Where it hangs on: Luke's back, claws at his shoulders. */
export function hangOn(c) {
  const p = c.sim.player.body, f = c.sim.player.facing;
  c.face = f; c.body.x = mid(p) - f * 13 - c.body.w / 2; c.body.y = p.y + p.h - 6 - c.body.h; c.body.vx = c.body.vy = 0;
}

export const RACCOON_ATTACKS = {
  crouch: { // the tell
    enter(c) { c.tv = 0; c.sim.events.emit('chitter', { x: mid(c.body), y: c.body.y }); },
    update(c, dt, f) {
      c.tv = 0; c.face = Math.sign(mid(c.sim.player.body) - mid(c.body)) || c.face;
      if (f.time >= c.sim.T.raccoon.windup) return 'leap';
    },
  },
  leap: {
    enter(c) {
      const R = c.sim.T.raccoon, dx = mid(c.sim.player.body) - mid(c.body);
      c.face = Math.sign(dx) || c.face; c.tv = c.face * R.leap; c.body.vx = c.tv; c.body.vy = -R.leapUp; c.cool = R.biteCooldown;
    },
    update(c, dt, f) {
      if (overlaps(c.body, c.sim.player.body)) return c.sim.player.iFrames > 0 ? 'retreat' : maul(c);
      if (f.time > 0.1 && c.grounded) return 'retreat';
    },
  },
  cling: { // on his back: scratch, slow him, hold tight until he swings
    enter(c) { c.sim.player.clung = c; c.scratchT = 0; hangOn(c); },
    exit(c) { if (c.sim.player.clung === c) c.sim.player.clung = null; },
    update(c, dt, f) {
      const { sim } = c, p = sim.player, R = sim.T.raccoon, I = sim.input;
      c.tv = 0;
      if (sim.sleep || p.koT > 0 || p.clung !== c) return 'flee';
      if (I.pressed('tool')) { // shaken off, whatever is in his hands
        c.knock = -p.facing; c.blow = 'hammer'; struck(sim, c, 'raccoon', 'hammer', { x: mid(c.body), y: c.body.y });
        return 'thwacked';
      }
      if ((c.scratchT += dt) >= R.clingEvery) { c.scratchT = 0; const lives = p.lives; hurt(sim, sim.T.damage.scratch, 'cling', null, { knock: 0, through: true }); if (p.lives < lives) return 'flee'; }
      if (f.time > R.clingTime) return 'flee';
    },
  },
};
