// Movie night (Level 11, M20). A level's `movie` block: {start, end: hours, can: where a spare gas can stands,
// problems: [{at: s into the movie, kind}]} (a list of kinds: one of them, picked by the sim's rng). It starts at
// `start` once everything else on the main list is built (up to movie.late hours late, else tomorrow night), and
// is over at `end`: that fills the socket marked `play`. Until then the clock hurries while nothing is left to do.
// One value counts, sim.movie.patience 0..1: it runs out in movie.patience s without a picture (no power, or
// the antenna off the station) and comes back slowly with one; a burnt or stolen pizza costs a slice of it, a pizza
// served (L at the bench) fills it up. At 0 the audience goes home: they are back the next night.
// Problems come one after another, all over the treehouse: `antenna` (a gust turns it), `fuel` (the generator is
// nearly dry), `pizza` (one is about to burn), `breaker` (it trips), `cable` (chewed through), `raccoon`
// (after the pizza on the bench). HUD: movieLine, and an arrow at each problem (ui/hud-movie.js).
// Feel values: tunables.movie. Debug: debugMovie. Milestone: M20.

import { trip, breakerLimit } from './power.js';
import { clockLabel } from './clock.js';
import { spawnItem } from '../entities/material.js';
import { knockAntenna, signal, updateAntenna } from '../entities/antenna.js';
import { pizzaState } from '../entities/oven.js';

const hour = (sim) => sim.clock.t * 24;
const socketsOf = (sim) => [...sim.world.query('socket')].map((id) => sim.world.get(id, 'socket'));
const showSocket = (sim) => socketsOf(sim).find((s) => s.play === 'movie');

/** Movie state on the sim (null in a level without a `movie` block), and the bench's spawner. */
export function createMovie(sim) {
  const def = sim.level.def.movie;
  sim.movie = null; sim.bigBench = null;
  sim.spawners.movieBench = (sp) => { sim.bigBench = { x: sp.x, y: sp.y }; };
  if (!def) return;
  const M = sim.movie = { def, phase: 'day', t: 0, patience: 1, picture: false, dark: 0, jobs: [], next: 0, served: 0, nights: 0, hurry: false, rate: sim.clock.rate };
  const stop = () => { if (M.phase === 'on') end(sim, 'lost'); };
  sim.events.on('dayEnd', stop);
  sim.events.on('dayStart', () => { if (M.phase === 'lost') M.phase = 'day'; });
}

/** The next problem kinds, by what starts them, when they are dealt with, and where. */
const JOBS = {
  antenna: { start(sim) { sim.wind.scripted.push({ at: sim.wind.t, strength: sim.T.movie.gust, duration: sim.T.movie.gustTime }); knockAntenna(sim); }, done: (sim) => signal(sim), at: (sim) => sim.antenna },
  fuel: { start(sim) { const g = sim.power.gen; g.fuel = Math.min(g.fuel, sim.T.movie.lowFuel); }, done: (sim) => sim.power.gen.running && sim.power.gen.fuel > sim.T.movie.lowFuel, at: (sim) => sim.power.gen },
  pizza: {
    start(sim, j) { if (!pizzaState(sim)) sim.oven.t = sim.T.oven.bake; j.burnt = sim.oven.burnt; j.served = sim.movie.served; },
    done(sim, j) { return sim.movie.served > j.served || sim.oven.burnt > j.burnt || (!pizzaState(sim) && !pizzaAbout(sim)); },
    at: (sim) => (pizzaState(sim) ? sim.oven : sim.bigBench),
  },
  breaker: { start(sim) { trip(sim, sim.strings.get('l11.trip')); }, done: (sim) => !sim.power.tripped, at: (sim) => sim.power.breaker },
  cable: { start(sim) { sim.power.runs['l11-cable'].fray = 1; sim.events.emit('chitter', {}); }, done: (sim) => sim.power.runs['l11-cable'].fray < sim.T.power.frayAt && !sim.power.tripped, at: (sim) => (sim.power.runs['l11-cable'].fray < sim.T.power.frayAt ? sim.power.breaker : sim.power.runs['l11-cable']) },
  raccoon: {
    start(sim, j) { j.eating = 0; },
    done(sim, j, dt) {
      const c = thief(sim);
      if (!c) return true;
      if (c.fsm.state === 'flee' || c.fsm.state === 'thwacked') return true; // shooed
      if (c.gnawing) j.eating += dt;
      if (j.eating < sim.T.movie.eatTime) return false;
      sim.movie.patience -= sim.T.movie.stolen; c.fsm.go('flee'); sim.say(sim.player, sim.strings.get('l11.stolen')); sim.events.emit('pizzaStolen', {});
      return true;
    },
    at(sim) { const c = thief(sim); return c ? { x: c.body.x + c.body.w / 2, y: c.body.y + c.body.h } : null; },
  },
};

