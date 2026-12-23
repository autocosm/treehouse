// Player movement FSM. States: ground, air (rising), fall, climb, ramp (stairs and terrain slopes). Each update() sets velocity,
// moves the body and returns the next state. Feel values come only from tunables (p.T).
// Milestone: M2. M5: wind push (p.windPush), walkable bridges, bracing; the ride state lives in board.js.

import { approach, integrate, moveAndCollide, FLAG, rampEndNear, rampHeightAt, rampClimbSign, rampUpDir, terrainUnder, rampSurface } from '../engine.js';

// ---------------------------------------------------------------- shared helpers
function horizontal(p, dt, inAir, dirOverride) {
  const { input: I, T } = p;
  const dir = p.locked ? 0 : dirOverride ?? I.axis('left', 'right');
  if (dir) p.facing = dir;
  if (I.doubleTapped('left', T.sprint.doubleTap) || I.doubleTapped('right', T.sprint.doubleTap)) p.running = true;
  if (!dir) p.running = false;
  const run = (I.held('run') || p.running) && !inAir ? T.sprint.mult : (p.runCarry ?? 1);
  if (!inAir) p.runCarry = run;  // keep running speed through a jump
  // static footing: standing still on the ground, wind under wind.footing can't slide Luke (sandbox rule)
  const footed = !inAir && !dir && Math.abs(p.windForce ?? 0) < T.wind.footing;
  const wind = footed ? 0 : (p.windPush ?? 0) * (inAir ? T.wind.airScale : 1);
  const target = dir * T.runSpeed * p.mods.speed * run * (p.slopeMult ?? 1) + wind;
  const driving = dir && Math.sign(dir) === Math.sign(p.body.vx || dir);
  let rate = (driving ? T.groundAccel : T.groundDecel * (1 - T.grip.stopLoss * (1 - (p.grip ?? 1)))) * p.mods.accel; // M13: low grip, longer stops
  if (inAir) rate *= T.airControl;
  p.body.vx = approach(p.body.vx, target, rate * dt);
}

/** Integrate, collide, and look for terrain or a walkable surface under the feet. */
export function physicsStep(p, dt) {
  const { T } = p;
  integrate(p.body, { gravity: T.gravity, maxFall: T.maxFallSpeed, maxStep: T.maxStep }, dt);
  const prevFeet = p.body.y + p.body.h;
  p.bailT = Math.max(0, (p.bailT ?? 0) - dt);
  const c = moveAndCollide(p.body, p.map, dt);
  p.contacts = c;
  p.onGround = c.onGround;
  p.groundFlags = c.groundFlags;
  // hills and dips: walking onto, or landing on, a terrain slope puts you on it
  p.terrainHit = null;
  if (p.body.vy >= 0) {
    const fx = p.body.x + p.body.w / 2;
    p.terrainHit = terrainUnder(p.ramps, fx, p.body.y + p.body.h, prevFeet, T.slope.terrainSnap, (p.bailT ?? 0) > 0); // off a ladder: stairs are surfaces too
    if (p.terrainHit && p.onGround && c.groundFlags & FLAG.SOLID && rampHeightAt(p.terrainHit, fx) > p.body.y + p.body.h + 0.5) p.terrainHit = null; // solid floor above the slope wins
    if (p.terrainHit?.kind === 'flex' && p.onGround) p.terrainHit = null; // M17: a deck laid on a limb wins over the limb swaying up through it (Luke sank through the second storey)
  }
  return c;
}

/** Castlevania-style stair entry: up at a stair's foot, down at its top. */
function tryStair(p) {
  const { input: I, T, body } = p;
  if (p.locked) return false;
  const fx = body.x + body.w / 2, fy = body.y + body.h;
  const r = (I.held('up') && rampEndNear(p.ramps, fx, fy, T.slope.footReach, 'foot', 'stair')) ||
    (I.held('down') && rampEndNear(p.ramps, fx, fy, T.slope.footReach, 'top', 'stair'));
  if (!r) return false;
  p.ramp = r;
  return true;
}

