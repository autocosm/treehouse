// Demo step for Level 10 (Sound Check, M19): {play: socket id} sits Luke at the drums and holds L until the
// song is through. With the power out it gets that back first: resets the breaker, or pull-starts the
// generator the neighbor switched off. Milestone: M19.

/** @param {object} h autopilot helpers: { goTo, tap, socketById } */
export function workshopSteps(h) {
  return {
    play(bot, sim, keys, dt, s) {
      const p = sim.player, d = sim.drums, P = sim.power, sock = h.socketById(sim, s.play);
      if (!sock || sock.filled) return 'done';
      if (!d) return 'blocked';
      if (p.carry) { bot.goal = `put down the ${p.carry.kind}`; if (p.onGround) h.tap(bot, keys, 'interact'); return 'moving'; }
      if (P.tripped || !P.gen.running) {
        const at = P.tripped ? P.breaker ?? P.gen : P.gen;
        bot.goal = P.tripped ? 'reset the breaker' : 'start the generator again';
        if (h.goTo(bot, sim, at.x, at.y, keys, dt) === 'arrived') { if (p.action) keys.interact = true; else h.tap(bot, keys, 'interact'); }
        return 'moving';
      }
      bot.goal = 'play one song through';
      if (d.playing || h.goTo(bot, sim, d.seat, d.y, keys, dt) === 'arrived') keys.interact = true;
      return 'moving';
    },
  };
}
