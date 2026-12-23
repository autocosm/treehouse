// Demo autopilot: plays a level's happy path by pressing the same actions a player would. The
// level's demo JSON (data/demo/<level>.json) lists goal steps (restock, take, build, cut, goto,
// wait, wear, bed), each with an optional caption that explains the objective on screen. Every step is
// re-checked against the sim each frame, so losing a beam to a raccoon, a wind stumble, a respawn
// or the 11 PM lights-out just sends Luke to fetch it again. Reflexes run before the goal: wait
// while asleep, brace on the bridge in a gust, set a load down and shoo a raccoon that comes for it, patch a
// weak spot in reach. Level 4: a plank in hand thwacks a raccoon instead of setting the plank down;
// squirrels get shooed like raccoons, live frays in reach get taped (rubber gloves on), and the switch
// step resets a tripped breaker first.
// The pulley is used when a load can't go up a ladder. M11: {ride} hauls on the board (demo/ride.js).
// M14: any hoist (the crate pulley or the block and tackle) is used when it is the shorter way up;
// {prune: limb id, at: [x, y]} saws off a marked limb; a crow or hawk coming in gets a swing.
// M15: the electric winch is hauled from the motor end when Luke is down there (a tripped breaker
// gets reset first); a coyote after Luke gets the air horn if he has one, else it is shooed like a
// raccoon. M16: the lumber cart (hitch, unhitch, load at the truck, unload as a fetch source) and the zip
// line (a demo link of kind zip). Evenings, Luke goes home to bed before
// lights out (demo/bedtime.js). Feel values: tunables.demo. Milestone: demo.

import { createNav, navigate, floorAt, planRoute, floorOf, onSpan, toSpan } from './navigate.js';
import { onBridge } from '../entities/bridge.js';
import { BIRDS } from '../entities/birds.js';
import { weakSpots } from '../systems/structure.js';
import { spareOf } from '../systems/objectives.js';
import { fraySpots, powerReady } from '../systems/power.js';
import { rideStep } from './ride.js';
import { bedtime, goHome } from './bedtime.js';
import { bedOpen } from '../systems/workday.js';
import { hoists, winchPowered } from '../entities/pulley.js';
import { fits } from '../systems/loads.js';
import { expressSteps, cartSource, byCart } from './express.js';
import { fullhouseSteps } from './fullhouse.js';
import { stormSteps, panelReflex } from './storm.js';

const centre = (b) => b.x + b.w / 2;

/** @param {object} def the level's demo JSON @param {object} sim */
export function createAutopilot(def, sim) {
  const bot = { def, nav: createNav(def), i: -1, st: null, t: 0, last: {}, keys: {}, caption: '', goal: '', target: null, done: false, skipped: 0, reflex: '', thwacks: 0 };
  sim.events.on('thwack', () => bot.thwacks++);
  sim.events.on('lifeLost', () => { bot.nav.link = null; bot.hop = null; }); // back at the checkpoint: plan afresh
  bot.tick = (dt) => tick(bot, sim, dt);
  return bot;
}

// ---------------------------------------------------------------- small helpers
const tap = (bot, keys, a) => { keys[a] = !bot.last[a]; };               // press on alternate frames
const pressHold = (bot, keys, a, active) => { keys[a] = active || !bot.last[a]; };
function socketById(sim, id) {
  for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); if (s.id === id) return s; }
  return null;
}
function nearest(list, x) { let best = null; for (const o of list) if (!best || Math.abs(o.x - x) < Math.abs(best.x - x)) best = o; return best; }
function toolboxes(sim) {
  const out = [];
  for (const e of sim.world.query('station')) { const s = sim.world.get(e, 'station'); if (s.type === 'toolbox') out.push({ x: s.x + s.w / 2, y: s.y }); }
  return out;
}
const goTo = (bot, sim, x, y, keys, dt, tol) => hop(bot, sim, x, y, keys, dt) ?? navigate(bot.nav, sim, { x, floor: floorAt(bot.def.floors, x, y), tol }, keys, dt);

