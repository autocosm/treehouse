// Workday: building stops at a hard lights-out hour (tunables.workday.quitHour, 11:00 PM). Luke
// drops what he carries, turns in, and wakes the next morning at wakeHour at the last checkpoint,
// rested, with everything he built still standing. While he sleeps the rest of the sim is frozen
// (no wear, no gnawing). From day 2 on, a lumber delivery restocks the piles at deliveryHour
// (11:00 AM), to the level's own piles only. A level can opt out with `"workday": false` or set its own `"delivery": {kind: n}`.
// Day count and deliveries are the seed of the later time / score element. Milestone: post-MVP tuning.

import { respawn } from './checkpoints.js';

const hourOf = (t) => t * 24;

/** Workday state on the sim: day number, sleeping, today's delivery and lights-out warning. */
export function createWorkday(sim) {
  sim.day = 1;
  sim.sleep = null;          // { t, day } while the lights-out card shows
  sim.workdayLog = { delivered: false, warned: false };
  return workdaySystem;
}

/** Is the workday rule on for this level? */
export const workdayOn = (sim) => sim.level.def.workday !== false;

/** Lights out: set the carried item down where Luke stands (mid-stair, mid-ladder or mid-bridge he
 *  takes it with him and sets it down at the checkpoint in the morning), freeze the world, show the sleep card. */
export function beginSleep(sim) {
  const p = sim.player, st = p.fsm.state;
  const between = st === 'climb' || (st === 'ramp' && p.ramp?.kind !== 'terrain' && !(sim.limbs ?? []).some((l) => l.flex === p.ramp));
  let carry = null;
  if (p.carry && between) { carry = p.carry; p.carry = null; } else if (p.carry) sim.dropCarried(0);
  p.action = null; p.repairing = null; p.locked = true; p.body.vx = 0;
  sim.sleep = { t: 0, day: sim.day, carry };
  sim.events.emit('dayEnd', { day: sim.day });
}

/** Next morning: wake hour, day + 1, back at the checkpoint, rested. */
export function wake(sim) {
  const W = sim.T.workday, p = sim.player, carry = sim.sleep?.carry;
  sim.sleep = null;
  sim.day++;
  sim.clock.t = W.wakeHour / 24;
  sim.workdayLog = { delivered: false, warned: false };
  respawn(sim, { costNails: false });
  p.stamina = 1; p.exhausted = false; p.haste = 0;
  if (carry) { p.carry = carry; sim.dropCarried(0); } // what he took to bed from a stair, ladder or the bridge
  sim.say(p, sim.strings.get('workday.wake').replace('{day}', sim.day));
  sim.events.emit('dayStart', { day: sim.day });
}

/** Restock the piles with the day's delivery (level `delivery`, else tunables.workday.delivery). */
export function deliver(sim) {
  const amounts = sim.level.def.delivery ?? sim.T.workday.delivery;
  const got = [];
  for (const [kind, n] of Object.entries(amounts)) {
    if (!n) continue;
    let pile = null;
    for (const id of sim.world.query('pile')) { const pl = sim.world.get(id, 'pile'); if (pl.kind === kind && (!pile || (pl.curb && !pile.curb))) pile = pl; } // M11: the curb first
    if (!pile) continue; // lumber is dropped at the level's own piles only
    pile.count += n;
    got.push(`${n} ${kind}${n > 1 ? 's' : ''}`);
  }
  sim.workdayLog.delivered = true;
  if (got.length) sim.say(sim.player, sim.strings.get('workday.delivery'));
  sim.events.emit('delivery', { day: sim.day, got });
}

export const workdaySystem = {
  name: 'workday',
  update(sim, dt) {
    if (!workdayOn(sim)) return;
    const W = sim.T.workday;
    if (sim.sleep) {
      sim.sleep.t += dt;
      if (sim.sleep.t >= W.sleepTime) wake(sim);
      return;
    }
    if (sim.complete) return;
    const h = hourOf(sim.clock.t);
    if (h >= W.quitHour) return beginSleep(sim);
    if (!sim.workdayLog.warned && h >= W.warnHour) {
      sim.workdayLog.warned = true;
      sim.say(sim.player, sim.strings.get('workday.late'));
    }
    if (sim.day > 1 && !sim.workdayLog.delivered && h >= W.deliveryHour) deliver(sim);
  },
};

/** Hours left before lights out (for the HUD and debug). */
export const hoursLeft = (sim) => Math.max(0, sim.T.workday.quitHour - hourOf(sim.clock.t));

/** Debug view: day, hours to lights out, delivery state. */
export function debugWorkday(sim, overlay) {
  if (!workdayOn(sim)) return;
  overlay.section('WORKDAY');
  overlay.value('day', sim.day);
  overlay.value('to lights out', `${hoursLeft(sim).toFixed(1)} h`);
  overlay.value('delivery', sim.day > 1 ? (sim.workdayLog.delivered ? 'in' : `at ${sim.T.workday.deliveryHour}:00`) : 'from day 2');
  if (sim.sleep) overlay.value('asleep', `${sim.sleep.t.toFixed(1)} / ${sim.T.workday.sleepTime} s`);
}
