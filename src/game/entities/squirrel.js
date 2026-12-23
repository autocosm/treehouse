// Squirrel (Level 4), the second pest. It lives on a deck in a tree: patrols it, chews the cable
// runs laid across its patrol (fray; a live run frayed through is a dead short, which trips the
// breaker and zaps the squirrel), and drops acorns on Luke when he walks below (the hard hat blocks
// them). A swing in reach shoos it up the trunk; a swung plank thwacks it off the deck. It hides
// in the canopy for a while, then comes back down. M17: one with a `nest` lives in the cabin's walls while it
// storms, and chews the wiring from inside. Feel values: tunables.squirrel. Milestone: Level 4.

import { createBody, integrate, moveAndCollide, approach, createFSM, FLAG } from '../engine.js';
import { hurt } from '../systems/damage.js';
import { chewRun } from '../systems/power.js';
import { blowOf, struck, spook, shoo, calm, held } from '../systems/foes.js';

/** @param {object} sim @param {{x: number, y: number, patrol?: number[], home?: number}} def */
export function spawnSquirrel(sim, def) {
  const Q = sim.T.squirrel;
  const c = { kind: 'squirrel', body: createBody(def.x - Q.w / 2, def.y - Q.h, Q.w, Q.h), face: -1, home: { x: def.home ?? def.x, y: def.y },
    patrol: def.patrol ?? [def.x - 120, def.x + 120], chewCool: 2, acornCool: 2, target: null, sim, tv: 0, hideMult: 1 };
  c.nest = def.nest ?? null; // M17: moves in once this addition stands and the rain drives it inside
  c.fsm = createFSM(STATES, c.nest ? 'hidden' : 'patrol', c);
  sim.world.spawn({ squirrel: c }, ['squirrel']);
  sim.acorns ??= [];
  sim.events.on('swing', (s) => {
    const st = c.fsm.state;
    if (st === 'hidden' || st === 'flee' || st === 'thwacked') return;
    const dx = c.body.x + Q.w / 2 - s.x;
    if (Math.sign(dx) !== s.facing || Math.abs(dx) > s.reach || Math.abs(c.body.y + Q.h - s.y) >= 40) return;
    const how = blowOf(sim, s, dx), at = { x: cx(c), y: c.body.y };
    if (how) { c.knock = s.facing; c.blow = how; c.fsm.go('thwacked'); struck(sim, c, 'squirrel', how, at); return; }
    c.fsm.go('flee'); spook(sim, c, 'squirrel', at); shoo(sim, at);
  });
  return c;
}

const cx = (c) => c.body.x + c.body.w / 2;
/** A laid cable run inside the patrol that still has wire left to chew. */
function chewTarget(c) {
  const runs = c.sim.power?.runs ?? {};
  let best = null;
  for (const r of Object.values(runs)) {
    if (r.x == null || r.fray >= 1 || r.x < c.patrol[0] || r.x > c.patrol[1] || Math.abs(r.y - c.home.y) > 8) continue;
    if (!best || Math.abs(r.x - cx(c)) < Math.abs(best.x - cx(c))) best = r;
  }
  return best;
}
/** Luke walking below, in acorn range. */
function lukeBelow(c) {
  const p = c.sim.player, dx = p.body.x + p.body.w / 2 - cx(c);
  return p.onGround && p.body.y + p.body.h > c.body.y + c.body.h + 64 && Math.abs(dx) < c.sim.T.squirrel.acornRange;
}

const STATES = {
  patrol: {
    update(c) {
      const Q = c.sim.T.squirrel, x = cx(c);
      if (x <= c.patrol[0]) c.face = 1; else if (x >= c.patrol[1]) c.face = -1;
      c.tv = c.face * Q.speed * 0.4;
      if (lukeBelow(c) && c.acornCool <= 0) return 'drop';
      if (c.chewCool <= 0 && (c.target = chewTarget(c))) return 'chew';
    },
  },
  chew: {
    update(c, dt) {
      const Q = c.sim.T.squirrel, r = c.target;
      if (!r || r.fray >= 1) { c.chewCool = Q.chewCooldown; return 'patrol'; }
      if (lukeBelow(c) && c.acornCool <= 0) return 'drop';
      const dx = r.x - cx(c);
      c.face = Math.sign(dx) || c.face;
      c.tv = Math.abs(dx) > 4 ? c.face * Q.speed * 0.7 : 0;
      c.chewing = Math.abs(dx) <= 4;
      if (c.chewing && chewRun(c.sim, r.id, Q.chewRate * dt)) return 'zapped';
    },
  },
  drop: {
    update(c, dt, f) {
      const Q = c.sim.T.squirrel;
      c.tv = 0;
      if (f.time < Q.dropTime) return;
      c.sim.acorns.push({ x: cx(c), y: c.body.y + c.body.h + 10, vy: 0 });
      c.acornCool = Q.acornEvery * (0.7 + 0.6 * c.sim.rng.next());
      return 'patrol';
    },
  },
  zapped: { // frazzled by a live wire: stands there smoking, then bolts
    enter(c) { c.tv = 0; c.body.vy = -160; c.sim.events.emit('word', { word: 'zap', x: cx(c), y: c.body.y }); c.sim.say(c.sim.player, 'Oof. Poor guy.'); },
    update(c, dt, f) { c.tv = 0; if (f.time > c.sim.T.squirrel.zapTime) { c.hideMult = 2; spook(c.sim, c, 'squirrel', { x: cx(c), y: c.body.y }); return 'flee'; } },
  },
  thwacked: {
    enter(c) { c.face = c.knock; c.launched = false; if (c.blow !== 'hammer') c.hideMult = c.sim.T.raccoon.thwackHide; },
    update(c, dt, f) {
      if (held(c, f.time)) return;
      const R = c.sim.T.raccoon, F = c.sim.T.foes, k = c.blow === 'hammer' ? F.hammerKnock : 1, t = f.time - F.hitPause;
      if (!c.launched) { c.launched = true; c.body.vx = c.knock * R.thwackKnock * k; c.body.vy = -R.thwackLift * k; }
      c.tv = c.knock * R.thwackKnock * k * Math.max(0, 1 - t / (R.thwackDaze * 0.6));
      if (t > R.thwackDaze) return 'hidden';
    },
  },
  flee: { // up the trunk
    update(c, dt, f) {
      const Q = c.sim.T.squirrel, dx = c.home.x - cx(c);
      c.face = Math.sign(dx) || c.face;
      c.tv = c.face * Q.fleeSpeed;
      if (Math.abs(dx) < 8 || f.time > 2) return 'hidden';
    },
  },
  hidden: {
    enter(c) { calm(c); c.body.x = c.home.x - c.body.w / 2; c.body.y = c.home.y - c.body.h; c.body.vx = c.body.vy = 0; c.chewing = false; },
    update(c, dt, f) { c.tv = 0; if (c.nest && !(c.sim.weather?.phase === 'storm' && c.sim.applied.includes(c.nest))) return; if (f.time > c.sim.T.squirrel.hideTime * c.hideMult) { c.hideMult = 1; c.chewCool = c.sim.T.squirrel.chewCooldown; return 'patrol'; } },
  },
};

