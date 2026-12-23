// The television (Level 11, M20): far too big for a treehouse. It comes on the lumber truck and travels only
// on the cart and in the chain hoist (tunables.materials.tv: no ladder, no board, a crawl in Luke's arms).
// Every hard knock dents its box: the cart landing faster than tv.cartKnock, or the box itself landing faster
// than tv.dropKnock (dropped, spilled, or a jump with it in his arms). tv.cracksAt knocks crack the screen:
// that one is junk, and a new one comes on the truck the next morning (systems/deliveries.js orderIn). No
// meter: the box shows the dents (tvPicture). Addition spawns: {type: 'tvFrame', x0, x1, top, floor}, {type:
// 'tvBracket', x, y}, {type: 'television', x, y (bottom edge)}: hung, it is a device on the power (power.loads.tv
// while it is on; systems/movie.js switches it on). Feel values: tunables.tv. Debug: debugMovie. Milestone: M20.

import { hoists } from './pulley.js';
import { orderIn } from '../systems/deliveries.js';

export const JUNK = 'tvCracked'; // the item kind a cracked one turns into

/** TV state on the sim, and its addition spawners. Call before additions go in. */
export function createTelevision(sim) {
  const V = sim.telly = { knocks: 0, cracked: 0, cool: 0, frame: null, bracket: null, hung: null };
  Object.assign(sim.spawners, {
    tvFrame: (sp) => { V.frame = sp; },
    tvBracket: (sp) => { V.bracket = sp; },
    television: (sp) => { V.hung = { kind: 'tv', x: sp.x, y: sp.y, on: false }; sim.power.devices.push(V.hung); },
  });
  sim.events.on('collapsed', ({ id }) => {
    if (id === 'l11-frame') V.frame = null;
    if (id === 'l11-bracket') V.bracket = null;
    if (id === 'l11-tv') { sim.power.devices = sim.power.devices.filter((d) => d !== V.hung); V.hung = null; }
  });
  return V;
}

/** Which picture a TV on the move has: a clean box, or a dented one. */
export const tvPicture = (sim) => (sim.telly?.knocks > 0 ? 'tvBoxDented' : 'tvBox');

/** A hard knock at (x, y). */
export function knockTv(sim, x, y) {
  const V = sim.telly, K = sim.T.tv;
  if (V.cool > 0) return; // one landing is one knock
  V.cool = K.knockGap; V.knocks++;
  sim.camera?.shake(K.shake);
  if (V.knocks >= K.cracksAt) { crack(sim, x, y); return; }
  sim.events.emit('tvKnock', { x, y, n: V.knocks });
  sim.events.emit('word', { word: 'wham', x, y: y - 40 });
  sim.say(sim.player, sim.strings.get(V.knocks === K.cracksAt - 1 ? 'l11.tv.last' : 'l11.tv.knock'));
}

/** The screen goes: this one is junk wherever it is, and another is on tomorrow's truck. */
function crack(sim, x, y) {
  const V = sim.telly, p = sim.player, swap = (it) => { if (it?.kind === 'tv') it.kind = JUNK; };
  for (const id of sim.world.query('item')) swap(sim.world.get(id, 'item'));
  for (const s of [...(sim.carts ?? []), ...hoists(sim)]) s.stack.forEach(swap);
  swap(p.carry);
  V.knocks = 0; V.cracked++;
  orderIn(sim, 'tv');
  sim.events.emit('tvCrack', { x, y });
  sim.events.emit('word', { word: 'splat', x, y: y - 40 });
  sim.say(p, sim.strings.get('l11.tv.crack'));
}

/** Runs before the drums system, which clears player.fellAt (his landing speed). */
export const televisionSystem = {
  name: 'television',
  update(sim, dt) {
    const V = sim.telly, K = sim.T.tv, p = sim.player;
    V.cool = Math.max(0, V.cool - dt);
    for (const c of sim.carts ?? []) if (c.hit >= K.cartKnock && c.stack.some((it) => it.kind === 'tv')) knockTv(sim, c.x, c.y);
    if (p.carry?.kind === 'tv' && p.onGround && p.fellAt > K.dropKnock) knockTv(sim, p.body.x + p.body.w / 2, p.body.y + p.body.h);
    for (const id of sim.world.query('item', 'body')) {
      const it = sim.world.get(id, 'item'), b = sim.world.get(id, 'body');
      if (it.kind !== 'tv') continue;
      if (b.vy > 0) { it.fall = b.vy; continue; }
      if (it.fall > K.dropKnock) knockTv(sim, b.x + b.w / 2, b.y + b.h);
      it.fall = 0;
    }
  },
};