/** Mike (2026-12-22): in a demo with `boardHops`, a long run along the same floor, hands empty or holding a plank, with the board
 *  close by, rides the board (demo/ride.js) instead of walking. Returns null when walking is the way. */
function hop(bot, sim, x, y, keys, dt) {
  const p = sim.player, D = sim.T.demo, F = bot.def.floors, fx = centre(p.body);
  if (!bot.hop) {
    const floor = floorOf(F, fx, p.body.y + p.body.h);
    if (!bot.def.boardHops || bot.nav.link || !p.onGround || (p.carry && !sim.T.board.haul[p.carry.kind]) || !floor || floor !== floorAt(F, x, y) || Math.abs(x - fx) < D.hopMin) return null;
    let board = null;
    for (const e of sim.world.query('item', 'board')) { const b = sim.world.get(e, 'body'); if (Math.abs(centre(b) - fx) <= D.hopNear && floorOf(F, centre(b), b.y + b.h) === floor && sim.world.get(e, 'board').charge > sim.T.board.pushback) board = b; } // M16: not a flat one
    if (!board) return null;
    bot.hop = { ride: { x: x - Math.sign(x - fx) * D.hopShort, floor, tol: D.hopTol } }; // park it short of the target, so L there takes the pile, not the board
  }
  const r = rideStep(bot, sim, keys, dt, bot.hop, (bx, by) => navigate(bot.nav, sim, { x: bx, floor: floorAt(F, bx, by) }, keys, dt));
  if (r !== 'moving') bot.hop = null;
  return 'moving';
}

/** The toolbox that is quickest to walk to; between floors, the one he was heading for. */
function toolboxFor(bot, sim) {
  const b = sim.player.body, fx = centre(b), F = bot.def.floors, all = toolboxes(sim), from = floorOf(F, fx, b.y + b.h);
  const same = bot.box && all.find((q) => q.x === bot.box.x && q.y === bot.box.y);
  if (!from) return same ?? nearest(all, fx);
  let best = null, least = Infinity;
  for (const q of all) {
    const route = planRoute(bot.nav, sim, from, fx, floorAt(F, q.x, q.y)), cost = route ? route.cost + Math.abs((route.at(-1)?.exit ?? fx) - q.x) : Infinity;
    if (cost < least) { least = cost; best = q; }
  }
  return (bot.box = best ?? nearest(all, fx));
}

/** Restock at the nearest toolbox (drop what's in hand there first: restocking needs empty hands). */
function restock(bot, sim, keys, dt) {
  const p = sim.player, box = toolboxFor(bot, sim);
  if (!box) return 'blocked';
  bot.goal = p.carry ? `drop the ${p.carry.kind} at the toolbox` : 'restock at the toolbox';
  if (goTo(bot, sim, box.x, box.y, keys, dt) === 'arrived') tap(bot, keys, 'interact');
  return 'moving';
}

/** Get an item of `kind` into Luke's hands: from the crate, a loose one, or a pile. M14: with `want`
 *  more of them to build with, a hoist still at the bottom gets filled up before it goes up. */
