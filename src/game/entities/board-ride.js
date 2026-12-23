// Riding the board: player state "ride". Momentum (accel / coast / brake), a hop, terrain and the
// bridge are followed. Luke stands sideways with the nose toward `facing`: leaning forward drives,
// leaning back brakes, and once nearly stopped, holding back pivots the board round. Slopes pull it
// downhill. Jump off: K again in the air after a hop, or W + K; the board rolls on by itself.
// Balance 0..1 drops on hard landings, rough terrain, hard reversals, stair rattle and a carried
// plank, and recovers; under bailBelow, or a wall hit at speed, Luke bails (bail damage) and the
// board stays where it fell. Charge drains with speed; under `pushback` top speed drops.
// M11 (the board hauls): a plank rides along with no carry slowdown, at a balance cost (a bail drops
// it where it lands). W at a flight's foot (nose uphill) takes the flight, S at its top rides down.
// Climbing drains charge faster (board.climbChargeMult); stalling on the climb puts Luke on the
// stair on foot and the board slides back to the foot. Stair surfaces rattle (slope.rattle: rough >
// tread > smooth). Milestone: M5, QA after M7, M11. M16: p.slow (mud, a towed cart) lowers top speed and
// raises charge drain; the board track is smooth terrain; a kicker's lip (ramp `lip`) launches the board.

import { approach, rampHeightAt, rampEndNear, rampSurface, rampClimbSign, rampUpDir } from '../engine.js';
import { physicsStep } from './player-states.js';
import { spawnBoard } from './board.js';
import { hurt } from '../systems/damage.js';
import { dropCarried } from '../systems/carrying.js';

/** Put Luke on the board (from boardInteract). Any carried plank stays in hand. */
export function startRide(p, charge) {
  p.riding = { charge, balance: 1, wasAir: false, pivotT: 0, boardVx: 0, stairT: 0, climbDrain: 0, slideTo: null };
  p.fsm.go('ride');
}

/** Leave the board at the feet (called from the ride state's exit, so respawns drop it too). */
function stepOff(p) {
  const r = p.riding;
  if (!r) return;
  p.riding = null;
  const sim = p.sim;
  if (!sim) return;
  const at = r.slideTo ?? { x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h };
  const id = spawnBoard(sim.world, at.x, at.y, r.charge);
  if (r.boardVx && !r.slideTo) { const b = sim.world.get(id, 'body'); b.vx = r.boardVx; b.rolling = true; } // keeps rolling after a jump-off
}
const sim0 = (p) => p.sim ?? null;
const NO_SLOW = { foot: 1, board: 1, drain: 1, mud: false };
const isStair = (s) => s && s.kind === 'stair' && !s.walkable;

/** W at a stair's foot with the nose uphill, or S at its top: ride onto the flight. */
function tryRideStair(p, r) {
  const { input: I, T, body } = p;
  if (!p.onGround || isStair(r.surface)) return false;
  const fx = body.x + body.w / 2, fy = body.y + body.h;
  let s = I.held('up') && rampEndNear(p.ramps, fx, fy, T.slope.footReach, 'foot', 'stair');
  if (s && p.facing !== rampUpDir(s)) s = null; // turn the nose uphill first
  if (!s && I.held('down')) { s = rampEndNear(p.ramps, fx, fy, T.slope.footReach, 'top', 'stair'); if (s && p.facing !== -rampUpDir(s)) s = null; }
  if (!s) return false;
  r.surface = s; r.stairT = 0;
  const lo = Math.min(s.x0, s.x1) + 1, hi = Math.max(s.x0, s.x1) - 1, x = Math.max(lo, Math.min(hi, fx)); // onto the flight's end
  body.x += x - fx;
  body.y = rampHeightAt(s, x) - body.h;
  return true;
}

