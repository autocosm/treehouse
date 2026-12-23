// The neighbor in the yard (Level 10, M19; level object neighborChair {x, y}). They sit in a lawn chair by
// the back fence and nap from 1 to 3 PM and at night (tunables.neighbor.nap, night). Noise makes them
// cross (systems/neighborAnger.js): at stirAt a napper jolts and settles again, at appearAt they get up,
// shake a fist, walk to the generator, switch it off and go back to the chair; Luke has to pull-start it.
// It costs time, never hearts. A lemonade (addition spawn {type: 'lemonade'}) calms them and dulls every
// noise for the rest of the level. The head over the fence (entities/neighbor.js) stays down here. Feel
// values: tunables.neighbor. Running or riding on a bare stair is a noise too; walking, the elevator and
// the fire pole are quiet. M20 (Level 11): with a pizza and an invitation (spawn {type: 'invite'}) and a chair on
// the platform ({type: 'guestChair', x, y, ladder: x}) they come over at neighbor.comeAt, climb up and watch: then no
// noise makes them cross. M21 (Level 12): a seat with a `route` (entities/walker.js) and an hour `at` is invitation enough. Debug: debugNoise. Milestone: M19.

import { approach, createFSM, surfaceY } from '../engine.js';
import { createWalker, stepWalker } from './walker.js';

const SWITCH_REACH = 34; // px from the generator's middle to where they stand (art)
const NAPPING = new Set(['nap', 'jolt']);

/** Is it an hour the neighbor sleeps through? */
export function yardAsleep(sim) {
  const h = sim.clock.t * 24, N = sim.T.neighbor;
  return (h >= N.nap[0] && h < N.nap[1]) || h >= N.night[0] || h < N.night[1];
}

/** @param {object} sim @param {{x: number, y: number}} def the chair */
export function spawnYardNeighbor(sim, def) {
  const n = { sim, chair: { x: def.x, y: def.y }, x: def.x, y: def.y, face: -1, up: false, lemonade: false, invited: false, seat: null, chairs: [], walker: null, line: '', lineT: 0, trips: 0, stirred: false };
  n.fsm = createFSM(STATES, 'sit', n);
  sim.neighbor ??= { x: def.x, y: def.y, up: 0, line: '' };
  sim.neighbor.yard = n;
  sim.events.on('neighbor:appear', ({ line }) => { say(n, line); if (!n.up) n.fsm.go('rise'); });
  sim.events.on('neighbor:say', ({ line }) => say(n, line));
  sim.events.on('dayStart', () => { Object.assign(n, { x: n.chair.x, y: n.chair.y, face: -1 }); n.fsm.go('sit'); });
  return n;
}

/** Addition spawner: a cold drink. */
export const neighborSpawners = (sim) => ({
  invite: () => { const n = sim.neighbor?.yard; if (!n || !sim.inherited) return; n.invited = true; sim.values.anger = 0; say(n, sim.strings.get('neighbor.invited')); }, // M20
  guestChair: (sp) => { const n = sim.neighbor?.yard; if (n) { n.chairs.push({ x: sp.x, y: sp.y }); n.seat = { x: sp.x, y: sp.y, ladder: sp.ladder, at: sp.at, route: sp.route }; } },
  lemonade: () => { const n = sim.neighbor?.yard; if (!n || !sim.inherited) return; n.lemonade = true; sim.values.anger = 0; say(n, sim.strings.get('neighbor.thanks')); if (!n.up) n.fsm.go('sip'); },
});

/** M20: on their way to the movie, or in the front row. */
export const isGuest = (n) => n?.fsm.state === 'come' || n?.fsm.state === 'watch';
const movieTime = (n) => n.seat && (n.seat.route || n.invited) && n.sim.clock.t * 24 >= (n.seat.at ?? n.sim.T.neighbor.comeAt);

const say = (n, line) => { n.line = line; n.lineT = n.sim.T.neighbor.lineTime; };

/** Walk toward x along the ground (over the kicker too). @returns {boolean} there */
function walkTo(n, x, dt) {
  const S = n.sim;
  if (Math.abs(x - n.x) > 1) n.face = Math.sign(x - n.x);
  n.x = approach(n.x, x, S.T.neighbor.walk * dt);
  n.y = surfaceY(S.level.map, S.level.ramps, n.x, n.y, 20, 60)?.y ?? n.y;
  return n.x === x;
}

