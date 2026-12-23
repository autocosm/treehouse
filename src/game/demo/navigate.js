// Demo route planner. A level's demo JSON names its floors (feet-height bands with an x span) and
// the links between them (stairs, ladders, the bridge), each entered at an x with keys to hold.
// navigate() turns "be at x on floor F" into this step's held actions: walk to the next link's
// entry, ride it until Luke stands on the far floor, repeat. The route is re-planned every step from
// wherever Luke is, so a respawn, a stumble or a knock just changes the plan (knocked onto the bridge: off by the end that leads on). Milestone: demo mode.

import { fullhouseOpen, liftKeys } from './fullhouse.js';
import { onBridge } from '../entities/bridge.js';

/** Floor id under Luke's feet, or null while on a stair, a ladder, mid-air or mid-bridge. */
export function floorOf(floors, x, feetY) {
  for (const [id, f] of Object.entries(floors)) {
    if (x >= f.x[0] && x <= f.x[1] && feetY >= f.y[0] && feetY <= f.y[1]) return id;
  }
  return null;
}

/** Floor for a world point (sockets, piles, the pulley): same bands, used for targets. */
export const floorAt = (floors, x, y) => floorOf(floors, x, y);

/** Can Luke use this link right now? Heavy loads can't go up ladders; the bridge (or the addition named in `needs`) has to exist. */
export function linkOpen(link, sim) {
  const p = sim.player, C = sim.T.carry;
  if (link.kind === 'ladder' && p.carry && p.carry.weight > C.ladderMaxWeight) return false; // spent: rest at the foot instead (navigate)
  if (link.needs === 'bridge' && !sim.bridge) return false;
  if (link.needs && link.needs !== 'bridge' && !sim.applied.includes(link.needs)) return false; // an addition id (the loft ladder)
  if (link.kind === 'zip' && (sim.zip?.trolley !== 'top' || (p.carry && !sim.T.zip.carry[p.carry.kind]))) return false; // M16: trolley up top, a load it takes
  if (link.kind === 'lift' || link.kind === 'pole') return fullhouseOpen(link, sim); // M18
  return true;
}

/**
 * Cheapest chain of links from (floor, x) to floor `to`: walking distance plus a flat cost per link.
 * @returns {object[] | null} links in order ([] when already there; `.cost` on the array), null when no route is open
 */
export function planRoute(nav, sim, from, x, to) {
  if (from === to) return Object.assign([], { cost: 0 });
  const best = { [from]: { cost: 0, x, path: [] } }, open = [from];
  while (open.length) {
    open.sort((a, b) => best[a].cost - best[b].cost);
    const f = open.shift(), here = best[f];
    for (const l of nav.links) {
      if (l.from !== f || !linkOpen(l, sim)) continue;
      const cost = here.cost + Math.abs(here.x - l.at) + (l.cost ?? 200);
      if (best[l.to] && best[l.to].cost <= cost) continue;
      best[l.to] = { cost, x: l.exit ?? l.at, path: [...here.path, l] };
      if (!open.includes(l.to)) open.push(l.to);
    }
  }
  return best[to] ? Object.assign(best[to].path, { cost: best[to].cost }) : null;
}

/**
 * Hold left / right to stop at x: let go early enough to brake (v² / 2 decel), so it settles.
 * @returns {boolean} true once there and nearly still
 */
export function walkTo(sim, x, keys, tol) {
  const p = sim.player, b = p.body, fx = b.x + b.w / 2, d = x - fx, v = b.vx;
  const decel = sim.T.groundDecel * (p.mods?.accel ?? 1);
  if (Math.abs(d) <= tol) return Math.abs(v) < sim.T.demo.settleSpeed; // inside: let go and let him settle
  const toward = Math.sign(d) === Math.sign(v);
  if (!toward || Math.abs(d) > (v * v) / (2 * decel) + tol * 0.5) keys[d > 0 ? 'right' : 'left'] = true;
  return false;
}

/** Fresh navigation state for one level's demo JSON. */
export function createNav(def) {
  return { floors: def.floors, links: def.links, link: null, linkT: 0, route: [], floor: null, status: '' };
}

/** The bridge link (from wherever Luke is on it) that starts the shortest way to floor `to`, or null. */
function wayOff(nav, sim, fx, to) {
  let best = null, least = Infinity;
  const spans = nav.links.filter((l) => l.kind === 'bridge' && linkOpen(l, sim));
  for (const l of spans) {
    const end = spans.find((k) => k.from === l.to)?.at ?? fx, route = planRoute(nav, sim, l.to, end, to), cost = route ? (route.cost ?? 0) + Math.abs(end - fx) : Infinity;
    if (cost < least) { least = cost; best = l; }
  }
  return best;
}

/**
 * One step toward (x, floor). Writes held actions into `keys`.
 * @returns {'arrived'|'moving'|'blocked'}
 */
