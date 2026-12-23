// The county's final inspection (Level 12, M21). A level's `inspection` block: {at, leave: hours, notice: {x, y} the
// house door, stops: [{id, x, y, pieces, cables, job, power, tub, look, pulse}], route (entities/walker.js), problems:
// [{after: stop id, kind: 'cable' | 'boards' | 'breaker', run, piece}]}. At `at` the inspector sets out from the door
// and stops once for each stage of the build. A stop fails on anything that is true at that moment: its job from the
// notice undone, a weak piece, a frayed cable, no power, a tub that is empty or too heavy: a red tag. While they
// walk to the next one the problems come (a piece with a lag bolt can't come loose). From the crow's nest they look
// again, through the telescope, at every tag until all are fixed; then the hot tub, the last stop; then they get in,
// eat, and sign. At `leave` they go home and are back the next day: what passed stays passed. Nothing here ends the
// game. Signing clears "inspection:signed" from the sockets that wait for it and leaves the permit by the tub.
// Feel values: tunables.inspector. HUD: inspectionLine and ui/hud-inspection.js. Debug: debugInspection. Milestone: M21.

import { trip, fraySpots } from './power.js';
import { clockLabel } from './clock.js';
import { weakSpots } from './structure.js';
import { spawnItem } from '../entities/material.js';
import { tubFull, overloaded } from '../entities/hottub.js';
import { isGuest } from '../entities/neighbor-yard.js';
import { createInspector, walkInspector, tickInspector, pose, speak } from '../entities/inspector.js';

const hour = (sim) => sim.clock.t * 24;
const socketsOf = (sim) => [...sim.world.query('socket')].map((id) => sim.world.get(id, 'socket'));
const waits = (s) => s.requires.some((r) => r.startsWith('inspection:'));
const SIGNING = ['soak', 'eat', 'sign']; // in the tub, in this order

/** Inspection state on the sim (null in a level without an `inspection` block). */
export function createInspection(sim) {
  const def = sim.level.def.inspection;
  sim.inspection = null;
  if (!def) return;
  const V = sim.inspection = { def, phase: 'before', who: null, stop: null, t: 0, tags: new Set(), passed: new Set(), sprung: new Set(), pulses: [], slips: 0, visits: 0, hurry: false, rate: sim.clock.rate };
  sim.events.on('dayStart', () => { if (V.phase === 'gone') V.phase = 'before'; });
  sim.events.on('inspectorSlip', () => V.slips++);
}

/** Are they waiting for an elevator that has no power? */
const liftOut = (sim) => !!sim.inspection.who?.waiting && !sim.power?.live;
/** Where the power has to be put back: the generator, or the breaker. */
function powerFault(sim, at) { const P = sim.power, run = P?.gen?.running, q = (run ? P.breaker ?? P.gen : P?.gen) ?? at; return { kind: 'power', id: run ? 'breaker' : 'generator', x: q.x, y: q.y }; }

/** Everything a stop would fail on now: [{kind: 'job' | 'weak' | 'cable' | 'power' | 'tub' | 'load', id, x, y}]. */
export function faults(sim, stop) {
  const out = [];
  const job = stop.job && socketsOf(sim).find((s) => s.id === stop.job);
  if (job && !job.filled) out.push({ kind: 'job', id: job.id, x: job.x + job.w / 2, y: job.y });
  for (const w of weakSpots(sim)) if (stop.pieces.includes(w.id)) out.push({ kind: 'weak', id: w.id, x: w.x, y: w.y });
  for (const f of fraySpots(sim)) if (stop.cables.includes(f.id)) out.push({ kind: 'cable', id: f.id, x: f.x, y: f.y });
  if (stop.power && !sim.power?.live) out.push(powerFault(sim, stop));
  if (stop.tub) {
    if (!tubFull(sim)) out.push({ kind: 'tub', id: 'hot tub', x: stop.x, y: stop.y });
    else for (const n of overloaded(sim)) out.push({ kind: 'load', id: n.id, x: n.meta.rects[0].x + n.meta.rects[0].w / 2, y: n.meta.rects[0].y });
  }
  return out;
}

/** What still has to be put right for the stops that haven't passed, each thing once. */
export function openFaults(sim) {
  const V = sim.inspection, seen = new Map();
  if (!V || ['signed', ...SIGNING].includes(V.phase)) return [];
  for (const s of V.def.stops) if (!V.passed.has(s.id)) for (const f of faults(sim, s)) if (!seen.has(`${f.kind}:${f.id}`)) seen.set(`${f.kind}:${f.id}`, { ...f, stop: s.id });
  if (liftOut(sim)) seen.set('power:lift', { ...powerFault(sim, V.who), stop: 'lift' });
  return [...seen.values()];
}

/** Is the inspector on the property? */
export const inspectorHere = (sim) => !!sim.inspection?.who;

/** Everything but the permit is built and nothing is wrong: the clock may hurry to 1 PM. */
const idle = (sim) => !sim.player.carry && socketsOf(sim).every((s) => s.filled || waits(s)) && !openFaults(sim).length;

