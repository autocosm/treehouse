// Workday: a level can take several days. From bedHour (8 PM) Luke can turn in at the house door (L):
// he wakes at wakeHour, rested, and a night with no complaints from the neighbor also gives back some
// health. Building stops anyway at a hard lights-out hour (quitHour, 11 PM): still out, he nods off
// where he is, oversleeps to lateWakeHour at the last checkpoint, short on stamina, and the neighbor
// has a word (Mike, 2026-12-23; the hard stop is from 2026-12-19). Everything built stays standing,
// and while he sleeps the rest of the sim is frozen (no wear, no gnawing). From day 2 on, a lumber
// delivery restocks the piles at deliveryHour (11 AM), to the level's own piles only. A level can opt
// out with `"workday": false` or set its own `"delivery": {kind: n}`. Feel values: tunables.workday.

import { respawn } from './checkpoints.js';

const hourOf = (t) => t * 24;
const DOOR_INSET = 55; // px from the house's right edge to the middle of its door (art layout, not feel)

const freshLog = () => ({ delivered: false, evening: false, warned: false, complaints: 0 });

/** Workday state on the sim: day number, sleeping, last night, today's delivery, warning and complaints. */
export function createWorkday(sim) {
  sim.day = 1;
  sim.sleep = null;          // { t, day, home, carry } while the night card shows
  sim.lastNight = null;      // { home, at (clock 0..1), quiet }: how the last day ended
  sim.workdayLog = freshLog();
  sim.events.on('neighbor:appear', () => sim.workdayLog.complaints++);
  return workdaySystem;
}

/** Is the workday rule on for this level? */
export const workdayOn = (sim) => sim.level.def.workday !== false;

/** The middle of the house door's step {x, y}, or null in a level with no house. */
export function houseDoor(sim) {
  const h = (sim.level.def.objects ?? []).find((o) => o.type === 'house');
  return h ? { x: h.x + h.w - DOOR_INSET, y: h.y } : null;
}

/** Can Luke call it a day now? (Evening, a house to go to, the level still going.) */
export const bedOpen = (sim) => workdayOn(sim) && !sim.sleep && !sim.complete && hourOf(sim.clock.t) >= sim.T.workday.bedHour && !!houseDoor(sim);

/** Interaction pass hook (systems/carrying.js): turn in at the house door. @returns {boolean} handled */
export function bedInteract(sim, head, fx, fy) {
  if (!bedOpen(sim)) return false;
  const d = houseDoor(sim);
  if (Math.abs(fx - d.x) > sim.T.workday.doorReach || Math.abs(fy - d.y) > 40) return false;
  sim.prompts.show('L', 'Go to bed', head);
  if (sim.input.pressed('interact')) { sim.prompts.used('Go to bed'); beginSleep(sim, { home: true }); }
  return true;
}

/** The day ends: freeze the world and show the night card. At 11 PM with a load in hand, Luke sets it down where he
 *  stands (mid-stair, mid-ladder or mid-bridge he keeps hold of it and sets it down at the checkpoint in the morning). */
export function beginSleep(sim, { home = false } = {}) {
  const p = sim.player, st = p.fsm.state;
  const between = st === 'climb' || (st === 'ramp' && p.ramp?.kind !== 'terrain' && !(sim.limbs ?? []).some((l) => l.flex === p.ramp));
  let carry = null;
  if (p.carry && between) { carry = p.carry; p.carry = null; } else if (p.carry) sim.dropCarried(0);
  p.action = null; p.repairing = null; p.locked = true; p.body.vx = 0;
  sim.sleep = { t: 0, day: sim.day, home, carry };
  sim.lastNight = { home, at: sim.clock.t, quiet: sim.workdayLog.complaints === 0 };
  sim.events.emit('dayEnd', { day: sim.day, home });
}

