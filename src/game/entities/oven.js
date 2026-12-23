// The brick pizza oven on the sycamore deck (Level 11, M20). It goes up in three parts (addition spawn {type:
// 'oven', part: 'hearth' | 'dome' | 'chimney', x, y, deck: the deck it stands on, x0, x1: where its sparks land}) and
// is lit once the chimney draws. L with empty hands slides a pizza in; it bakes oven.bake s, then L takes it out;
// left oven.burn s longer it burns. The pizza is an item: it rides the board and the zip line. With a pizza in
// it, or all through the movie, a gust makes the oven throw sparks onto the deck: each smoulders oven.ember s
// and wears it (oven.emberWear) until Luke stamps it out by walking over it. Feel values: tunables.oven. Debug: debugMovie. Milestone: M20.

const PARTS = ['hearth', 'dome', 'chimney'];

/** @param {object} sim @returns {Record<string, Function>} addition spawners */
export function ovenSpawners(sim) {
  sim.oven = null;
  sim.events.on('collapsed', ({ id }) => {
    const part = PARTS.find((k) => id === `l11-${k}`);
    if (part && sim.oven) { delete sim.oven.parts[part]; sim.oven.t = null; }
  });
  return {
    oven: (sp) => { const o = (sim.oven ??= { x: sp.x, y: sp.y, deck: sp.deck, x0: sp.x0, x1: sp.x1, parts: {}, t: null, sparks: [], sparkT: 0, stamped: 0, baked: 0, burnt: 0 }); o.parts[sp.part] = true; },
  };
}

/** Is it built and lit? */
export const ovenLit = (sim) => !!sim.oven && PARTS.every((k) => sim.oven.parts[k]);
/** What the pizza in it is: null, 'baking', 'ready' or 'burnt'. */
export function pizzaState(sim) {
  const t = sim.oven?.t, O = sim.T.oven;
  return t == null ? null : t < O.bake ? 'baking' : t < O.bake + O.burn ? 'ready' : 'burnt';
}

/** Its part of the interaction pass (systems/carrying.js). @returns {boolean} handled */
export function ovenInteract(sim, head, fx, fy, grounded) {
  const o = sim.oven, p = sim.player;
  if (!ovenLit(sim) || p.carry || !grounded || Math.abs(fx - o.x) > sim.T.oven.reach || Math.abs(fy - o.y) > 6) return false;
  const st = pizzaState(sim), verb = { baking: 'Baking...', ready: 'Take pizza', burnt: 'Scrape it out' }[st] ?? 'Slide a pizza in';
  sim.prompts.show('L', verb, head, st === 'baking');
  if (st === 'baking' || !sim.input.pressed('interact')) return true;
  sim.input.consume?.('interact');
  sim.prompts.used(verb);
  if (!st) { o.t = 0; sim.events.emit('ovenIn', {}); return true; }
  o.t = null;
  if (st === 'ready') { o.baked++; p.carry = { kind: 'pizza', weight: sim.T.materials.pizza, home: null }; sim.events.emit('pizzaOut', {}); }
  return true;
}

export const ovenSystem = {
  name: 'oven',
  update(sim, dt) {
    const o = sim.oven, O = sim.T.oven, p = sim.player;
    if (!o) return;
    if (o.t != null) {
      const was = pizzaState(sim); o.t += dt; const now = pizzaState(sim);
      if (now !== was && now === 'ready') sim.events.emit('ovenReady', { x: o.x, y: o.y });
      if (now !== was && now === 'burnt') { o.burnt++; sim.events.emit('pizzaBurnt', { x: o.x, y: o.y }); }
    }
    // sparks in a gust, and what they do where they land
    const stoked = o.t != null || sim.movie?.phase === 'on', gusty = ovenLit(sim) && stoked && sim.wind.gust > O.gust;
    o.sparkT = gusty ? o.sparkT - dt : 0;
    if (gusty && o.sparkT <= 0) {
      o.sparkT = O.sparkEvery;
      const x = o.x0 + (o.x1 - o.x0) * sim.rng.next();
      if (o.sparks.length < O.sparksMax) { o.sparks.push({ x, y: o.y, t: 0 }); sim.events.emit('spark', { x, y: o.y, from: o.x }); }
    }
    const fx = p.body.x + p.body.w / 2, onDeck = p.onGround && Math.abs(p.body.y + p.body.h - o.y) < 6;
    o.sparks = o.sparks.filter((s) => {
      s.t += dt;
      if (s.t < O.fly) return true; // still in the air
      if (onDeck && Math.abs(fx - s.x) <= O.stamp) { o.stamped++; sim.events.emit('stamp', { x: s.x, y: s.y }); return false; }
      return s.t < O.fly + O.ember;
    });
    if (sim.structure.has(o.deck)) (sim.wear[o.deck] ??= {}).embers = O.emberWear * o.sparks.filter((s) => s.t >= O.fly).length;
  },
};
