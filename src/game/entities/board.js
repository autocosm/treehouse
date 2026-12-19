// The board (one-wheel style, name TBD). A loose item of kind "board" with a `board` component
// {charge 0..1}. Near it: L rides, S + L carries it (weight board.weight: hands full, too heavy for
// ladders). Riding (player state "ride"): momentum (accel / coast / brake), a hop, terrain is
// followed but stairs are not. Balance 0..1 drops on hard landings, rough terrain and hard
// reversals, and recovers; under bailBelow, or a wall hit at speed, Luke bails (bail damage) and the
// board stays where it fell. Charge drains with speed; under `pushback` top speed drops; it charges
// near the ground outlet. L while slow steps off. Milestone: M5.

import { approach, rampHeightAt } from '../engine.js';
import { physicsStep } from './player-states.js';
import { spawnItem } from './material.js';
import { hurt } from '../systems/damage.js';

/** Spawn a board item. @returns {number} entity id */
export function spawnBoard(world, x, feetY, charge = 1) {
  const id = spawnItem(world, 'board', x, feetY);
  world.get(id, 'board').charge = charge;
  return id;
}

/**
 * The board part of the interaction pass (systems/carrying.js), for a board item in reach.
 * @returns {boolean} handled
 */
export function boardInteract(sim, id, head) {
  const p = sim.player, I = sim.input;
  const charge = sim.world.get(id, 'board')?.charge ?? 1;
  const carry = I.held('down');
  sim.prompts.show('L', carry ? 'Carry' : 'Ride (S+L carry)', head);
  if (!I.pressed('interact')) return true;
  sim.world.despawn(id);
  if (carry) { p.carry = { kind: 'board', weight: sim.T.board.weight, home: null, charge }; sim.prompts.used('Carry'); return true; }
  p.riding = { charge, balance: 1, wasAir: false };
  p.fsm.go('ride');
  sim.prompts.used('Ride (S+L carry)');
  return true;
}

/** Leave the board at the feet (called from the ride state's exit, so respawns drop it too). */
function stepOff(p) {
  const r = p.riding;
  if (!r) return;
  p.riding = null;
  const sim = p.sim;
  if (sim) spawnBoard(sim.world, p.body.x + p.body.w / 2, p.body.y + p.body.h, r.charge);
}

export const RIDE_STATE = {
  enter(p) { p.running = false; p.body.climbing = false; p.ramp = null; },
  exit(p) { stepOff(p); },
  update(p, dt) {
    const { input: I, T, body } = p, B = T.board, r = p.riding;
    if (!r) return 'fall';
    const top = B.maxSpeed * (r.charge <= 0 ? 0 : r.charge < B.pushback ? B.pushbackMult : 1);
    const dir = p.locked ? 0 : I.axis('left', 'right');
    const moving = Math.sign(body.vx);
    if (dir && (moving === 0 || moving === dir)) body.vx = approach(body.vx, dir * top, B.accel * dt);
    else if (dir) { // reversing: brake, and it costs balance at speed
      body.vx = approach(body.vx, 0, B.brake * dt);
      if (Math.abs(body.vx) > top * 0.5) r.balance -= B.turnBrake * 0.25 * dt;
    } else body.vx = approach(body.vx, 0, B.coast * dt);
    if (Math.abs(body.vx) > top) body.vx = approach(body.vx, Math.sign(body.vx) * top, B.brake * dt); // pushback
    if (body.vx) p.facing = Math.sign(body.vx);
    body.vx += (p.windPush ?? 0) * dt;
    if (p.onGround && I.pressed('jump') && p.canJump !== false) { I.consume('jump'); body.vy = -T.jumpVelocity * B.hop; p.onGround = false; r.surface = null; }
    r.charge = Math.max(0, r.charge - (B.chargeDrain * Math.abs(body.vx) / B.maxSpeed + B.idleDrain) * dt);
    const prevVx = body.vx, prevVy = body.vy;
    if (r.surface && !followSurface(p, r, dt)) r.surface = null;
    if (!r.surface) {
      physicsStep(p, dt);
      if (p.terrainHit) { r.surface = p.terrainHit; const h = rampHeightAt(r.surface, body.x + body.w / 2); if (h != null) { body.y = h - body.h; body.vy = 0; p.onGround = true; } }
    }
    if (r.surface) r.balance -= B.roughness * (Math.abs(body.vx) / B.maxSpeed) * dt; // hills are rough at speed
    if (p.onGround && r.wasAir && prevVy > B.landImpact) r.balance -= (prevVy - B.landImpact) / B.landImpact + 0.25;
    r.wasAir = !p.onGround;
    if (p.contacts?.hitWall && Math.abs(prevVx) > B.maxSpeed * 0.5) r.balance = 0;
    r.balance = Math.min(1, r.balance + B.balanceRecover * dt);
    if (r.balance <= B.bailBelow) return bail(p);
    if (p.onGround && I.pressed('interact') && Math.abs(body.vx) < 80) { I.consume?.('interact'); body.vx = 0; return 'ground'; }
  },
};