function arrive(sim) {
  const V = sim.inspection;
  V.who = createInspector(sim, V.def.route); V.phase = 'round'; V.stop = null; V.visits++;
  speak(sim, V.who, sim.strings.get(V.visits > 1 ? 'l12.back' : 'l12.arrives'));
  sim.events.emit('inspectorArrives', { visit: V.visits });
}

/** Start looking at a stop: a pulse runs from its deck down to the ground. */
function lookAt(sim, stop) {
  const V = sim.inspection;
  V.stop = stop; V.t = 0;
  V.pulses = [{ points: stop.pulse, t: 0, stop }];
  pose(V.who, stop.look ? 'lookup' : 'knock', sim.T.inspector.look);
  sim.events.emit('pulse', { x: stop.x, y: stop.y });
}

/** The verdict. @returns {boolean} passed */
function judge(sim, stop) {
  const V = sim.inspection, bad = faults(sim, stop), S = (k) => sim.strings.get(k);
  if (bad.length) {
    if (!V.tags.has(stop.id)) { V.tags.add(stop.id); pose(V.who, 'tag', sim.T.inspector.verdict); speak(sim, V.who, S(`l12.fault.${bad[0].kind}`)); sim.events.emit('redTag', { stop: stop.id, x: stop.x, y: stop.y }); }
    return false;
  }
  V.tags.delete(stop.id); V.passed.add(stop.id);
  const bolted = stop.pieces.some((id) => sim.structure.get(id)?.fixed);
  pose(V.who, bolted ? 'thumbsup' : 'write', sim.T.inspector.verdict); speak(sim, V.who, S(bolted ? 'l12.nod' : 'l12.pass'));
  sim.events.emit('stopPassed', { stop: stop.id, x: stop.x, y: stop.y });
  return true;
}

/** What comes loose behind them once they have left a stop. */
function spring(sim, stop) {
  const V = sim.inspection, I = sim.T.inspector;
  V.def.problems.forEach((q, i) => {
    if (q.after !== stop.id || V.sprung.has(i)) return;
    V.sprung.add(i);
    if (q.kind === 'cable') { const r = sim.power.runs[q.run]; if (!r) return; r.fray = Math.max(r.fray, I.fray); sim.events.emit('chitter', {}); }
    if (q.kind === 'boards') { const n = sim.structure.get(q.piece); if (!n || n.fixed) return; n.integrity = Math.min(n.integrity, I.loose); n.weak = true; }
    if (q.kind === 'breaker') trip(sim, sim.strings.get('l12.trip')); else sim.say(sim.player, sim.strings.get(`l12.trouble.${q.kind}`));
    sim.events.emit('trouble', { kind: q.kind });
  });
}

/** From the crow's nest: a tag comes off as soon as what it was for is put right. @returns {boolean} none left */
function lookAgain(sim, dt) {
  const V = sim.inspection, next = V.def.stops.find((s) => V.tags.has(s.id) && !faults(sim, s).length);
  if (!V.tags.size) return true;
  if (V.who.clipT <= 0) V.who.clip = 'lookup';
  V.t = next ? V.t + dt : 0;
  if (next && V.t >= sim.T.inspector.again) { V.t = 0; judge(sim, next); }
  return false;
}

function sign(sim, dt) {
  const V = sim.inspection, w = V.who, t = sim.tub, I = sim.T.inspector;
  V.t += dt;
  if (V.t < I[V.phase]) return;
  V.t = 0;
  V.phase = SIGNING[SIGNING.indexOf(V.phase) + 1] ?? 'signed';
  w.clip = { eat: 'tub_eat', sign: 'tub_sign', signed: 'tub_eat' }[V.phase];
  if (V.phase !== 'signed') { speak(sim, w, sim.strings.get(`l12.${V.phase}`)); return; }
  for (const s of socketsOf(sim)) s.requires = s.requires.filter((r) => r !== 'inspection:signed');
  spawnItem(sim.world, 'permit', (t?.x ?? w.x) - I.permitOut, w.y);
  speak(sim, w, sim.strings.get('l12.signed')); sim.events.emit('signed', { x: w.x, y: w.y });
}

/** The last stop held: into the tub, while the whole treehouse shows what it stands on. */
function getIn(sim) {
  const V = sim.inspection, n = sim.neighbor?.yard;
  V.phase = 'soak'; V.t = 0; V.who.clip = 'tub'; if (sim.tub) V.who.x = sim.tub.x;
  V.pulses = [...V.def.stops].reverse().map((s, i) => ({ points: s.pulse, t: -i * sim.T.inspector.pulseGap, stop: s }));
  speak(sim, V.who, sim.strings.get('l12.soak')); sim.events.emit('allPassed', {});
  if (isGuest(n)) sim.events.emit('neighbor:say', { line: sim.strings.get(n.trips || sim.workdayLog.complaints ? 'l12.neighbor.loud' : 'l12.neighbor.quiet') });
}

function leave(sim) {
  const V = sim.inspection;
  sim.say(sim.player, sim.strings.get('l12.leaves')); sim.events.emit('inspectorLeaves', { tags: V.tags.size });
  Object.assign(V, { phase: 'gone', who: null, stop: null, pulses: [] });
}

