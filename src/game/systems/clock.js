// Day clock: time of day 0..1 (0.5 = noon) advances by level rate / dayLengthSec. Light rises after
// sunrise, falls toward sunset, times cloud cover; night keeps a little light. Light drives the
// darkness overlay and raccoon boldness. Milestone: M4.

export function createClock(def) {
  return { t: def?.start ?? 0.5, rate: def?.rate ?? 1, cloud: def?.cloud ?? 0 };
}

export function lightAt(t, cloud, C) {
  const day = (t - C.sunrise) / (C.sunset - C.sunrise);
  const sun = day <= 0 || day >= 1 ? 0 : Math.sin(Math.PI * day);
  const lit = Math.min(1, sun * 1.6); // flat bright middle, falls off near the ends
  return C.nightLight + (1 - C.nightLight) * lit * (1 - 0.35 * cloud);
}

export const clockSystem = {
  name: 'clock',
  update(sim, dt) {
    const c = sim.clock, T = sim.T;
    c.t = (c.t + (dt * c.rate) / T.clock.dayLengthSec) % 1;
    sim.values.light = lightAt(c.t, c.cloud, T.clock);
  },
};

/** "6:40 PM" from 0..1 */
export function clockLabel(t) {
  const mins = Math.floor(t * 24 * 60), h = Math.floor(mins / 60) % 24, m = mins % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