export function tryJump(p) {
  const { input: I, T } = p;
  if (p.locked || p.canJump === false) return false;
  if (I.buffered('jump', T.jumpBuffer) && (p.onGround || p.coyote > 0)) {
    I.consume('jump');
    p.body.vy = -T.jumpVelocity * p.mods.jump;
    p.coyote = 0;
    p.onGround = false;
    p.jumpCut = false;
    return true;
  }
  return false;
}

function tryGrabLadder(p) {
  const { input: I, T, map, body } = p;
  const cx = body.x + body.w / 2;
  const tx = Math.floor(cx / map.tileSize);
  const colCentre = (tx + 0.5) * map.tileSize;
  if (Math.abs(cx - colCentre) > T.ladder.grabReach) return false;
  const feetTy = Math.floor((body.y + body.h - 1) / map.tileSize);
  const midTy = Math.floor((body.y + body.h / 2) / map.tileSize);
  const up = I.held('up') && (map.flagsAt(tx, midTy) & FLAG.LADDER || map.flagsAt(tx, feetTy) & FLAG.LADDER);
  const down = I.held('down') && p.onGround && map.flagsAt(tx, feetTy + 1) & FLAG.LADDER;
  if (!up && !down) return false;
  if (p.locked) return false;
  if (p.canClimb === false) { p.ladderBlocked = true; return false; }
  p.ladderX = tx;
  body.x = colCentre - body.w / 2;
  if (down) body.y += 2;
  return true;
}

/** Top y (px) of the contiguous ladder in column tx that contains tile row ty. */
function ladderTop(map, tx, ty) {
  while (map.flagsAt(tx, ty - 1) & FLAG.LADDER) ty--;
  return ty * map.tileSize;
}