function fetch(bot, sim, kind, keys, dt, want = 1) {
  const p = sim.player, fx = centre(p.body), c = hoists(sim).find((h) => h.load?.kind === kind);
  if (p.carry) { // M16: clear of a cart, or L loads it back in
    const cart = byCart(sim);
    bot.goal = `put down the ${p.carry.kind}`;
    if (cart) goTo(bot, sim, cart.x + 80, cart.y, keys, dt); else if (p.onGround) tap(bot, keys, 'interact');
    return 'moving';
  }
  const more = c && c.y >= c.ground - 0.5 && c.stack.filter((it) => it.kind === kind).length < want && fits(sim.T, c.stack, c.capacity, kind);
  if (c?.winch && !more && c.y > c.top + 0.5 && !winchPowered(sim) && sim.power?.tripped) { // M15: the winch needs the power back
    const at = sim.power.breaker ?? sim.power.gen; bot.goal = 'reset the breaker for the winch';
    if (goTo(bot, sim, at.x, at.y, keys, dt) === 'arrived') tap(bot, keys, 'interact');
    return 'moving';
  }
  if (c?.winch && !more && c.y > c.top + 0.5 && floorOf(bot.def.floors, fx, p.body.y + p.body.h) === floorAt(bot.def.floors, c.x, c.ground)) { // M15: haul from the motor end
    bot.goal = `winch the ${kind} up`;
    if (goTo(bot, sim, c.x, c.ground, keys, dt) === 'arrived') pressHold(bot, keys, 'interact', c.hoisting);
    return 'moving';
  }
  if (c && !more) { // it's in the crate (or on the hook): hoist it from the top, take it out
    bot.goal = c.y <= c.top + 0.5 ? `take the ${kind} out of the crate` : `hoist the ${kind}`;
    if (goTo(bot, sim, c.x, c.top, keys, dt) === 'arrived') pressHold(bot, keys, 'interact', c.hoisting);
    return 'moving';
  }
  const loose = [];
  for (const e of sim.world.query('item', 'body')) {
    if (sim.world.get(e, 'item').kind !== kind) continue;
    const b = sim.world.get(e, 'body');
    const x = centre(b), y = b.y + b.h, span = onSpan(sim, x, y); // or knocked out of his hands on the bridge
    if (span || floorAt(bot.def.floors, x, y)) loose.push({ x, y, span });
  }
  const piles = [];
  for (const e of sim.world.query('pile')) { const pl = sim.world.get(e, 'pile'); if (pl.kind === kind && pl.count > 0) piles.push({ x: pl.x + pl.w / 2, y: pl.y }); }
  if (kind === 'toolbox') { // S + L lifts one off its spot
    const box = nearest(toolboxes(sim), fx); bot.goal = 'pick up the toolbox';
    if (box && goTo(bot, sim, box.x, box.y, keys, dt) === 'arrived') { keys.down = true; if (bot.last.down) tap(bot, keys, 'interact'); }
    return box ? 'moving' : 'blocked';
  }
  const near = nearest(loose, fx) ?? nearest(piles, fx), cart = cartSource(sim, kind); // M16: or unload the lumber cart, when it is closer
  const src = cart && (!near || Math.abs(cart.x - fx) < Math.abs(near.x - fx)) ? cart : near;
  if (!src) { bot.goal = `no ${kind} left`; return 'blocked'; }
  bot.goal = `take a ${kind}`;
  if ((src.span ? toSpan(bot.nav, sim, src.x, keys, dt) : goTo(bot, sim, src.x, src.y, keys, dt)) === 'arrived') tap(bot, keys, 'interact');
  return 'moving';
}

/** Carry what's in hand to (x, y): walk it there, or send it up in the crate pulley when that's the
 *  only way (too heavy for every ladder) or the shorter one. */
function deliver(bot, sim, x, y, keys, dt) {
  const p = sim.player, b = p.body, F = bot.def.floors, fx = centre(b);
  const from = floorOf(F, fx, b.y + b.h), to = floorAt(F, x, y);
  let c = null, crate = Infinity;
  for (const h of from && p.carry && !bot.nav.link ? hoists(sim) : []) { // the cheapest empty hoist from this floor
    if ((h.load && !(h.y >= h.ground - 0.5 && fits(sim.T, h.stack, h.capacity, p.carry.kind))) || from !== floorAt(F, h.x, h.ground)) continue;
    const after = planRoute(bot.nav, sim, floorAt(F, h.x, h.top), h.x, to);
    const cost = after ? Math.abs(fx - h.x) + (bot.def.hoistCost ?? sim.T.demo.pulleyCost) + after.cost + Math.abs(x - h.x) : Infinity;
    if (cost < crate) { c = h; crate = cost; }
    if (cost < Infinity && h.stack.some((it) => it.kind === p.carry.kind)) { c = h; crate = -Infinity; break; } // batching: it goes with the rest
  }
  if (c) {
    const walk = planRoute(bot.nav, sim, from, fx, to);
    if (!walk || crate < walk.cost + Math.abs(x - (walk.at(-1)?.exit ?? fx))) {
      bot.goal = `load the ${p.carry.kind} ${c.tackle || c.winch ? 'on the hook' : 'in the crate'}`;
      if (goTo(bot, sim, c.x, c.ground, keys, dt) === 'arrived') tap(bot, keys, 'interact');
      return 'moving';
    }
  }
  return goTo(bot, sim, x, y, keys, dt);
}