/** The raccoon that `arrives` with the movie. */
function thief(sim) { for (const id of sim.world.query('raccoon')) { const c = sim.world.get(id, 'raccoon'); if (c.def.arrives === 'movie') return c; } return null; }
/** Is there a pizza in his hands or lying about? */
function pizzaAbout(sim) { return sim.player.carry?.kind === 'pizza' || [...sim.world.query('item')].some((id) => sim.world.get(id, 'item').kind === 'pizza'); }

/** Is a problem of this kind on now? (entities/raccoon.js asks for its own.) */
export const troubleNow = (sim, kind) => !!sim.movie?.jobs.some((j) => j.kind === kind);
/** Where each open problem is: [{kind, x, y}] (HUD arrows, the demo). */
export const troubles = (sim) => (sim.movie?.jobs ?? []).map((j) => ({ kind: j.kind, ...JOBS[j.kind].at(sim, j) })).filter((q) => q.x != null).map(({ kind, x, y }) => ({ kind, x, y }));

/** Is Luke's daughter on the bench? From movie.seatedAt h on, when all is built, until the end or until she has had enough. */
export function audienceHere(sim) { const M = sim.movie; return !!M && M.phase !== 'lost' && (M.phase !== 'day' || (hour(sim) >= sim.T.movie.seatedAt && ready(sim))); }

/** Is everything it needs in place? */
function ready(sim) { return socketsOf(sim).every((s) => s.play || !s.required || s.filled); }

function begin(sim) {
  const M = sim.movie, can = M.def.can;
  Object.assign(M, { phase: 'on', t: 0, patience: 1, dark: 0, jobs: [], next: 0, nights: M.nights + 1 });
  sim.telly.hung.on = true;
  if (sim.player.carry?.kind !== 'gascan' && ![...sim.world.query('item')].some((id) => sim.world.get(id, 'item').kind === 'gascan')) spawnItem(sim.world, 'gascan', can[0], can[1]);
  sim.say(sim.player, sim.strings.get('l11.starts')); sim.events.emit('movieStart', { night: M.nights });
}

function end(sim, phase) {
  const M = sim.movie;
  M.phase = phase; M.jobs = []; M.picture = false;
  if (sim.telly.hung) sim.telly.hung.on = false;
  if (phase === 'lost') { sim.say(sim.player, sim.strings.get('l11.lost')); sim.events.emit('movieLost', {}); return; }
  const s = showSocket(sim), p = sim.player;
  s.have = s.need; s.filled = true;
  sim.applyAddition(s.addition, 1);
  sim.events.emit('socketFilled', { socket: s, x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h });
}

function startJobs(sim) {
  const M = sim.movie, list = M.def.problems;
  while (M.next < list.length && M.t >= list[M.next].at) {
    const k = list[M.next++].kind, kind = Array.isArray(k) ? k[Math.floor(sim.rng.next() * k.length)] : k;
    if (troubleNow(sim, kind)) continue;
    const j = { kind, t: 0 };
    M.jobs.push(j); JOBS[kind].start(sim, j);
    sim.say(sim.player, sim.strings.get(`l11.trouble.${kind}`)); sim.events.emit('trouble', { kind });
  }
}

/** Nothing left to do before the movie: the clock may hurry. */
const idle = (sim) => socketsOf(sim).every((s) => s.play || s.filled) && !sim.player.carry;

/** L at the bench with a pizza in his hands while the movie runs (systems/carrying.js). @returns {boolean} handled */
export function serveInteract(sim, head, fx, fy, grounded) {
  const M = sim.movie, B = sim.bigBench, p = sim.player;
  if (M?.phase !== 'on' || !B || p.carry?.kind !== 'pizza' || !grounded || Math.abs(fx - B.x) > sim.T.movie.serveReach || Math.abs(fy - B.y) > 6) return false;
  sim.prompts.show('L', 'Hand out pizza', head);
  if (sim.input.pressed('interact')) { p.carry = null; M.served++; M.patience = 1; sim.prompts.used('Hand out pizza'); sim.events.emit('pizzaServed', { x: B.x, y: B.y }); }
  return true;
}