// ---------------------------------------------------------------- states
export const PLAYER_STATES = {
  ground: {
    enter(p) { p.coyote = p.T.coyoteTime; },
    update(p, dt) {
      const { input: I, T } = p;
      p.slopeMult = 1;
      if (I.held('down') && I.pressed('jump') && p.groundFlags & (FLAG.ONEWAY | FLAG.LADDER)) {
        I.consume('jump'); p.dropTimer = T.dropThroughTime; p.body.dropThrough = true; return 'fall';
      }
      if (tryStair(p)) return 'ramp';
      if (tryGrabLadder(p)) return 'climb';
      horizontal(p, dt, false);
      if (tryJump(p)) { physicsStep(p, dt); return 'air'; }
      physicsStep(p, dt);
      if (p.terrainHit) { p.ramp = p.terrainHit; return 'ramp'; }
      if (!p.onGround) return 'fall';
    },
  },
  air: { // rising after a jump: release early to cut the jump
    update(p, dt) {
      const { input: I, T } = p;
      if (!I.held('jump') && p.body.vy < 0 && !p.jumpCut) { p.body.vy *= T.jumpCutMultiplier; p.jumpCut = true; }
      horizontal(p, dt, true);
      if (tryGrabLadder(p)) return 'climb';
      physicsStep(p, dt);
      if (p.onGround) return 'ground';
      if (p.body.vy >= 0) return 'fall';
    },
  },
  fall: {
    update(p, dt) {
      p.coyote = Math.max(0, p.coyote - dt);
      horizontal(p, dt, true);
      if (tryJump(p)) { physicsStep(p, dt); return 'air'; }
      if (tryGrabLadder(p)) return 'climb';
      physicsStep(p, dt);
      if (p.terrainHit) { p.ramp = p.terrainHit; return 'ramp'; }
      if (p.onGround) return 'ground';
    },
  },
  climb: {
    enter(p) { p.body.vx = 0; p.body.vy = 0; p.body.climbing = true; p.running = false; },
    exit(p) { p.body.climbing = false; p.bailT = p.T.ladder.bailTime; }, // a stair below catches a bail for a moment
    update(p, dt) {
      const { input: I, T, map, body } = p;
      // too heavy to hold on: slide down. Spent: hang there and get your breath back (stamina.js), S still climbs down
      const heavy = p.canClimb === false && !p.exhausted;
      const dir = heavy ? 1 : p.exhausted ? (I.held('down') ? 1 : 0) : I.axis('up', 'down');
      const side = I.axis('left', 'right');
      if (I.pressed('jump')) {
        I.consume('jump');
        if (side) p.facing = side;
        body.vy = -T.jumpVelocity * T.ladder.jumpOffMult; body.vx = side * T.runSpeed * T.ladder.jumpOffMult; p.jumpCut = true;
        return 'air';
      }
      body.vx = 0;
      body.vy = dir * T.climbSpeed * p.mods.climb;
      const c = moveAndCollide(body, map, dt);
      p.contacts = c;
      const feetTy = Math.floor((body.y + body.h - 1) / map.tileSize);
      const onLadder = map.flagsAt(p.ladderX, feetTy) & FLAG.LADDER || map.flagsAt(p.ladderX, Math.floor((body.y + body.h / 2) / map.tileSize)) & FLAG.LADDER;
      if (dir < 0 && !(map.flagsAt(p.ladderX, feetTy) & FLAG.LADDER)) {
        // climbed past the top rung: stand on the ladder top
        const top = ladderTop(map, p.ladderX, feetTy + 1);
        body.y = top - body.h; body.vy = 0; p.onGround = true; p.groundFlags = FLAG.LADDER;
        return 'ground';
      }
      if (c.onGround && dir > 0) { p.onGround = true; return 'ground'; }
      const ts = map.tileSize, under = Math.floor((body.y + body.h) / ts), uf = map.flagsAt(p.ladderX, under);
      if (dir > 0 && !(uf & FLAG.LADDER) && uf & FLAG.ONEWAY) { // a ladder that stands on a deck (the loft's): step off onto it
        body.y = under * ts - body.h; body.vy = 0; p.onGround = true; p.groundFlags = FLAG.ONEWAY;
        return 'ground';
      }
      if (!onLadder) return 'fall';
    },
  },
  ramp: {
    enter(p) { p.running = false; },
    exit(p) { p.ramp = null; p.slopeMult = 1; },
    update(p, dt) {
      const { input: I, T, body } = p;
      const r = p.ramp;
      // on a stair, up / down also move along it (up climbs, down descends); left / right always work
      let dir = I.axis('left', 'right');
      if (!dir && !p.locked && r.kind === 'stair') dir = I.held('up') ? rampUpDir(r) : I.held('down') ? -rampUpDir(r) : 0;
      p.slopeMult = dir && !r.walkable ? (rampClimbSign(r, dir) > 0 ? T.slope.upMult : T.slope.downMult) * (T.slope.surfaceMult[rampSurface(r)] ?? 1) : 1; // M10: a bare stringer is slow
      if (r.walkable && I.held('down') && tryGrabLadder(p)) return 'climb'; // a ladder under the bridge end (second oak)
      if (p.bracing) dir = 0; // holding the bridge railing
      horizontal(p, dt, false, dir);
      if (tryJump(p)) { p.ramp = null; physicsStep(p, dt); return 'air'; }
      body.x += body.vx * dt;
      const fx = body.x + body.w / 2;
      const y = rampHeightAt(r, fx);
      if (y === null) {
        // walked off an end: put the feet exactly at that end's height, then settle onto what is there
        const endY = Math.abs(fx - r.x0) < Math.abs(fx - r.x1) ? r.y0 : r.y1;
        body.y = endY - body.h; body.py = Math.min(body.py, body.y);
        body.vy = 0; physicsStep(p, dt);
        return p.onGround ? 'ground' : 'fall';
      }
      body.y = y - body.h; body.vy = 0;
      p.onGround = true; p.groundFlags = FLAG.SOLID; p.coyote = T.coyoteTime;
    },
  },
};