const STATES = {
  sit: { enter(n) { n.up = false; }, update(n, dt, f) { if (movieTime(n)) return 'come'; if (yardAsleep(n.sim)) return 'nap'; if (f.time > n.sim.T.neighbor.sipEvery && n.lemonade) return 'sip'; } },
  sip: { update(n, dt, f) { if (f.time > n.sim.T.neighbor.sipTime) return 'sit'; } },
  nap: {
    enter(n) { n.up = false; },
    update(n) {
      if (movieTime(n)) return 'come';
      if (!yardAsleep(n.sim)) return 'sit';
      const stir = n.sim.values.anger >= n.sim.T.neighbor.stirAt;
      if (stir && !n.stirred) { n.stirred = true; n.sim.events.emit('neighbor:stir', { x: n.x, y: n.y }); return 'jolt'; }
      if (!stir) n.stirred = false;
    },
  },
  jolt: { update(n, dt, f) { if (f.time > n.sim.T.neighbor.joltTime) return 'nap'; } },
  rise: { // on their feet, fist in the air
    enter(n) { n.up = true; n.trips++; n.face = -1; },
    update(n, dt, f) { if (f.time > n.sim.T.neighbor.fistTime) return n.sim.power?.gen?.running ? 'go' : 'back'; },
  },
  go: {
    update(n, dt) {
      const g = n.sim.power?.gen;
      if (!g?.running) return 'back'; // it stopped by itself: nothing to do there
      if (walkTo(n, g.x + SWITCH_REACH, dt)) return 'switch';
    },
  },
  switch: {
    enter(n) { n.face = -1; },
    update(n, dt, f) {
      const g = n.sim.power?.gen;
      if (f.time < n.sim.T.neighbor.switchTime) return;
      if (g?.running) { g.running = false; n.sim.events.emit('neighbor:switch', { x: g.x, y: g.y }); say(n, n.sim.strings.get('neighbor.switch')); }
      return 'back';
    },
  },
  come: { // M20: over the yard, up the ladder, into the front row
    enter(n) { n.up = false; n.walker = n.seat.route ? createWalker([{ x: n.x, y: n.y }, ...n.seat.route]) : null; },
    update(n, dt) {
      const w = n.walker, N = n.sim.T.neighbor;
      if (w) { const at = stepWalker(n.sim, w, { speed: N.walk, climb: N.walk }, dt); Object.assign(n, { x: w.x, y: w.y, face: w.face }); return at && w.i === w.route.length - 1 ? 'watch' : undefined; } // M21: all the way up to the roof
      const s = n.seat, climbing = n.x === s.ladder && n.y > s.y;
      if (climbing) { n.y = approach(n.y, s.y, n.sim.T.neighbor.walk * dt); return; }
      if (n.y > s.y) { walkTo(n, s.ladder, dt); return; }
      n.face = Math.sign(s.x - n.x) || 1; n.x = approach(n.x, s.x, n.sim.T.neighbor.walk * dt);
      if (n.x === s.x) return 'watch';
    },
  },
  watch: { enter(n) { n.up = false; n.face = 1; } },
  back: { update(n, dt) { if (walkTo(n, n.chair.x, dt)) { n.face = -1; return 'sit'; } } },
};

/** Each step (sim.js, with the texts). */
export function updateYardNeighbor(n, dt) {
  if (!n) return;
  n.lineT = Math.max(0, n.lineT - dt);
  const p = n.sim.player, s = p.ramp ?? p.riding?.surface; // boots or wheels on bare treads carry; walking, the elevator and the pole don't
  if (s?.kind === 'stair' && !s.walkable && (p.riding || p.runCarry > 1) && Math.abs(p.body.vx) > 1) n.sim.noise(n.sim.T.neighbor.stairNoise * dt, { what: 'stairs' });
  n.fsm.update(dt);
}

/** The clip that fits: sheet assets/sprites/neighbor.json. */
export const yardClip = (n) => ({ sit: n.lemonade ? 'sip' : 'sit', sip: 'sip', nap: 'nap', jolt: 'jolt', rise: 'fist', go: 'walk', switch: 'switch', back: 'walk', come: 'walk', watch: n.sim.movie?.phase === 'on' && !n.sim.movie.picture ? 'sit' : 'pizza' })[n.fsm.state];
/** In the chair (so the empty chair isn't drawn). */
export const inChair = (n) => NAPPING.has(n.fsm.state) || n.fsm.state === 'sit' || n.fsm.state === 'sip';

/** The line under the objectives: only when it matters. @returns {{text: string}|null} */
export function neighborLine(sim) {
  const n = sim.neighbor?.yard, st = n?.fsm.state;
  if (!n) return null;
  const key = st === 'rise' || st === 'go' || st === 'switch' ? 'l10.line.up' : NAPPING.has(st) ? (sim.values.anger >= sim.T.neighbor.stirAt ? 'l10.line.stir' : 'l10.line.nap') : null;
  return key ? { text: sim.strings.get(key) } : null;
}