// ---------------------------------------------------------------- goal steps
const STEPS = {
  wait(bot, sim, keys, dt, s) { bot.goal = `wait ${s.wait}s`; return bot.t >= s.wait ? 'done' : 'moving'; },
  goto(bot, sim, keys, dt, s) { bot.goal = `go to ${s.goto.x}`; return navigate(bot.nav, sim, { x: s.goto.x, floor: s.goto.floor }, keys, dt) === 'arrived' ? 'done' : 'moving'; },
  restock(bot, sim, keys, dt) {
    const p = sim.player, S = sim.T.supplies, rope = !!sim.level.def.supplies?.rope, tape = !!sim.level.def.supplies?.tape;
    if (p.inv.nails >= S.nailsMax && (!rope || p.inv.rope >= S.ropeMax) && (!tape || p.inv.tape >= S.tapeMax)) return 'done';
    return restock(bot, sim, keys, dt);
  },
  wear(bot, sim, keys, dt, s) {
    const p = sim.player;
    if (p.armor[s.wear]) return 'done';
    let q = null;
    for (const e of sim.world.query('pickup')) { const k = sim.world.get(e, 'pickup'); if (k.kind === s.wear && !k.taken) q = k; }
    if (!q) return 'done';
    bot.goal = `put on the ${s.wear}`;
    goTo(bot, sim, q.x, q.y, keys, dt); // on by touch (Mike, 2026-12-22)
    return 'moving';
  },
  thwack(bot, sim, keys, dt, s) { // show off the plank: take one, walk up to the pest, the reflex swings it
    s.n0 ??= bot.thwacks;
    if (bot.thwacks > s.n0) return 'done';
    const p = sim.player;
    if (p.carry?.kind !== 'plank') return fetch(bot, sim, 'plank', keys, dt);
    let c = null;
    for (const e of sim.world.query(s.thwack)) c = sim.world.get(e, s.thwack);
    if (!c) return 'done';
    bot.goal = `thwack the ${s.thwack} with the plank`;
    const at = c.fsm.state === 'hidden' ? c.home : { x: centre(c.body), y: c.body.y + c.body.h };
    goTo(bot, sim, at.x - p.facing * 40, at.y, keys, dt, 30);
    return 'moving';
  },
  ride: (bot, sim, keys, dt, s) => rideStep(bot, sim, keys, dt, s, (x, y) => goTo(bot, sim, x, y, keys, dt)), // M11: demo/ride.js
  prune(bot, sim, keys, dt, s) { // M14: saw off a marked limb from where it can be reached
    const l = sim.limbs?.find((q) => q.id === s.prune), p = sim.player;
    if (!l || l.flex.broken) return 'done';
    if (p.carry) { bot.goal = `put down the ${p.carry.kind}`; if (p.onGround) tap(bot, keys, 'interact'); return 'moving'; }
    bot.goal = `prune ${s.prune}`;
    if (goTo(bot, sim, s.at[0], s.at[1], keys, dt) === 'arrived') tap(bot, keys, 'tool'); // the reflex keeps J held while sawing
    return 'moving';
  },
  bed(bot, sim, keys, dt, s) { // turn in as soon as bed is open; before that, or once he has slept, carry on (demo/bedtime.js)
    s.day0 ??= sim.day;
    if (sim.day > s.day0 || !bedOpen(sim)) return 'done';
    goHome(bot, sim);
    return 'moving';
  },
  take(bot, sim, keys, dt, s) { return sim.player.carry?.kind === s.take ? 'done' : fetch(bot, sim, s.take, keys, dt); },
  cut(bot, sim, keys, dt, s) {
    const p = sim.player;
    s.planks0 ??= countItems(sim, 'plank');
    if (countItems(sim, 'plank') > s.planks0) return 'done';
    if (p.carry?.kind !== 'beam') return spareOf(sim, 'beam') < 1 ? 'done' : fetch(bot, sim, 'beam', keys, dt);
    let saw = null;
    for (const e of sim.world.query('station')) { const st = sim.world.get(e, 'station'); if (st.type === 'saw') saw = st; }
    bot.goal = 'cut the spare beam into planks';
    if (saw && goTo(bot, sim, saw.x + saw.w / 2, saw.y, keys, dt) === 'arrived') pressHold(bot, keys, 'tool', !!p.action);
    return 'moving';
  },
  build(bot, sim, keys, dt, s) {
    const p = sim.player, sock = socketById(sim, s.build);
    if (!sock) return 'blocked';
    s.have0 ??= sock.have;
    if (sock.filled || (s.once && sock.have > s.have0)) return 'done';
    if (p.action) { keys.interact = true; return 'moving'; } // building: keep holding
    const short = Object.entries(sock.cost).some(([k, n]) => p.inv[k] < n);
    if (short) return restock(bot, sim, keys, dt);
    if (sock.needsPower && !powerReady(sim)) { // the switch: reset a tripped breaker, else wait for the power
      const P = sim.power, dead = P?.tripped && fraySpots(sim).find((f) => f.fray >= 1);
      if (dead && sim.player.inv.tape < sim.T.power.tape) return restock(bot, sim, keys, dt);
      if (dead) { bot.goal = 'tape the short first'; goTo(bot, sim, dead.x, dead.y, keys, dt); return 'moving'; } // the reflex tapes it
      const at = P?.tripped ? (P.breaker ?? P.gen) : null;
      bot.goal = at ? 'reset the breaker' : 'wait for power';
      if (at && goTo(bot, sim, at.x, at.y, keys, dt) === 'arrived') tap(bot, keys, 'interact');
      return 'moving';
    }
    const sx = s.at ?? sock.x - sim.T.build.socketReach / 2; // build from the near edge: the socket itself is thin air until built
    if (sock.accepts && p.carry?.kind !== sock.accepts) return fetch(bot, sim, sock.accepts, keys, dt, s.haul ?? sock.need - sock.have); // `haul`: fill a hoist with more for the steps after
    if (!sock.accepts && p.carry) { bot.goal = `put down the ${p.carry.kind}`; if (p.onGround) tap(bot, keys, 'interact'); return 'moving'; }
    bot.goal = sock.accepts ? `build ${s.build} with the ${sock.accepts}` : `build ${s.build} (rope)`;
    if (deliver(bot, sim, sx, sock.y, keys, dt) === 'arrived') tap(bot, keys, 'interact');
    return 'moving';
  },
};
Object.assign(STEPS, expressSteps({ goTo, tap }), stormSteps({ goTo, tap, restock, fetch }), fullhouseSteps({ goTo, tap, restock })); // M16: hitch, unhitch, load (demo/express.js); M17: storm, shovel (demo/storm.js); M18: mend (demo/fullhouse.js)
const kindOf = (s) => Object.keys(STEPS).find((k) => k in s) ?? 'caption';
function countItems(sim, kind) { let n = 0; for (const e of sim.world.query('item')) if (sim.world.get(e, 'item').kind === kind) n++; return n; }

