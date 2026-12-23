// Raccoon: patrol -> approach -> crouch -> leap (raccoon-attacks.js) -> flee, hide for a while, then come
// back. Boldness (1 - light) decides: timid raccoons keep their distance between leaps and run off with
// nails or the load in his hands; bold ones cling to his back. A swing in reach scares them off.
// A raccoon with `gnaws` (an addition id) goes to that piece's ground stake and chews it (wear, faster
// when bold) until scared off. A swung plank thwacks it: knocked back, dazed, then it flees and hides
// longer. Feel values: tunables.raccoon. Milestone: M4, M5 (gnawing), Level 4 (thwack). M17: one spawned
// with `arrives: 'storm'` stays away until the rain, then paws at the cabin door (`gnaws`, `gnawAt`) to get in.
// M20: `arrives: 'movie'` comes for the pizza on the bench (systems/movie.js).

import { createBody, integrate, moveAndCollide, terrainUnder, rampHeightAt, approach, createFSM } from '../engine.js';
import { blowOf, struck, spook, shoo, calm, held, runOver } from '../systems/foes.js';
import { RACCOON_ATTACKS, hangOn } from './raccoon-attacks.js';
import { troubleNow } from '../systems/movie.js';

export function spawnRaccoon(sim, def) {
  const R = sim.T.raccoon;
  const c = { kind: 'raccoon', body: createBody(def.x - R.w / 2, def.y - R.h, R.w, R.h), face: -1, home: { x: def.x, y: def.y },
    patrol: def.patrol ?? [def.x - 150, def.x + 150], cool: 0.5, def, gnaws: def.gnaws ?? null, sim };
  c.fsm = createFSM(STATES, def.arrives ? 'hidden' : 'patrol', c); // M17: one that only comes in the rain
  sim.world.spawn({ raccoon: c }, ['raccoon']);
  sim.events.on('swing', (s) => {
    if (c.fsm.state === 'hidden' || (c.fsm.state === 'flee' && !c.loot)) return; // a thief can still be caught
    const dx = c.body.x + R.w / 2 - s.x;
    if (c.fsm.state === 'thwacked' || c.fsm.state === 'cling') return; // on his back it is shaken off instead
    if (Math.sign(dx) !== s.facing || Math.abs(dx) > s.reach || Math.abs(c.body.y + R.h - s.y) >= 40) return;
    const how = blowOf(sim, s, dx), at = { x: c.body.x + R.w / 2, y: c.body.y };
    if (how) { c.knock = s.facing; c.blow = how; c.fsm.go('thwacked'); struck(sim, c, 'raccoon', how, at); return; }
    c.fsm.go('flee'); spook(sim, c, 'raccoon', at); shoo(sim, at);
  });
  return c;
}

const playerDx = (c) => { const p = c.sim.player; return p.body.x + p.body.w / 2 - (c.body.x + c.body.w / 2); };
const sameLevel = (c) => { const p = c.sim.player; return Math.abs(p.body.y + p.body.h - (c.body.y + c.body.h)) < 40; };
const wants = (c) => { const { player: p, values: v, T } = c.sim; return p.carry || v.boldness >= T.raccoon.boldAt || p.inv.nails > 0; };

/** x of the stake to chew, or null when there is nothing to gnaw. */
function gnawTarget(c) {
  const { sim } = c;
  if (!c.gnaws || !sim.structure?.has(c.gnaws)) return null;
  return c.def.gnawAt ?? sim.bridgeAnchor?.stake?.x ?? null;
}

/** Out of its own hours: one that `arrives` with the storm when it isn't raining (M17), or with the movie before it smells pizza (M20)? */
const away = (c) => (c.def.arrives === 'storm' ? c.sim.weather?.phase !== 'storm' : c.def.arrives === 'movie' && !troubleNow(c.sim, 'raccoon'));

