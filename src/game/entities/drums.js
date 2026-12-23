// The drum kit in the loft (Level 10, M19). Kick, toms and cymbals each go in at their own socket
// (addition spawn {type: 'drums', part, x, y, seat}); with all three, Luke sits at the stool (hold L) and
// plays. Playing is loud at any hour (systems/neighborAnger.js): quilts and a mattress on the walls (spawn
// {type: 'soundproof', kind}) take most of it. It scares off every pest in drums.range, as often as he
// likes, and shakes the decks within drums.shakeRange, which wears them unless a lag bolt holds them. The
// sound check (a socket with `play`) is one song, drums.song s without a break, with the power on; it
// starts over when he stops or the neighbor gets up. On the way there the cymbals crash whenever they land
// hard (a jump, a hop on the board, a drop, a stair at a run), and a dropped drum thumps. Feel values:
// tunables.drums. Debug: debugDrums. Milestone: M19.

import { pestsOf, spook } from '../systems/foes.js';
import { scareCoyote } from './coyote.js';

const PARTS = ['kick', 'toms', 'cymbals'];
const LOUD = { cymbals: 'crash', kick: 'thump', toms: 'thump' }; // what each does when it lands hard
const HIDING = new Set(['hidden', 'flee', 'thwacked', 'zapped']);

const kitOf = (sim) => (sim.drums ??= { x: 0, y: 0, seat: 0, parts: {}, proof: {}, playing: false, t: 0, song: 0, scareT: 0, best: 0, crashes: 0, scared: 0, shaken: [] });

/** Addition spawners: the parts of the kit and what hangs on the walls. */
export function drumSpawners(sim) {
  sim.events.on('neighbor:appear', () => { if (sim.drums?.song > 0) { sim.drums.song = 0; sim.say(sim.player, sim.strings.get('drums.heard')); } });
  return {
    drums: (sp) => { const d = kitOf(sim); d.x = sp.x; d.y = sp.y; d.seat = sp.seat; d.parts[sp.part] = true; },
    soundproof: (sp) => { kitOf(sim).proof[sp.kind] = true; },
  };
}

/** Is the whole kit set up? */
export const kitReady = (sim) => !!sim.drums && PARTS.every((k) => sim.drums.parts[k]);
/** Share of the drums' noise that gets out through the walls. */
export const muffle = (sim) => (sim.drums?.proof.quilts ? sim.T.drums.quilts : 1) * (sim.drums?.proof.mattress ? sim.T.drums.mattress : 1);

/** The open sound check socket, or null. */
function soundCheck(sim) {
  let out = null; const filled = new Set();
  for (const id of sim.world.query('socket')) { const s = sim.world.get(id, 'socket'); if (s.filled) filled.add(s.id); else if (s.play === true) out = s; }
  return out && out.requires.every((r) => filled.has(r)) ? out : null;
}

/** The stool's part of the interaction pass (systems/carrying.js). @returns {boolean} handled */
export function drumsInteract(sim, head, fx, fy, grounded, dt) {
  const d = sim.drums, p = sim.player, D = sim.T.drums;
  if (!d) return false;
  d.playing = false;
  if (!kitReady(sim) || p.carry || !grounded || Math.abs(fx - d.seat) > D.reach || Math.abs(fy - d.y) > 6) { d.song = 0; return false; }
  const check = soundCheck(sim), live = !!sim.power?.live;
  sim.prompts.show('L', check ? (live ? check.verb : 'Drum: no power for the check') : 'Drum (hold)', head);
  if (!sim.input.held('interact')) { d.song = 0; return true; }
  if (sim.input.pressed('interact')) { d.scareT = 0; p.body.x = d.seat - p.body.w / 2; }
  d.playing = true; d.t += dt;
  p.drumming = true; p.locked = true; p.facing = 1; p.body.vx = 0;
  sim.noise(D.noise * muffle(sim) * dt, { x: d.x, loud: true, what: 'drums' });
  if ((d.scareT -= dt) <= 0) { d.scareT = D.scareEvery; scarePests(sim, d); }
  if (!check || !live || sim.neighbor?.yard?.up) { d.song = 0; return true; }
  d.song += dt; d.best = Math.max(d.best, d.song);
  if (d.song < D.song) return true;
  check.have = check.need; check.filled = true; d.song = 0; // passed
  sim.prompts.used(check.verb);
  sim.applyAddition(check.addition, 1);
  sim.events.emit('socketFilled', { socket: check, x: fx, y: fy });
  return true;
}