// ---------------------------------------------------------------- reflexes (before the goal)
function reflex(bot, sim, keys, dt) {
  const p = sim.player, D = sim.T.demo, R = sim.T.raccoon;
  if (sim.sleep) { bot.nav.link = null; return 'asleep (lights out)'; }
  if (p.clung) { tap(bot, keys, 'tool'); return 'shake the raccoon off'; }
  if (p.fsm.state === 'ride' && !bot.st?.ride && !bot.hop) { keys.up = true; tap(bot, keys, 'jump'); return 'hop off the board'; } // W + K: off the board
  const br = sim.bridge;
  if (br && onBridge(sim) && br.railing && p.carry && br.sway > (bot.bracing ? D.braceSway * 0.7 : D.braceSway)) {
    bot.bracing = true; keys.down = true; return 'brace on the railing';
  }
  bot.bracing = false;
  if (p.repairing) { keys.tool = true; return 'patching'; }
  if (p.action || p.locked || p.fsm.state !== 'ground') return '';
  const fx = centre(p.body), fy = p.body.y + p.body.h;
  const pest = raccoonNear(sim, fx, fy, p.carry ? D.guardRange : R.bigReach - 8);
  if (pest && p.carry?.kind === 'plank') { // a plank in hand: wait for it and thwack it
    const dx = centre(pest.body) - fx;
    if (Math.sign(dx) !== p.facing) { keys[dx > 0 ? 'right' : 'left'] = true; return 'turn to face it'; }
    if (Math.abs(dx) <= sim.T.swing.plankReach - 8 && (p.swingT ?? 0) <= 0) tap(bot, keys, 'tool');
    return 'thwack it with the plank';
  }
  if (pest && p.carry) { tap(bot, keys, 'interact'); return `set the ${p.carry.kind} down: raccoon`; } // can't swing with full hands
  const coyote = p.inv.horn > 0 && (!p.carry || p.carry.kind === 'plank') && raccoonNear(sim, fx, fy, sim.T.coyote.hornRange - 20, ['coyote']);
  if (coyote) { if ((p.swingT ?? 0) <= 0) tap(bot, keys, 'tool'); return 'air horn at the coyote'; } // M15
  const bird = birdNear(sim, fx, fy);
  if (bird && (!p.carry || p.carry.kind === 'plank')) { // M14: swing at a bird coming in
    const dx = bird.x - fx;
    if (Math.sign(dx) !== p.facing) { keys[dx > 0 ? 'right' : 'left'] = true; return `turn to the ${bird.kind}`; }
    if ((p.swingT ?? 0) <= 0) tap(bot, keys, 'tool');
    return `shoo the ${bird.kind}`;
  }
  if (p.carry) return panelReflex(sim, keys); // M17
  const spot = D.repair && weakSpots(sim).find((w) => Math.abs(w.x - fx) < sim.T.repair.reach && Math.abs(w.y - fy) < sim.T.repair.reach);
  if (spot && p.inv.nails >= sim.T.repair.nails) { tap(bot, keys, 'tool'); return `patch ${spot.id}`; }
  const fray = (p.armor.rubber || !sim.power?.energized) && p.inv.tape >= sim.T.power.tape && fraySpots(sim).find((w) => Math.abs(w.x - fx) < sim.T.repair.reach && Math.abs(w.y - fy) < 30);
  if (fray) { tap(bot, keys, 'tool'); return `tape ${fray.id}`; }
  if (!pest) { bot.shoo = 0; return ''; }
  const dx = centre(pest.body) - fx;
  if (Math.sign(dx) !== p.facing) { keys[dx > 0 ? 'right' : 'left'] = true; return `turn to the ${pest.kind}`; }
  if ((p.swingT ?? 0) > 0) return `shoo the ${pest.kind}`;
  if (Math.abs(dx) <= R.scareReach - 4) { tap(bot, keys, 'tool'); return `shoo the ${pest.kind}`; }
  // out of quick reach (a timid one keeps its distance): wind up a big swing, then let go
  bot.shoo = (bot.shoo ?? 0) + dt;
  if (bot.shoo < sim.T.swing.bigTime + 0.05) keys.tool = true; else bot.shoo = 0;
  return `big swing at the ${pest.kind}`;
}