const STATES = {
  patrol: {
    update(c) {
      if (away(c)) return 'flee';
      const R = c.sim.T.raccoon, x = c.body.x + c.body.w / 2;
      if (x <= c.patrol[0]) c.face = 1; else if (x >= c.patrol[1]) c.face = -1;
      c.tv = c.face * R.speed * 0.5;
      if (sameLevel(c) && Math.abs(playerDx(c)) < R.aggroRange && wants(c) && c.cool <= 0) return 'approach';
      if (gnawTarget(c) != null && c.cool <= 0) return 'gnaw';
    },
  },
  gnaw: {
    update(c) {
      const R = c.sim.T.raccoon, x = c.body.x + c.body.w / 2, tx = gnawTarget(c);
      if (tx == null) return 'patrol';
      if (sameLevel(c) && Math.abs(playerDx(c)) < R.aggroRange * 0.5 && wants(c)) return 'approach';
      const dx = tx - x;
      c.face = Math.sign(dx) || c.face;
      c.tv = Math.abs(dx) > 6 ? c.face * R.speed * 0.6 : 0;
      c.gnawing = Math.abs(dx) <= 6;
    },
  },
  approach: {
    update(c) {
      const { T, player: p, values: v } = c.sim, R = T.raccoon;
      const dx = playerDx(c);
      c.face = Math.sign(dx) || c.face;
      if (!sameLevel(c) || Math.abs(dx) > R.aggroRange * 1.4) return 'patrol';
      const bold = v.boldness >= R.boldAt;
      if (!p.carry && !bold && Math.abs(dx) < R.leapReach - 8) { c.tv = -c.face * R.speed * 0.4; } // timid: keep a distance between leaps
      else c.tv = c.face * R.speed * (0.6 + 0.8 * v.boldness);
      if (Math.abs(dx) <= R.leapReach && c.cool <= 0 && c.grounded && p.iFrames <= 0 && p.koT <= 0 && !c.sim.sleep) return 'crouch';
    },
  },
  ...RACCOON_ATTACKS,
  retreat: { update(c, dt, f) { c.tv = -c.face * c.sim.T.raccoon.speed; if (f.time > 0.6) return 'approach'; } },
  thwacked: { // hit: held for a beat, knocked flying, dazed, then it runs; a plank hits harder than the hammer and it hides for longer
    enter(c) { c.face = c.knock; c.launched = false; if (c.blow !== 'hammer') c.hideMult = c.sim.T.raccoon.thwackHide; if (c.loot) { c.sim.player.inv.nails = Math.min(c.sim.T.supplies.nailsMax, c.sim.player.inv.nails + c.loot); c.sim.say(c.sim.player, 'Got my nails back.'); c.loot = 0; } },
    update(c, dt, f) {
      if (held(c, f.time)) return;
      const R = c.sim.T.raccoon, F = c.sim.T.foes, k = c.blow === 'hammer' ? F.hammerKnock : 1, daze = c.blow === 'hammer' ? F.hammerDaze : R.thwackDaze, t = f.time - F.hitPause;
      if (!c.launched) { c.launched = true; c.body.vx = c.knock * R.thwackKnock * k; c.body.vy = -R.thwackLift * k; }
      c.tv = c.knock * R.thwackKnock * k * Math.max(0, 1 - t / (daze * 0.6));
      if (t > daze) { spook(c.sim, c, 'raccoon', { x: c.body.x + c.body.w / 2, y: c.body.y }); return 'flee'; }
    },
  },
  flee: {
    enter(c) { c.face = -Math.sign(playerDx(c)) || 1; c.body.vy = -220; },
    update(c, dt, f) { c.tv = c.face * c.sim.T.raccoon.fleeSpeed; if (f.time > 2.5) return 'hidden'; },
  },
  hidden: {
    enter(c) { calm(c); c.loot = 0; c.body.x = c.home.x; c.body.y = c.home.y - c.body.h; c.body.vx = c.body.vy = 0; },
    update(c, dt, f) { c.tv = 0; if (away(c)) return; if (f.time > c.sim.T.raccoon.hideTime * (c.hideMult ?? 1)) { c.hideMult = 1; return 'patrol'; } },
  },
};

export const raccoonSystem = {
  name: 'raccoons',
  update(sim, dt) {
    const T = sim.T;
    for (const id of sim.world.query('raccoon')) {
      const c = sim.world.get(id, 'raccoon');
      c.cool = Math.max(0, c.cool - dt);
      c.gnawing = false;
      c.fsm.update(dt);
      if (c.gnaws) (sim.wear[c.gnaws] ??= {}).gnaw = c.gnawing ? T.raccoon.gnawRate * (0.3 + sim.values.boldness) : 0;
      if (c.fsm.state === 'hidden') continue;
      if (c.fsm.state === 'cling') { hangOn(c); continue; }
      if (c.fsm.state !== 'thwacked' && runOver(sim, c, 'raccoon')) c.fsm.go('thwacked');
      const b = c.body, prev = b.y + b.h;
      b.vx = approach(b.vx, c.tv ?? 0, 1400 * dt);
      integrate(b, { gravity: T.gravity, maxFall: T.maxFallSpeed, maxStep: T.maxStep }, dt);
      const hit = moveAndCollide(b, sim.level.map, dt);
      const r = terrainUnder(sim.level.ramps, b.x + b.w / 2, b.y + b.h, prev, 6);
      if (r && b.vy >= 0) { b.y = rampHeightAt(r, b.x + b.w / 2) - b.h; b.vy = 0; }
      c.grounded = !!(hit.onGround || r);
      if (hit.hitWall) c.face = -c.face;
      if (b.y > sim.level.bounds.h) c.fsm.go('hidden');
    }
  },
};

export function drawRaccoons(ctx, world, view) {
  for (const id of world.query('raccoon')) {
    const c = world.get(id, 'raccoon');
    if (c.fsm.state === 'hidden') continue;
    const x = Math.round(c.body.x - view.x), y = Math.round(c.body.y - view.y);
    ctx.fillStyle = '#7c7a88'; ctx.fillRect(x, y + 4, c.body.w, c.body.h - 4);
    ctx.fillStyle = '#24202a'; ctx.fillRect(c.face > 0 ? x + c.body.w - 10 : x + 2, y + 6, 8, 4); // mask
    ctx.fillStyle = '#4a4858'; for (let i = 0; i < 3; i++) ctx.fillRect(c.face > 0 ? x - 8 : x + c.body.w, y + 8 + i * 3, 8, 2); // tail
  }
}

export function debugRaccoons(world, overlay) {
  for (const id of world.query('raccoon')) { const c = world.get(id, 'raccoon'); overlay.box(c.body.x, c.body.y, c.body.w, c.body.h, '#f80'); overlay.label(c.body.x, c.body.y - 10, c.fsm.state); }
}
