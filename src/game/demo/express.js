// Demo steps for Level 7's express lane (M16): {hitch: true} hitches the nearest lumber cart (S + L),
// {unhitch: true} parks it, {load: true} waits at the tailgate while the driver loads it. fetch()
// in autopilot.js uses cartSource() to unload a cart (the top item first: what isn't wanted is set
// down clear of the cart, else L would load it straight back). Milestone: M16.

import { towedCart } from '../entities/cart.js';

const centre = (b) => b.x + b.w / 2;
const nearestCart = (sim, x) => (sim.carts ?? []).reduce((best, c) => (!best || Math.abs(c.x - x) < Math.abs(best.x - x) ? c : best), null);

/** A parked cart with an item of `kind` in it, as a fetch source {x, y}. */
export function cartSource(sim, kind) {
  const c = (sim.carts ?? []).find((q) => !q.hitched && q.stack.some((it) => it.kind === kind));
  return c ? { x: c.x, y: c.y, cart: c } : null;
}

/** Is Luke within the cart's L reach? (set things down clear of it) */
export function byCart(sim) {
  const p = sim.player, fx = centre(p.body);
  return (sim.carts ?? []).find((c) => Math.abs(fx - c.x) <= sim.T.cart.reach + c.w / 2 + 6 && Math.abs(p.body.y + p.body.h - c.y) < 30) ?? null;
}

/** @param {object} h autopilot helpers: { goTo, tap } */
export function expressSteps(h) {
  const hitchToggle = (bot, sim, keys, dt, want) => {
    const p = sim.player, c = want ? nearestCart(sim, centre(p.body)) : towedCart(sim);
    if (!c || c.hitched === want) return 'done';
    bot.goal = want ? 'hitch the cart' : 'unhitch the cart';
    if (p.fsm.state === 'ride') { h.tap(bot, keys, 'interact'); return 'moving'; } // step off first
    if (h.goTo(bot, sim, c.x - 30, c.y, keys, dt) === 'arrived') { keys.down = true; h.tap(bot, keys, 'interact'); }
    return 'moving';
  };
  return {
    hitch: (bot, sim, keys, dt) => hitchToggle(bot, sim, keys, dt, true),
    unhitch: (bot, sim, keys, dt) => hitchToggle(bot, sim, keys, dt, false),
    load(bot, sim) {
      const tr = sim.truck;
      bot.goal = 'the driver loads the cart';
      return !tr || !tr.here || !tr.stack.length ? 'done' : 'moving';
    },
  };
}
