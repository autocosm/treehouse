// Player movement FSM. States: ground, air (rising), fall, climb, ramp. Each update() sets velocity,
// moves the body and returns the next state. Feel values come only from tunables (p.T).
// Milestone: M2. Carry / build / repair / swing / hurt / ko / ride states arrive with M3-M5.

import { approach, integrate, moveAndCollide, FLAG, rampFootNear, rampHeightAt, rampClimbSign } from '../engine.js';

// ---------------------------------------------------------------- shared helpers
function horizontal(p, dt, inAir) {
  const { input: I, T } = p;
  const dir = I.axis('left', 'right');
  if (dir) p.facing = dir;
  if (I.doubleTapped('left', T.sprint.doubleTap) || I.doubleTapped('right', T.sprint.doubleTap)) p.running = true;
  if (!dir) p.running = false;
  const run = (I.held('run') || p.running) && !inAir ? T.sprint.mult : (p.runCarry ?? 1);
  if (!inAir) p.runCarry = run;  // keep running speed through a jump
  const target = dir * T.runSpeed * p.mods.speed * run * (p.slopeMult ?? 1);
  let rate = (dir && Math.sign(dir) === Math.sign(p.body.vx || dir) ? T.groundAccel : T.groundDecel) * p.mods.accel;
  if (inAir) rate *= T.airControl;
  p.body.vx = approach(p.body.vx, target, rate * dt);
}

function physicsStep(p, dt) {
  const { T } = p;
  integrate(p.body, { gravity: T.gravity, maxFall: T.maxFallSpeed, maxStep: T.maxStep }, dt);
  const c = moveAndCollide(p.body, p.map, dt);
  p.contacts = c;
  p.onGround = c.onGround;
  p.groundFlags = c.groundFlags;
  return c;
}

function tryJump(p) {
  const { input: I, T } = p;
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
      if (tryGrabLadder(p)) return 'climb';
      if (I.held('up')) {
        const f = { x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h };
        const r = rampFootNear(p.ramps, f.x, f.y, T.slope.footReach);
        if (r) { p.ramp = r; return 'ramp'; }
      }
      horizontal(p, dt, false);
      if (tryJump(p)) { physicsStep(p, dt); return 'air'; }
      physicsStep(p, dt);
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
      if (p.onGround) return 'ground';
    },
  },
  climb: {
    enter(p) { p.body.vx = 0; p.body.vy = 0; p.body.climbing = true; p.running = false; },
    exit(p) { p.body.climbing = false; },
    update(p, dt) {
      const { input: I, T, map, body } = p;
      const dir = I.axis('up', 'down');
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
      if (!onLadder) return 'fall';
    },
  },
  ramp: {
    enter(p) { p.running = false; },
    exit(p) { p.ramp = null; p.slopeMult = 1; },
    update(p, dt) {
      const { input: I, T, body } = p;
      const r = p.ramp;
      const dir = I.axis('left', 'right');
      p.slopeMult = dir ? (rampClimbSign(r, dir) > 0 ? T.slope.upMult : T.slope.downMult) : 1;
      horizontal(p, dt, false);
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
