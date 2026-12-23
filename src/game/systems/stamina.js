// Stamina 0..1: drains while carrying (by weight), climbing ramps uphill, climbing ladders and
// running; regenerates after a short rest on solid ground. At 0 Luke is exhausted (no jump or climb,
// half speed) until it recovers to `recoverAt`. Milestone: M3. M10: a rough (tread-less) stair drains a little more.
// Spent on a ladder, Luke hangs on and recovers there (ladder.restRegen) instead of sliding down.

import { rampClimbSign, rampSurface } from '../engine.js';

export const staminaSystem = {
  name: 'stamina',
  update(sim, dt) {
    const { player: p, T, input: I } = sim;
    const S = T.stamina;
    const moving = Math.abs(p.body.vx) > 10;
    const w = p.carry?.weight ?? 0;
    let drain = 0;
    if (p.carry && (moving || (p.fsm.state === 'climb' && p.body.vy !== 0))) drain += S.carryDrain * w; // M16: hanging still with a plank rests too (it never did)
    if (p.fsm.state === 'ramp' && moving && rampClimbSign(p.ramp, p.body.vx) > 0) drain += S.uphillDrain;
    if (p.fsm.state === 'ramp' && moving && rampSurface(p.ramp) === 'rough') drain += T.slope.roughDrain; // M10: bare stringer
    if (p.fsm.state === 'climb' && p.body.vy !== 0) drain += S.climbDrain * (1 + w);
    if (isRunning(p, I) && moving) drain += T.sprint.staminaDrain;
    if (drain > 0) { p.stamina -= drain * dt; p.restT = 0; }
    else if (p.onGround || (p.fsm.state === 'climb' && p.body.vy === 0)) { // resting: on the ground, or hanging still on a ladder (slower)
      p.restT += dt; if (p.restT >= S.restDelay) p.stamina += S.regen * (p.onGround ? 1 : T.ladder.restRegen) * dt;
    }
    p.stamina = Math.max(0, Math.min(1, p.stamina));
    if (p.stamina <= 0) p.exhausted = true;
    else if (p.exhausted && p.stamina >= S.recoverAt) p.exhausted = false;
  },
};

export const isRunning = (p, I) => (I.held('run') || p.running) && p.onGround && I.axis('left', 'right') !== 0;