/** Walk, look, judge, walk on. */
function round(sim, dt) {
  const V = sim.inspection, w = V.who, I = sim.T.inspector;
  if (V.phase === 'look') { if (!lookAgain(sim, dt) || w.clipT > 0) return; V.phase = 'round'; V.stop = null; }
  if (V.stop) {
    V.t += dt;
    if (V.t < I.look) return;
    const s = V.stop, ok = V.passed.has(s.id) || judge(sim, s);
    if (s.tub) { if (ok && V.t >= I.look + I.verdict) getIn(sim); else if (!ok && w.clipT <= 0) w.clip = 'stand'; return; } // they wait up here for it
    if (w.clipT > 0) return;
    spring(sim, s);
    V.t = 0;
    if (s.look && V.tags.size) { V.phase = 'look'; return; }
    V.stop = null;
  }
  const at = walkInspector(sim, w, dt), stop = at?.stop && V.def.stops.find((s) => s.id === at.stop);
  if (stop && (!V.passed.has(stop.id) || stop.look)) lookAt(sim, stop);
}

export const inspectionSystem = {
  name: 'inspection',
  update(sim, dt) {
    const V = sim.inspection, I = sim.T.inspector;
    if (!V || sim.complete) return;
    const h = hour(sim), W = sim.T.workday;
    V.hurry = (V.phase === 'before' ? h < V.def.at : V.phase === 'gone' && h < W.bedHour) && h >= W.wakeHour && idle(sim);
    sim.clock.rate = V.rate * (V.hurry ? I.hurry : 1);
    for (const q of V.pulses) q.t += dt;
    if (V.phase === 'before' && h >= V.def.at && h < V.def.leave) arrive(sim);
    if (!V.who) return;
    tickInspector(V.who, dt);
    if (SIGNING.includes(V.phase)) sign(sim, dt);
    else if (V.phase !== 'signed') { if (h >= V.def.leave) leave(sim); else round(sim, dt); }
  },
};

/** HUD line: when they are due, where they are going, what they are waiting for. */
export function inspectionLine(sim) {
  const V = sim.inspection, S = (k, o = {}) => Object.entries(o).reduce((s, [a, b]) => s.replace(`{${a}}`, b), sim.strings.get(k));
  if (!V || sim.complete) return null;
  const at = clockLabel(V.def.at / 24), n = V.tags.size, open = openFaults(sim).length;
  if (V.phase === 'before') return { text: S(hour(sim) >= V.def.leave ? 'l12.line.tomorrow' : open ? 'l12.line.due' : 'l12.line.ready', { t: at, n: open }) };
  if (V.phase === 'gone') return { text: S('l12.line.tomorrow', { t: at }) };
  if (V.phase === 'signed') return { text: S('l12.line.signed') };
  if (SIGNING.includes(V.phase)) return { text: S('l12.line.tub') };
  if (liftOut(sim)) return { text: S('l12.line.lift') };
  if (V.phase === 'look') return { text: S('l12.line.look', { n }) };
  const next = V.stop ?? V.def.stops.find((s) => s.id === V.who.route.slice(V.who.i + 1).find((q) => q.stop && !V.passed.has(q.stop))?.stop);
  return { text: S(next?.tub && V.stop && n ? 'l12.line.wait' : n ? 'l12.line.nextTags' : 'l12.line.next', { s: sim.strings.get(`l12.stop.${next?.id ?? 'tub'}`), n }) };
}

/** Debug view: the route, the stops (green passed, red tagged), what would fail and why, the pulse paths. */
export function debugInspection(sim, overlay) {
  const V = sim.inspection;
  if (!V) return;
  overlay.section('INSPECTION');
  overlay.value('phase', `${V.phase}${V.hurry ? ' (clock hurrying)' : ''}, visit ${V.visits}, slips ${V.slips}`);
  const w = V.who, next = w && w.route.slice(w.i + 1).find((q) => q.stop);
  if (w) { overlay.value('inspector', `${w.mode}${w.waiting ? ' (waiting)' : ''} ${w.clip}, next ${next?.stop ?? '-'}`); overlay.box(w.x - 12, w.y - 60, 24, 60, '#ffe08a'); }
  overlay.value('passed', `${V.passed.size}/${V.def.stops.length}, tags ${[...V.tags].join(' ') || '-'}`);
  for (const f of openFaults(sim).slice(0, 6)) { overlay.value(f.stop, `${f.kind} ${f.id}`); overlay.box(f.x - 14, f.y - 34, 28, 34, '#ff5a4a'); overlay.label(f.x - 14, f.y - 44, f.kind); }
  for (const q of V.def.route) overlay.box(q.x - 2, q.y - 4, 4, 4, '#ffe08a');
  for (const s of V.def.stops) {
    const c = V.passed.has(s.id) ? '#8fe08a' : V.tags.has(s.id) ? '#ff5a4a' : '#ffe08a';
    overlay.box(s.x - 16, s.y - 50, 32, 50, c); overlay.label(s.x - 16, s.y - 60, s.id);
    for (const [x, y] of s.pulse) overlay.box(x - 3, y - 3, 6, 6, c);
  }
}