export function navigate(nav, sim, target, keys, dt) {
  const p = sim.player, b = p.body, fx = b.x + b.w / 2, feet = b.y + b.h, D = sim.T.demo;
  const floor = floorOf(nav.floors, fx, feet);
  nav.floor = floor;
  if (nav.link) { // riding a link: keep its keys until Luke stands on the far floor
    nav.linkT += dt;
    if (floor === nav.link.to && p.onGround && p.fsm.state === 'ground') nav.link = null;
    else if (nav.linkT > D.linkKnocked && nav.link.kind !== 'lift' && floor && p.onGround && p.fsm.state === 'ground') { nav.status = `knocked off the ${nav.link.kind}`; nav.link = null; } // back at its foot, or M21 down on some other floor: plan again
    else if (nav.linkT > D.linkTimeout) { nav.status = `gave up on ${nav.link.kind}`; nav.link = null; }
    else if (nav.link.kind === 'lift') { nav.status = `elevator to ${nav.link.to}`; if (!liftKeys(nav.link, sim, nav.linkT, keys)) nav.link = null; return 'moving'; } // M18
    else { for (const k of nav.link.hold) keys[k] = true; nav.status = `${nav.link.kind} to ${nav.link.to}`; return 'moving'; }
  }
  if (!floor && onBridge(sim) && (nav.link = wayOff(nav, sim, fx, target.floor))) { nav.linkT = 0; return 'moving'; } // stepped or knocked onto the bridge: off by the end that leads there
  if (!floor && p.fsm.state === 'ramp' && p.ramp?.walkable) { nav.status = 'along the bridge'; return walkTo(sim, target.x, keys, D.arriveTol) ? 'arrived' : 'moving'; } // on the bridge with no link (woke on it): walk to the target along it
  if (!floor && p.onGround && p.fsm.state === 'ground') { // M21: knocked to the very edge of a deck, just past where its floor ends: step back on
    const back = Object.values(nav.floors).find((f) => feet >= f.y[0] && feet <= f.y[1] && fx >= f.x[0] - D.edgeReach && fx <= f.x[1] + D.edgeReach);
    if (back) { nav.status = 'back from the edge'; keys[fx < back.x[0] ? 'right' : 'left'] = true; return 'moving'; }
  }
  if (!floor) { nav.status = 'in transit'; return 'moving'; } // falling, climbing out, mid-bridge: wait
  const route = planRoute(nav, sim, floor, fx, target.floor);
  nav.route = route ?? [];
  if (!route) { nav.status = `no route to ${target.floor}`; return 'blocked'; }
  if (!route.length) { nav.status = `walk to ${Math.round(target.x)}`; return walkTo(sim, target.x, keys, target.tol ?? D.arriveTol) ? 'arrived' : 'moving'; }
  const l = route[0];
  nav.status = `to ${l.kind} at ${l.at}`;
  if (walkTo(sim, l.at, keys, l.kind === 'ladder' ? Math.min(D.arriveTol, sim.T.ladder.grabReach - 2) : D.arriveTol)) {
    const up = l.hold.includes('up'), need = l.kind === 'ladder' ? D.climbRest : 0;
    if (up && (p.exhausted || p.stamina < need)) { nav.status = `catch breath before the ${l.kind}`; return 'moving'; } // rest at the foot, don't take the long way round
    nav.link = l; nav.linkT = 0; if (l.kind !== 'lift') for (const k of l.hold) keys[k] = true;
  }
  return 'moving';
}

/** Does (x, y) lie on the rope bridge? (A load knocked out of Luke's hands halfway over.) */
export const onSpan = (sim, x, y) => { const s = sim.bridge?.surface; return !!s && x > s.x0 && x < s.x1 && Math.abs(y - s.heightAt(x)) < sim.T.demo.spanReach; };

/** One step toward a spot on the bridge: to the end that is quicker to reach, then out along it. @returns {'arrived'|'moving'|'blocked'} */
export function toSpan(nav, sim, x, keys, dt) {
  const b = sim.player.body, fx = b.x + b.w / 2, floor = floorOf(nav.floors, fx, b.y + b.h), D = sim.T.demo;
  const ends = nav.links.filter((l) => l.kind === 'bridge' && linkOpen(l, sim));
  if (onBridge(sim) || (!nav.link && ends.some((l) => l.from === floor))) {
    nav.link = null; nav.status = 'out along the bridge';
    return walkTo(sim, x, keys, D.arriveTol) ? 'arrived' : 'moving';
  }
  const cost = (l) => planRoute(nav, sim, floor, fx, l.from)?.cost ?? Infinity;
  const end = floor ? ends.sort((a, c) => cost(a) - cost(c))[0] : ends[0];
  return end ? navigate(nav, sim, { x: end.at, floor: end.from }, keys, dt) : 'blocked';
}