/** Next morning: at the house door, rested, after a night in bed; at the checkpoint, late and stiff, after a night in the yard. */
export function wake(sim) {
  const W = sim.T.workday, p = sim.player, { home = false, carry = null } = sim.sleep ?? {};
  const healed = home && sim.lastNight?.quiet && p.quarters < p.maxQuarters;
  sim.sleep = null;
  sim.day++;
  sim.clock.t = (home ? W.wakeHour : W.lateWakeHour) / 24;
  sim.values.anger = 0;
  sim.workdayLog = freshLog();
  respawn(sim, { costNails: false, at: home ? houseDoor(sim) : sim.checkpoint });
  p.stamina = home ? 1 : W.lateStamina; p.exhausted = false; p.haste = 0;
  if (healed) p.quarters = Math.min(p.maxQuarters, p.quarters + W.restQuarters);
  if (carry) { p.carry = carry; sim.dropCarried(0); } // what he had hold of on a stair, a ladder or the bridge
  sim.say(p, sim.strings.get(!home ? 'workday.wakeLate' : healed ? 'workday.wakeRested' : 'workday.wake').replace('{day}', sim.day));
  if (!home) sim.events.emit('neighbor:say', { line: sim.strings.get('neighbor.late') });
  sim.events.emit('dayStart', { day: sim.day, home });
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
    if (!sim.workdayLog.evening && h >= W.bedHour) { // the clock turns yellow and chimes
      sim.workdayLog.evening = true;
      if (h < W.warnHour && houseDoor(sim)) sim.say(sim.player, sim.strings.get('workday.evening'));
      sim.events.emit('evening', {});
    }
    if (!sim.workdayLog.warned && h >= W.warnHour) { // and red, with a harder bell
      sim.workdayLog.warned = true;
      sim.events.emit('lateHour', {});
      sim.say(sim.player, sim.strings.get('workday.late'));
    }
    if (sim.day > 1 && !sim.workdayLog.delivered && h >= W.deliveryHour) deliver(sim);
  },
};

/** How late it is: 'day', 'evening' (bed is open) or 'late' (the last stretch before lights out). */
export function hourBand(sim) {
  const W = sim.T.workday, h = hourOf(sim.clock.t);
  return !workdayOn(sim) || h < W.bedHour ? 'day' : h < W.warnHour ? 'evening' : 'late';
}

/** Hours left before lights out (for the HUD and debug). */
export const hoursLeft = (sim) => Math.max(0, sim.T.workday.quitHour - hourOf(sim.clock.t));

/** Real seconds left before lights out (the demo's trip home). */
export const secondsLeft = (sim) => (hoursLeft(sim) / 24) * (sim.T.clock.dayLengthSec / (sim.movie?.hurry ? sim.movie.rate : sim.inspection?.hurry ? sim.inspection.rate : sim.clock.rate)); // M20: it won't hurry past the movie; M21: nor the inspector

/** Debug view: day, hours to lights out, bed, complaints, delivery state, and a box on the door. */
export function debugWorkday(sim, overlay) {
  if (!workdayOn(sim)) return;
  const W = sim.T.workday, d = houseDoor(sim), L = sim.lastNight;
  overlay.section('WORKDAY');
  overlay.value('day', sim.day);
  overlay.value('to lights out', `${hoursLeft(sim).toFixed(1)} h (${secondsLeft(sim).toFixed(0)} s)`);
  overlay.value('bed', bedOpen(sim) ? 'open' : `from ${W.bedHour}:00`);
  overlay.value('complaints', sim.workdayLog.complaints);
  if (L) overlay.value('last night', `${L.home ? 'in bed' : 'in the yard'}${L.quiet ? ', quiet' : ''}`);
  overlay.value('delivery', sim.day > 1 ? (sim.workdayLog.delivered ? 'in' : `at ${W.deliveryHour}:00`) : 'from day 2');
  if (d) overlay.box(d.x - W.doorReach, d.y - 66, W.doorReach * 2, 66, bedOpen(sim) ? '#8fe08a' : '#888');
  if (sim.sleep) overlay.value('asleep', `${sim.sleep.t.toFixed(1)} / ${W.sleepTime} s`);
}