/** Everything with ears in range bolts. */
function scarePests(sim, d) {
  const R = sim.T.drums.range;
  for (const { c, kind, state, x, y, top } of pestsOf(sim)) {
    if (Math.abs(x - d.x) > R || Math.abs(y - d.y) > R || HIDING.has(state) || state === 'shooed') continue;
    d.scared++;
    if (kind === 'coyote') scareCoyote(sim, c, 'drums');
    else if (c.fsm) { c.fsm.go('flee'); spook(sim, c, kind, { x, y: top }); }
    else if (state === 'perch') c.cool = Math.max(c.cool, sim.T[kind].sulk); // it stays up in its tree
    else { c.onShooed(c); c.state = 'shooed'; spook(sim, c, kind, c); }
  }
}

/** Luke was in the air (or the thing itself was) and came down at this speed. */
function bang(sim, kind, x, y) {
  const D = sim.T.drums, what = LOUD[kind];
  sim.noise(D[what], { x, loud: true, what });
  sim.drums ??= kitOf(sim); sim.drums.crashes++;
  sim.events.emit(what, { x, y });
  sim.events.emit('word', { word: what === 'crash' ? 'clonk' : 'wham', x, y: y - 20 });
}

export const drumsSystem = {
  name: 'drums',
  update(sim, dt) {
    const p = sim.player, D = sim.T.drums, d = sim.drums, held = LOUD[p.carry?.kind];
    // in his hands: a hard landing, or a stair at a run
    if (!p.onGround) p.fellAt = p.fsm.state === 'climb' || p.fsm.state === 'pole' ? 0 : p.body.vy;
    else { if (held && p.fellAt > D.crashSpeed) bang(sim, p.carry.kind, p.body.x + p.body.w / 2, p.body.y + p.body.h); p.fellAt = 0; }
    const stairs = p.ramp?.kind === 'stair' && !p.ramp.walkable ? p.runCarry > 1 : p.riding?.surface?.kind === 'stair' && !p.riding.surface.walkable;
    p.jangleT = held === 'crash' && stairs && Math.abs(p.body.vx) > 0 ? (p.jangleT ?? 0) + dt : 0;
    if (p.jangleT > D.jangleEvery) { p.jangleT = 0; bang(sim, p.carry.kind, p.body.x + p.body.w / 2, p.body.y + p.body.h); }
    // lying about: whatever was dropped or spilled
    for (const id of sim.world.query('item', 'body')) {
      const it = sim.world.get(id, 'item'), b = sim.world.get(id, 'body');
      if (!LOUD[it.kind]) continue;
      if (b.vy > 0) it.fell = b.vy;
      else { if (it.fell > D.crashSpeed) bang(sim, it.kind, b.x + b.w / 2, b.y + b.h); it.fell = 0; }
    }
    if (!d) return;
    if (!p.drumming) d.playing = false;
    for (const id of d.shaken) if (sim.wear[id]) sim.wear[id].drums = 0;
    d.shaken = [];
    if (!d.playing) return;
    for (const n of sim.structure.nodes()) { // the decks round the kit shake; a bolted one doesn't (bolts.js)
      const r = n.meta.rects.find((q) => !q.ramp && Math.abs(q.x + q.w / 2 - d.x) - q.w / 2 < D.shakeRange && Math.abs(q.y - d.y) < D.shakeRange);
      if (!r || n.fixed) continue;
      (sim.wear[n.id] ??= {}).drums = D.shakeWear; d.shaken.push(n.id);
    }
  },
};

/** Debug view: the song, what gets out, who it reaches, and the decks it shakes. */
export function debugDrums(sim, overlay) {
  const d = sim.drums, D = sim.T.drums;
  if (!d) return;
  overlay.section('DRUMS');
  overlay.value('kit', `${PARTS.filter((k) => d.parts[k]).join(' ') || 'none'}${kitReady(sim) ? ', ready' : ''}`);
  overlay.meter('song', d.song / D.song, { note: `${d.song.toFixed(1)}/${D.song}s, best ${d.best.toFixed(1)}` });
  overlay.value('gets out', `x${muffle(sim).toFixed(2)} (${Object.keys(d.proof).join(' ') || 'bare walls'})`);
  overlay.value('crashes', `${d.crashes}, pests scared ${d.scared}`);
  overlay.value('shaking', d.shaken.map((id) => `${id} +${D.shakeWear}/s`).join(' ') || 'nothing');
  if (!kitReady(sim)) return;
  overlay.box(d.seat - D.reach, d.y - 58, D.reach * 2, 58, '#f0f');
  if (d.playing) { overlay.box(d.x - D.range, d.y - D.range, D.range * 2, D.range * 2, '#fa0'); overlay.box(d.x - D.shakeRange, d.y - D.shakeRange, D.shakeRange * 2, D.shakeRange * 2, '#f55'); }
}