/** Like the ramp state: move along a terrain slope or the bridge; false once off its end. */
function followSurface(p, r, dt) {
  const body = p.body, s = r.surface;
  body.x += body.vx * dt;
  const h = rampHeightAt(s, body.x + body.w / 2);
  if (h == null) {
    const fx = body.x + body.w / 2;
    body.y = (Math.abs(fx - s.x0) < Math.abs(fx - s.x1) ? s.y0 : s.y1) - body.h; body.py = Math.min(body.py, body.y);
    body.vy = 0;
    return false;
  }
  body.y = h - body.h; body.vy = 0; p.onGround = true; p.contacts = null;
  return true;
}

function bail(p) {
  const sim = p.sim, dir = p.facing;
  p.body.vy = -320;
  if (sim) { sim.say(p, 'Bail!'); hurt(sim, sim.T.damage.bail, 'bail', p.body.x + p.body.w / 2 + dir * 20); }
  return 'air';
}

/** Charge boards lying near an outlet; riding slowly past one charges too. */
export const boardSystem = {
  name: 'board',
  update(sim, dt) {
    const B = sim.T.board, p = sim.player;
    const outlets = sim.outlets ?? [];
    const nearOutlet = (x) => outlets.some((o) => Math.abs(o.x - x) <= B.outletReach);
    for (const id of sim.world.query('item', 'board')) {
      const b = sim.world.get(id, 'body'), bd = sim.world.get(id, 'board');
      if (nearOutlet(b.x + b.w / 2)) bd.charge = Math.min(1, bd.charge + B.chargeRate * dt);
    }
    if (p.riding && Math.abs(p.body.vx) < 30 && nearOutlet(p.body.x + p.body.w / 2)) p.riding.charge = Math.min(1, p.riding.charge + B.chargeRate * dt);
    if (p.carry?.kind === 'board' && nearOutlet(p.body.x + p.body.w / 2)) p.carry.charge = Math.min(1, (p.carry.charge ?? 0) + B.chargeRate * dt);
    sim.values.charge = p.riding?.charge ?? p.carry?.charge ?? null;
  },
};

/** Charge and balance bars while riding (bottom left). */
export function drawBoardHud(ctx, sim) {
  const r = sim.player.riding;
  if (!r) return;
  ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  const bar = (y, v, col, label) => {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(8, y, 82, 9);
    ctx.fillStyle = col; ctx.fillRect(9, y + 1, Math.round(80 * Math.max(0, v)), 7);
    ctx.fillStyle = '#ffffff'; ctx.font = '8px monospace'; ctx.fillText(label, 94, y + 8);
  };
  bar(276, r.charge, r.charge < sim.T.board.pushback ? '#ff6a4a' : '#7ad07a', 'charge');
  bar(288, r.balance, r.balance < 0.4 ? '#ffb45a' : '#9fd0ff', 'balance');
  ctx.restore();
}

/** Outlets (and board items) for the debug overlay. */
export function debugBoard(sim, overlay) {
  for (const o of sim.outlets ?? []) overlay.box(o.x - sim.T.board.outletReach, o.y - 20, sim.T.board.outletReach * 2, 20, '#ff0');
  const r = sim.player.riding;
  if (r) overlay.value('board', `charge ${r.charge.toFixed(2)} balance ${r.balance.toFixed(2)}`);
  for (const id of sim.world.query('item', 'board')) { const b = sim.world.get(id, 'body'); overlay.label(b.x, b.y - 10, `board ${sim.world.get(id, 'board').charge.toFixed(2)}`); }
}