export const squirrelSystem = {
  name: 'squirrels',
  update(sim, dt) {
    const T = sim.T, Q = T.squirrel;
    for (const id of sim.world.query('squirrel')) {
      const c = sim.world.get(id, 'squirrel');
      c.chewCool = Math.max(0, c.chewCool - dt); c.acornCool = Math.max(0, c.acornCool - dt);
      c.chewing = false;
      c.fsm.update(dt);
      if (c.fsm.state === 'hidden') continue;
      const b = c.body;
      b.vx = approach(b.vx, c.tv ?? 0, 1600 * dt);
      integrate(b, { gravity: T.gravity, maxFall: T.maxFallSpeed, maxStep: T.maxStep }, dt);
      const hit = moveAndCollide(b, sim.level.map, dt);
      if (hit.hitWall) c.face = -c.face;
      if (b.y > sim.level.bounds.h || (c.fsm.state !== 'thwacked' && b.y + b.h > c.home.y + 40)) c.fsm.go('hidden'); // knocked off the deck: back up the tree
    }
    // acorns fall until they hit Luke or the ground
    const p = sim.player, map = sim.level.map, ts = map.tileSize;
    sim.acorns = (sim.acorns ?? []).filter((a) => {
      a.vy = Math.min(T.maxFallSpeed, a.vy + Q.acornGravity * dt); a.y += a.vy * dt;
      const b = p.body;
      if (a.x >= b.x - 3 && a.x <= b.x + b.w + 3 && a.y >= b.y && a.y <= b.y + 16) { hurt(sim, T.damage.acorn, 'acorn', a.x); sim.events.emit('acorn', { x: a.x, y: a.y }); return false; }
      return !(map.flagsAt(Math.floor(a.x / ts), Math.floor(a.y / ts)) & FLAG.SOLID) && a.y < sim.level.bounds.h;
    });
  },
};

/** Greybox: a rust box with a tall tail; acorns as dots. */
export function drawSquirrels(ctx, sim, view) {
  for (const id of sim.world.query('squirrel')) {
    const c = sim.world.get(id, 'squirrel');
    if (c.fsm.state === 'hidden') continue;
    const x = Math.round(c.body.x - view.x), y = Math.round(c.body.y - view.y);
    ctx.fillStyle = c.fsm.state === 'zapped' ? '#3a3030' : '#b0602a'; ctx.fillRect(x, y + 4, c.body.w, c.body.h - 4);
    ctx.fillStyle = '#d0803a'; ctx.fillRect(c.face > 0 ? x - 6 : x + c.body.w, y - 6, 6, 14);
  }
  drawAcorns(ctx, sim, view);
}

/** Falling acorns (shared by the art path). */
export function drawAcorns(ctx, sim, view) {
  for (const a of sim.acorns ?? []) {
    const x = Math.round(a.x - view.x), y = Math.round(a.y - view.y);
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 2, y - 3, 5, 2);
  }
}

/** Debug view: body box, state, chew target and acorn timers. */
export function debugSquirrels(sim, overlay) {
  for (const id of sim.world.query('squirrel')) {
    const c = sim.world.get(id, 'squirrel');
    overlay.box(c.body.x, c.body.y, c.body.w, c.body.h, '#f60');
    overlay.label(c.body.x, c.body.y - 10, `${c.fsm.state}${c.chewing ? ' chew' : ''} a${c.acornCool.toFixed(1)}`);
    if (c.fsm.state === 'chew' && c.target) overlay.box(c.target.x - 3, c.target.y - 6, 6, 6, '#f60');
  }
}