export const movieSystem = {
  name: 'movie',
  update(sim, dt) {
    updateAntenna(sim, dt);
    const M = sim.movie, K = sim.T.movie;
    if (!M || sim.complete) return;
    const h = hour(sim), burnt = sim.oven?.burnt ?? 0;
    M.hurry = M.phase === 'day' && h >= sim.T.workday.wakeHour && h < M.def.start && idle(sim);
    sim.clock.rate = M.rate * (M.hurry ? K.hurry : 1);
    if (M.phase === 'day' && h >= M.def.start && h < M.def.start + K.late && ready(sim)) begin(sim);
    if (M.phase === 'on') {
      M.t += dt;
      startJobs(sim);
      M.picture = !!(sim.power.live && sim.telly.hung && signal(sim));
      M.dark = M.picture ? 0 : M.dark + dt;
      if (burnt > (M.burnt ?? burnt)) M.patience -= K.burnt;
      M.jobs = M.jobs.filter((j) => { j.t += dt; if (!JOBS[j.kind].done(sim, j, dt)) return true; sim.events.emit('troubleOver', { kind: j.kind, t: j.t }); return false; });
      M.patience = Math.max(0, Math.min(1, M.patience + (M.picture ? K.recover : -1 / K.patience) * dt));
      if (!sim.telly.hung || M.patience <= 0) end(sim, 'lost');
      else if (h >= M.def.end) end(sim, 'done');
    }
    M.burnt = burnt;
  },
};

/** HUD line: when it starts, what is wrong now, or that it is running. */
export function movieLine(sim) {
  const M = sim.movie, S = (k, t) => sim.strings.get(k).replace('{t}', t ?? '');
  if (!M || M.phase === 'done') return null;
  if (M.phase === 'lost') return { text: S('l11.line.lost', clockLabel(M.def.start / 24)) };
  if (M.phase === 'on') return { text: S(!sim.power.live ? 'l11.line.power' : !signal(sim) ? 'l11.line.snow' : 'l11.line.on', clockLabel(M.def.end / 24)) };
  return { text: S(hour(sim) >= M.def.start + sim.T.movie.late ? 'l11.line.tomorrow' : 'l11.line.at', clockLabel(M.def.start / 24)) };
}

/** Debug view: the TV's knocks, the picture and how long it has been out, the next problem, the oven, the load. */
export function debugMovie(sim, overlay) {
  const M = sim.movie, V = sim.telly, o = sim.oven, A = sim.antenna;
  if (!M) return;
  overlay.section('MOVIE');
  overlay.value('TV', `${V.hung ? 'hung' : 'on its way'}, knocks ${V.knocks}/${sim.T.tv.cracksAt}, cracked ${V.cracked}`);
  overlay.value('movie', `${M.phase}${M.hurry ? ' (clock hurrying)' : ''}, night ${M.nights}, served ${M.served}`);
  overlay.meter('patience', M.patience, { color: M.patience < 0.4 ? '#ff5a4a' : '#8fe08a', note: M.phase === 'on' ? (M.picture ? 'picture' : `out ${M.dark.toFixed(1)}s`) : '' });
  const next = M.def.problems[M.next];
  overlay.value('next', M.phase === 'on' && next ? `${next.kind} in ${(next.at - M.t).toFixed(1)}s` : '-');
  overlay.value('now', M.jobs.map((j) => `${j.kind} ${j.t.toFixed(0)}s`).join(', ') || '-');
  if (o) overlay.value('oven', `${pizzaState(sim) ?? 'empty'}${o.t == null ? '' : ` ${o.t.toFixed(1)}s`}, sparks ${o.sparks.length}, stamped ${o.stamped}`);
  overlay.value('load', `${sim.power.load.toFixed(2)}/${breakerLimit(sim).toFixed(2)}`);
  for (const q of troubles(sim)) { overlay.box(q.x - 20, q.y - 60, 40, 60, '#ff5a4a'); overlay.label(q.x - 20, q.y - 70, q.kind); }
  if (o) { overlay.box(o.x - sim.T.oven.reach, o.y - 60, sim.T.oven.reach * 2, 60, '#fa0'); for (const s of o.sparks) overlay.box(s.x - sim.T.oven.stamp, o.y - 6, sim.T.oven.stamp * 2, 6, '#f55'); }
  if (A) overlay.box(A.x - sim.T.antenna.reach, A.y - 60, sim.T.antenna.reach * 2, 60, A.off ? '#f55' : '#9cf');
  if (sim.bigBench) overlay.box(sim.bigBench.x - sim.T.movie.serveReach, sim.bigBench.y - 30, sim.T.movie.serveReach * 2, 30, '#9f9');
}