const HUNTING = new Set(['stalk', 'crouch', 'lunge', 'snap', 'skid']);
/** A raccoon, squirrel (or M15 coyote) after Luke (or close and on his level), not hiding, fleeing or knocked silly. */
function raccoonNear(sim, fx, fy, range, kinds = ['raccoon', 'squirrel', 'coyote']) {
  for (const kind of kinds) for (const e of sim.world.query(kind)) {
    const c = sim.world.get(e, kind), st = c.fsm.state;
    if (st === 'hidden' || st === 'flee' || st === 'retreat' || st === 'thwacked' || st === 'zapped' || st === 'den' || st === 'home' || st === 'dodge') continue;
    if (kind === 'coyote' && !HUNTING.has(st)) continue; // M15: only one coming for Luke
    if (Math.abs(centre(c.body) - fx) <= range && Math.abs(c.body.y + c.body.h - fy) <= 40) return c;
  }
  return null;
}

/** A crow or hawk after Luke and nearly in swing reach. */
function birdNear(sim, fx, fy) {
  const B = sim.T.birds;
  for (const kind of BIRDS) for (const e of sim.world.query(kind)) {
    const c = sim.world.get(e, kind);
    if ((c.state === 'swoop' || c.state === 'hover' || c.state === 'dive') && Math.abs(c.x - fx) <= sim.T.raccoon.scareReach + B.shooPad - 6 && Math.abs(c.y - (fy - 34)) <= B.shooHeight) return c;
  }
  return null;
}

