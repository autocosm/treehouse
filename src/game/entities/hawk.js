// The red-tailed hawk (Level 5 on): it dives at Luke. It perches in a canopy (level object hawkSpawn
// {x, y}). By day, every so often, it flies up to one side of him, hovers and screams (the tell), then
// folds its wings and dives along a slant at where he was heading, comes out the other side and dives
// again from there, up to `passes` times. Its talons cost half a heart; it takes nothing (the crow does
// that, crow.js). A swing in reach shoos it, and it sulks a while. It roosts at night. Feel values:
// tunables.hawk and tunables.birds. Debug view: birds.js. Milestone: the crow's dives, handed to a hawk
// (Mike, 2026-12-23: more native to Cobb County, Georgia).

import { hurt } from '../systems/damage.js';
import { spawnBird, fly, goHome, birdsUp, lukeAt, lukeInRange } from './birds.js';

/** @param {object} sim @param {{x: number, y: number}} def */
export const spawnHawk = (sim, def) => spawnBird(sim, 'hawk', def, { side: 1, slant: 0, passes: 0, aim: null, angle: 0, hits: 0 });

/** The point beside and above Luke that a dive starts from; every pass has its own slant. */
function stagePoint(sim, c) {
  const H = sim.T.hawk, at = lukeAt(sim.player), out = H.diveOut[0] + (H.diveOut[1] - H.diveOut[0]) * c.slant;
  return { x: at.x + c.side * out, y: Math.max(24, at.y - H.diveUp) };
}

function nextPass(sim, c, side) { c.side = side; c.slant = sim.rng.next(); c.state = 'stage'; c.t = 0; }

const ATTACK = {
  stage(sim, c, dt) {
    const H = sim.T.hawk, s = stagePoint(sim, c);
    if (fly(c, s.x, s.y, H.stageSpeed, dt, 10) || c.t > H.giveUp) { c.state = 'hover'; c.t = 0; sim.events.emit('scream', { x: c.x, y: c.y }); }
  },
  hover(sim, c, dt) { // the tell
    const H = sim.T.hawk, p = sim.player, at = lukeAt(p), s = stagePoint(sim, c), k = Math.min(1, dt * 4);
    c.face = Math.sign(at.x - c.x) || c.face; c.x += (s.x - c.x) * k; c.y += (s.y - c.y) * k + Math.sin(c.t * 14) * 0.4;
    if (c.t < H.hover) return;
    const tx = at.x + p.body.vx * H.lead, ty = at.y + 10, d = Math.hypot(tx - c.x, ty - c.y) || 1;
    c.aim = { dx: (tx - c.x) / d, dy: (ty - c.y) / d, x: tx, y: ty }; c.angle = Math.atan2(c.aim.dy, Math.abs(c.aim.dx));
    c.face = Math.sign(c.aim.dx) || c.face; c.state = 'dive'; c.t = 0;
    sim.events.emit('hawkDive', { x: c.x, y: c.y, tx, ty });
  },
  dive(sim, c, dt) {
    const H = sim.T.hawk, p = sim.player, b = p.body;
    c.x += c.aim.dx * H.diveSpeed * dt; c.y += c.aim.dy * H.diveSpeed * dt;
    const hit = c.x > b.x - H.reach && c.x < b.x + b.w + H.reach && c.y > b.y - 8 && c.y < b.y + b.h;
    if (hit && !(p.iFrames > 0)) {
      if (hurt(sim, H.talons, 'talons', c.x - c.aim.dx * 40, { knock: H.knock })) c.hits++;
      c.passes = H.passes; c.state = 'pull'; c.t = 0;
    } else if (c.y >= c.aim.y + 4) { c.state = 'pull'; c.t = 0; }
  },
  pull(sim, c, dt) { // out of the dive and up the far side
    const H = sim.T.hawk, u = Math.min(1, c.t / H.pullTime);
    c.x += c.face * H.diveSpeed * (1 - 0.5 * u) * dt; c.y -= H.diveSpeed * (1.2 * u - 0.15) * dt;
    if (c.t < H.pullTime) return;
    if (++c.passes >= H.passes) c.state = 'home'; else nextPass(sim, c, c.face);
  },
};

export const hawkSystem = {
  name: 'hawks',
  update(sim, dt) {
    const H = sim.T.hawk;
    for (const e of sim.world.query('hawk')) {
      const c = sim.world.get(e, 'hawk'), there = lukeInRange(sim, c, H.range);
      c.t += dt;
      if (c.state === 'perch') {
        c.cool -= dt;
        if (c.cool <= 0 && there && birdsUp(sim)) { c.passes = 0; nextPass(sim, c, Math.sign(c.x - lukeAt(sim.player).x) || 1); }
      } else if (ATTACK[c.state]) { if (there) ATTACK[c.state](sim, c, dt); else c.state = 'home'; } else goHome(sim, c, dt);
    }
  },
};
