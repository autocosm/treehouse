// Luke: collision body, movement FSM (states in player-states.js), facing, timers, and the debug view.
// The controller reads tunables every step, so the F2 panel changes feel live. Milestone: M2.
// Carrying, stamina and haste hook in at M3 through `player.mods` (multipliers, 1 = no change).

import { createBody, snapshot, createFSM, lerpPos } from '../engine.js';
import { PLAYER_STATES } from './player-states.js';

/**
 * @param {{x: number, y: number}} spawn feet position in px
 * @param {object} T tunables
 */
export function createPlayer(spawn, T) {
  const body = createBody(spawn.x - T.player.w / 2, spawn.y - T.player.h, T.player.w, T.player.h);
  const p = {
    body,
    facing: 1,
    onGround: false,
    groundFlags: 0,
    coyote: 0,          // s left to jump after walking off a ledge
    dropTimer: 0,       // s left ignoring one-way platforms
    running: false,
    ladderX: -1,        // ladder column while climbing
    ramp: null,         // ramp segment while on it
    contacts: null,     // last collision result
    mods: { speed: 1, jump: 1, accel: 1, climb: 1 },
    fsm: null,
    // set by the scene each step
    input: null, map: null, ramps: [], T,
  };
  p.fsm = createFSM(PLAYER_STATES, 'fall', p);
  return p;
}

/**
 * One fixed step. Order: timers -> FSM (sets velocities, moves body) -> derived flags.
 * @param {ReturnType<typeof createPlayer>} p
 * @param {{input: object, map: object, ramps: object[], T: object}} world
 * @param {number} dt
 */
export function updatePlayer(p, world, dt) {
  p.input = world.input; p.map = world.map; p.ramps = world.ramps; p.T = world.T;
  const T = world.T;
  // live-tunable box size (keep feet planted)
  if (p.body.w !== T.player.w || p.body.h !== T.player.h) {
    p.body.x += (p.body.w - T.player.w) / 2; p.body.y += p.body.h - T.player.h;
    p.body.w = T.player.w; p.body.h = T.player.h;
  }
  snapshot(p.body);
  p.dropTimer = Math.max(0, p.dropTimer - dt);
  p.body.dropThrough = p.dropTimer > 0;
  p.fsm.update(dt);
}

/** Feet centre in px. */
export const feet = (p) => ({ x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h });
/** Body centre, for the camera. */
export const centre = (p) => ({ x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h / 2, facing: p.facing });

/** Greybox draw: a box with a facing nub, coloured by state. */
export function drawPlayer(ctx, p, view, alpha) {
  const [x, y] = lerpPos(p.body, alpha);
  const sx = Math.round(x - view.x), sy = Math.round(y - view.y);
  ctx.fillStyle = STATE_COLOURS[p.fsm.state] ?? '#e8c070';
  ctx.fillRect(sx, sy, p.body.w, p.body.h);
  ctx.fillStyle = '#2a2236';
  ctx.fillRect(p.facing > 0 ? sx + p.body.w - 7 : sx + 3, sy + 10, 4, 4); // eye
}
const STATE_COLOURS = { ground: '#e8c070', air: '#f0d890', fall: '#f0d890', climb: '#90c8e8', ramp: '#e8a070' };

/** Debug view: collision box, feet, state, speeds. */
export function debugPlayer(p, overlay) {
  const b = p.body;
  overlay.box(b.x, b.y, b.w, b.h, '#0f0');
  overlay.label(b.x - 4, b.y - 10, `${p.fsm.state} ${p.fsm.time.toFixed(2)}`);
  overlay.value('state', p.fsm.state);
  overlay.value('vx', b.vx);
  overlay.value('vy', b.vy);
  overlay.value('coyote', p.coyote);
  overlay.value('run', p.running ? 'yes' : 'no');
  overlay.value('ground', p.onGround ? (p.ramp ? 'ramp' : 'yes') : 'no');
}
