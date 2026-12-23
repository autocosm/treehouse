// What every pest shares when Luke swings: is it a hit or only a scare, the pause and shake of a hit,
// the spooked state the art flashes, and the comic word that pops up (events `word`, drawn by
// art/word-fx.js, instead of a speech bubble). Raccoon, squirrel, coyote, crow and hawk call these from
// their own FSMs. The words go round in order, not at random, so play stays deterministic.
// Feel values: tunables.foes. Debug view: debugFoes. Mike's ask, 2026-12-23.

const WORDS = { board: ['wham', 'pow'], plank: ['thwack', 'wham', 'pow'], hammer: ['bonk', 'pow'], shoo: ['shoo', 'scram', 'git'] };

/** Pop a comic word at (x, y). */
function shout(sim, list, x, y) {
  const n = (sim.wordCount ??= {});
  n[list] = (n[list] ?? -1) + 1;
  sim.events.emit('word', { word: WORDS[list][n[list] % WORDS[list].length], x, y });
}

/**
 * How a swing lands on something dx px away: 'plank', 'hammer' (the shovel counts), or null when it only scares.
 * @param {object} sim @param {{plank?: boolean}} s the swing event @param {number} dx
 */
export function blowOf(sim, s, dx) {
  return s.plank ? 'plank' : Math.abs(dx) <= sim.T.foes.hitReach ? 'hammer' : null;
}

/** A blow landed: word, camera shake, events for sound and sparks. @param {{x: number, y: number}} at */
export function struck(sim, c, who, how, at) {
  c.hitAt = sim.t; c.scared = false;
  shout(sim, how, at.x, at.y);
  sim.camera?.shake(sim.T.foes.shake * (how === 'hammer' ? 0.6 : 1));
  sim.events.emit('thwack', { x: at.x, y: at.y, who, how });
}

/** Do two bodies touch? */
export const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/**
 * The one-wheel at speed bowls over a pest on the ground in front of it, at a cost in speed and balance (Mike, 2026-12-23).
 * @returns {boolean} it was hit (c.knock and c.blow are set)
 */
export function runOver(sim, c, who) {
  const p = sim.player, F = sim.T.foes, dir = Math.sign(p.body.vx), dx = c.body.x + c.body.w / 2 - p.body.x - p.body.w / 2;
  if (!p.riding || Math.abs(p.body.vx) < F.boardHit || dx * dir < -8 || !overlaps({ ...p.body, x: p.body.x - 6, w: p.body.w + 12 }, c.body)) return false;
  c.knock = dir; c.blow = 'board';
  p.body.vx *= F.boardSlow; p.riding.balance -= F.boardBalance;
  struck(sim, c, who, 'board', { x: c.body.x + c.body.w / 2, y: c.body.y });
  return true;
}

/** It has had a fright and is running: the art flashes it and gives it its scared face until calm(). */
export function spook(sim, c, who, at) {
  c.scared = true; c.spookAt = sim.t;
  sim.events.emit('spooked', { x: at.x, y: at.y, who });
}

/** SHOO!, SCRAM! or GIT! over a pest that was scared off without being hit. */
export const shoo = (sim, at) => shout(sim, 'shoo', at.x, at.y);

/** Hidden or home again. */
export function calm(c) { c.scared = false; c.spookAt = null; c.hitAt = null; }

/** The beat a hit pest hangs still before it flies. @param {number} t s since the hit */
export function held(c, t) {
  if (t >= c.sim.T.foes.hitPause) return false;
  c.tv = 0; c.body.vx = 0; c.body.vy = 0;
  return true;
}

const PESTS = ['raccoon', 'squirrel', 'coyote', 'crow', 'hawk'];
/** Every pest in the level that is out: {c, kind, state, x, y (feet), top}. */
export function pestsOf(sim) {
  const out = [];
  for (const kind of PESTS) for (const id of sim.world.query(kind)) {
    const c = sim.world.get(id, kind), state = c.fsm?.state ?? c.state;
    if (state === 'hidden' || state === 'den') continue;
    out.push(c.body ? { c, kind, state, x: c.body.x + c.body.w / 2, y: c.body.y + c.body.h, top: c.body.y } : { c, kind, state, x: c.x, y: c.y + 8, top: c.y - 8 });
  }
  return out;
}

/** Is it coming for Luke right now (not wandering, chewing or running away)? */
export function threatens({ c, kind, state, x }) {
  if (c.scared) return false;
  if (kind === 'raccoon') return state === 'crouch' || state === 'leap' || state === 'cling' || (state === 'approach' && Math.sign(c.tv ?? 0) === Math.sign(c.sim.player.body.x + c.sim.player.body.w / 2 - x));
  if (kind === 'squirrel') return state === 'aim';
  if (kind === 'coyote') return state === 'stalk' || state === 'crouch' || state === 'lunge' || state === 'snap';
  return state === 'swoop' || state === 'stage' || state === 'hover' || state === 'dive';
}

/** Debug: a red box on a threat, yellow on a spooked pest, white while a hit holds it. */
export function debugFoes(sim, overlay) {
  const list = pestsOf(sim);
  if (!list.length) return;
  overlay.section('FOES');
  for (const f of list) {
    const mood = f.state === 'thwacked' || f.c.tumble > 0 ? `hit (${f.c.blow ?? 'swing'})` : f.c.scared ? 'spooked' : threatens(f) ? 'THREAT' : 'calm';
    overlay.value(f.kind, `${mood} ${f.state}`);
    if (mood !== 'calm') overlay.box(f.x - 18, f.top - 6, 36, f.y - f.top + 8, mood === 'THREAT' ? '#f33' : mood === 'spooked' ? '#fd4' : '#fff');
  }
}