export const RIDE_STATE = {
  enter(p) { p.running = false; p.body.climbing = false; p.ramp = null; },
  exit(p) { stepOff(p); p.offBoard = true; }, // carrying.js skips this frame: the L that stepped off mustn't remount
  update(p, dt) {
    const { input: I, T, body } = p, B = T.board, r = p.riding;
    if (!r) return 'fall';
    const slow = p.slow ?? NO_SLOW; // M16: mud and a towed cart (entities/cart.js)
    const top = B.maxSpeed * slow.board * (r.charge <= 0 ? 0 : r.charge < B.pushback ? B.pushbackMult : 1);
    const dir = p.locked ? 0 : I.axis('left', 'right');
    const head = { x: body.x + body.w / 2, y: body.y - T.ui.labelRise };
    // jump off: K in the air (after a hop), or W + K
    if (I.pressed('jump') && (!p.onGround || I.held('up'))) {
      I.consume('jump');
      r.boardVx = body.vx * B.boardKeep; r.surface = null;
      body.vx *= B.leapCarry; body.vy = -T.jumpVelocity; p.onGround = false;
      sim0(p)?.prompts.used('Hop (K again: jump off)');
      return 'air';
    }
    if (Math.abs(body.vx) < 120) sim0(p)?.prompts.show('K', 'Hop (K again: jump off)', head);
    tryRideStair(p, r);
    // lean: drive along the nose, brake against it, pivot when slow
    const along = body.vx * p.facing; // + = rolling nose first
    if (r.pivotT > 0) {
      r.pivotT -= dt;
      body.vx = approach(body.vx, 0, B.brake * dt);
      if (r.pivotT <= 0) { p.facing = -p.facing; r.pivotT = 0; }
    } else if (dir === p.facing) {
      body.vx = approach(body.vx, dir * top, B.accel * dt);
    } else if (dir) {
      if (along > B.pivotSpeed) { // leaning back at speed: brake; a hard stop costs balance
        body.vx = approach(body.vx, 0, B.brake * (p.iceBrake ?? 1) * dt); // M17: wet and ice, longer stops
        if (along > top * 0.5) r.balance -= B.turnBrake * 0.25 * dt;
      } else if (along > -B.pivotSpeed && !isStair(r.surface)) r.pivotT = B.pivotTime; // slow enough: pivot round (not mid-flight)
      else body.vx = approach(body.vx, dir * top, B.accel * dt); // already rolling tail first
    } else body.vx = approach(body.vx, 0, B.coast * dt);
    if (Math.abs(body.vx) > top) body.vx = approach(body.vx, Math.sign(body.vx) * top, B.brake * dt); // pushback
    if (r.surface) { // gravity along a slope: downhill speeds up, uphill slows
      const s = r.surface, k = (s.y1 - s.y0) / ((s.x1 - s.x0) || 1);
      body.vx += T.gravity * (k / Math.sqrt(1 + k * k)) * B.slopeGain * dt;
    }
    body.vx += (p.windPush ?? 0) * dt;
    if (p.onGround && I.pressed('jump') && p.canJump !== false) { I.consume('jump'); body.vy = -T.jumpVelocity * B.hop; p.onGround = false; r.surface = null; }
    const climbing = isStair(r.surface) && body.vx && rampClimbSign(r.surface, body.vx) > 0;
    r.climbDrain = climbing ? B.climbChargeMult : 1;
    r.charge = Math.max(0, r.charge - (B.chargeDrain * Math.abs(body.vx) / B.maxSpeed * r.climbDrain * slow.drain + B.idleDrain) * dt);
    if (isStair(r.surface)) { // stall: too slow on the climb -> on foot, the board slides back down
      r.stairT += dt;
      const up = rampUpDir(r.surface);
      if (r.stairT > B.stallGrace && body.vx * up < B.stallSpeed && p.facing === up) return stall(p, r);
    }
    const prevVx = body.vx, prevVy = body.vy;
    if (r.surface && !followSurface(p, r, dt)) r.surface = null;
    if (!r.surface) {
      physicsStep(p, dt);
      if (p.terrainHit) { r.surface = p.terrainHit; const h = rampHeightAt(r.surface, body.x + body.w / 2); if (h != null) { body.y = h - body.h; body.vy = 0; p.onGround = true; } }
    }
    const speed = Math.abs(body.vx) / B.maxSpeed;
    if (r.surface) r.balance -= (isStair(r.surface) || r.surface.surface ? (T.slope.rattle[rampSurface(r.surface)] ?? 0) : B.roughness) * speed * dt; // hills are rough at speed; treads rattle; M16: the board track is smooth
    if (slow.mud) r.balance -= T.mud.balance * speed * dt; // M16: bogging in the mud
    if (p.carry) r.balance -= B.carryPlankBalance * ((T.materials[p.carry.kind] ?? 0) / T.materials.plank) * speed * dt; // a plank under the arm
    if (p.onGround && r.wasAir && prevVy > B.landImpact) r.balance -= (prevVy - B.landImpact) / B.landImpact + 0.25;
    r.wasAir = !p.onGround;
    if (p.contacts?.hitWall && Math.abs(prevVx) > B.maxSpeed * 0.5) r.balance = 0;
    r.balance = Math.min(1, r.balance + B.balanceRecover * dt);
    if (r.balance <= B.bailBelow) return bail(p);
    if (p.onGround && !isStair(r.surface) && I.pressed('interact') && Math.abs(body.vx) < 80) { I.consume?.('interact'); body.vx = 0; return 'ground'; }
  },
};

/** Like the ramp state: move along a slope, a stair or the bridge; false once off its end. */
function followSurface(p, r, dt) {
  const body = p.body, s = r.surface;
  body.x += body.vx * dt;
  const h = rampHeightAt(s, body.x + body.w / 2);
  if (h == null) {
    const fx = body.x + body.w / 2, nearY = Math.abs(fx - s.x0) < Math.abs(fx - s.x1) ? s.y0 : s.y1;
    body.y = nearY - body.h; body.py = Math.min(body.py, body.y);
    body.vy = 0;
    if (s.lip && nearY === Math.min(s.y0, s.y1)) { // M16: off a kicker's lip, the board flies
      const k = Math.abs((s.y1 - s.y0) / ((s.x1 - s.x0) || 1));
      body.vy = -Math.abs(body.vx) * k * p.T.mud.kick; p.onGround = false;
      p.sim?.events.emit('kicker', { x: fx, y: nearY, vx: body.vx });
    }
    return false;
  }
  body.y = h - body.h; body.vy = 0; p.onGround = true; p.contacts = null;
  return true;
}

/** Stalled on a climb: Luke steps onto the stair on foot; the board slides back to its foot. */
function stall(p, r) {
  const s = r.surface;
  r.slideTo = { x: s.x0 - rampUpDir(s) * 16, y: s.y0 };
  p.body.vx = 0;
  p.ramp = s;
  const sim = p.sim;
  if (sim) { sim.say(p, sim.strings.get('board.stall')); sim.events.emit('boardStall', {}); }
  return 'ramp';
}

function bail(p) {
  const sim = p.sim, dir = p.facing;
  p.body.vy = -320;
  if (p.riding?.surface && isStair(p.riding.surface)) p.riding.slideTo = { x: p.riding.surface.x0 - rampUpDir(p.riding.surface) * 16, y: p.riding.surface.y0 };
  if (sim) {
    if (p.carry) dropCarried(sim, p.body.vx * 0.5); // the plank lands where it lands
    sim.say(p, 'Bail!'); hurt(sim, sim.T.damage.bail, 'bail', p.body.x + p.body.w / 2 + dir * 20);
  }
  return 'air';
}