// ---------------------------------------------------------------- the step loop
function tick(bot, sim, dt) {
  const keys = {}, D = sim.T.demo;
  if (bot.done) return (bot.last = keys);
  if (!bot.st) {
    bot.i++;
    if (bot.i >= bot.def.steps.length) { bot.done = true; return (bot.last = keys); }
    bot.st = structuredClone(bot.def.steps[bot.i]); bot.t = 0; bot.nav.link = null; bot.hop = null;
    if (bot.st.caption) bot.caption = sim.strings.get(bot.st.caption);
  }
  const s = bot.st, kind = kindOf(s);
  bot.reflex = reflex(bot, sim, keys, dt);
  if (bot.reflex || bedtime(bot, sim, keys, dt)) { bot.last = keys; return keys; }
  bot.t += dt;
  const r = kind === 'caption' ? 'done' : STEPS[kind](bot, sim, keys, dt, s);
  if (r === 'done') bot.st = null;
  else if (bot.t > (s.max ?? D.stepTimeout)) { bot.skipped++; console.warn(`[demo] step ${bot.i + 1} (${kind}) timed out: ${bot.goal}`); bot.st = null; }
  bot.keys = keys;
  return (bot.last = keys);
}

/** Debug view: step, goal, route, reflex, held keys, and a box at the walk target. */
export function debugAutopilot(bot, sim, overlay) {
  if (!bot) return;
  overlay.section('DEMO');
  const s = bot.def.steps[bot.i];
  overlay.value('step', bot.done ? 'done' : `${bot.i + 1}/${bot.def.steps.length} ${s ? kindOf(s) : ''} ${s?.[kindOf(s)] ?? ''}`);
  overlay.value('goal', bot.goal);
  overlay.value('route', `${bot.nav.floor ?? '-'}: ${bot.nav.status}`);
  if (bot.reflex) overlay.value('reflex', bot.reflex);
  overlay.value('keys', Object.keys(bot.last).filter((k) => bot.last[k]).join(' ') || '-');
  overlay.value('skipped', bot.skipped);
  for (const l of bot.nav.route) overlay.box(l.at - 4, floorY(bot.def.floors[l.from]) - 8, 8, 8, '#f0f');
  void sim;
}
const floorY = (f) => f.y[1];
