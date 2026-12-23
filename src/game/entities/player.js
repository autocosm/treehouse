// Luke: collision body, movement FSM (states in player-states.js), facing, timers, and the debug view.
// The controller reads tunables every step, so the F2 panel changes feel live. Milestone: M2.
// Carrying, stamina and haste hook in at M3 through `player.mods` (multipliers, 1 = no change).

import { createBody, snapshot, createFSM, lerpPos } from '../engine.js';
import { PLAYER_STATES } from './player-states.js';
import { RIDE_STATE } from './board-ride.js';
import { ZIP_STATE } from './zipline.js';
import { LIFT_STATE } from './elevator.js';
import { POLE_STATE } from './firepole.js';

/**
 * @param {{x: number, y: number}} spawn feet position in px
 * @param {object} T tunables @param {number} [containers] heart containers found so far
 */
export function createPlayer(spawn, T, containers = 0) {
  const body = createBody(spawn.x - T.player.w / 2, spawn.y - T.player.h, T.player.w, T.player.h);
  const full = Math.min(T.hearts.max, T.hearts.start + containers) * 4;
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
    // M3: carrying, supplies, stamina, haste, timed actions (set by game/systems/*)
    carry: null,        // { kind, weight, home } while holding an item
    inv: { nails: T.supplies.nailsStart, rope: T.supplies.ropeStart, tape: T.supplies.tapeStart, horn: 0 },
    stamina: 1, exhausted: false, restT: 0,
    haste: 0,
    action: null,       // { type: 'build' | 'saw', t, dur, target }
    locked: false,      // true during a timed action: no move, jump or climb
    canJump: true, canClimb: true, ladderBlocked: false,
    // M4: health and upgrades
    quarters: full, maxQuarters: full, lives: T.lives.start,
    iFrames: 0, stun: 0, floorT: 0, koT: 0, clung: null, // s on his back, s lying there after a deadly fall, the raccoon on his back
    armor: { hat: false, gloves: false, rubber: false }, defense: 0,
    fsm: null,
    // set by the scene each step
    input: null, map: null, ramps: [], T,
  };
  p.fsm = createFSM({ ...PLAYER_STATES, ride: RIDE_STATE, zip: ZIP_STATE, lift: LIFT_STATE, pole: POLE_STATE }, 'fall', p); // M16: the zip line; M18: the elevator, the fire pole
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
  p.ladderBlocked = false;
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
  if (p.iFrames > 0 && Math.floor(p.iFrames * 12) % 2 === 0) return; // hurt flicker
  ctx.fillStyle = STATE_COLOURS[p.fsm.state] ?? '#e8c070';
  ctx.fillRect(sx, sy, p.body.w, p.body.h);
  ctx.fillStyle = '#2a2236';
  ctx.fillRect(p.facing > 0 ? sx + p.body.w - 7 : sx + 3, sy + 10, 4, 4); // eye
  if (p.riding) { ctx.fillStyle = ITEM_COLOURS.board; ctx.fillRect(sx - 10, sy + p.body.h - 2, p.body.w + 20, 5); ctx.fillStyle = '#222'; ctx.fillRect(sx + p.body.w / 2 - 5, sy + p.body.h, 10, 6); }
  if (p.armor.hat) { ctx.fillStyle = '#f0c020'; ctx.fillRect(sx - 2, sy - 3, p.body.w + 4, 5); }
  if (p.swingT > 0 && p.swingPlank) { ctx.fillStyle = ITEM_COLOURS.plank; ctx.fillRect(p.facing > 0 ? sx + p.body.w : sx - 40, sy + 18, 40, 6); }
  else if (p.swingT > 0) { ctx.fillStyle = '#c0c8d0'; ctx.fillRect(p.facing > 0 ? sx + p.body.w : sx - (p.swingBig ? 22 : 14), sy + 20, p.swingBig ? 22 : 14, 4); }
  if (p.carry && !(p.swingT > 0 && p.swingPlank)) { // held item over the head
    const w = { beam: 72, plank: 40, board: 44 }[p.carry.kind] ?? 20;
    ctx.fillStyle = ITEM_COLOURS[p.carry.kind] ?? '#c8a070';
    ctx.fillRect(sx + Math.round(p.body.w / 2 - w / 2), sy - 8, w, 7);
  }
}
export const ITEM_COLOURS = { trolley: '#8a96a8', beam: '#c89a5a', plank: '#e0b880', lights: '#f0e060', sign: '#d8c8a0', hammock: '#e07a6a', board: '#3a3a44',
  gascan: '#d03a2a', cable: '#e08a2a', breaker: '#9aa0a8', lamp: '#f0d040', fridge: '#e8ecf0', winch: '#5a6a7a', cooler: '#3a8ad0',
  panel: '#8ea0b0', door: '#e07aa0', tarp: '#3a70b0', gutter: '#d8dce0', heater: '#d06a3a', shovel: '#c04a3a', lantern: '#f0c060', battery: '#3a8a6a',
  motor: '#5a7a9a', window: '#a8d0e8', pole: '#d8b040', flowers: '#e86a9a',
  kick: '#b8323a', toms: '#c84a4a', cymbals: '#e8c84a', quilts: '#7a8ad0', mattress: '#d8d0e8', dock: '#4a5a6a', hoist: '#9aa4b0', lemonade: '#f0e070',
  tv: '#c08a50', tvCracked: '#4a4a54', bricks: '#b8503a', bracket: '#4a5060', antenna: '#9aa4b0', chair: '#3f8f62', pizza: '#f0b050',
  hottub: '#a8683a', hose: '#4a9a4a', plaque: '#2f5a8a', groundrod: '#c8783a', rake: '#c8a03a', permit: '#f4ecd0' };
const STATE_COLOURS = { ground: '#e8c070', air: '#f0d890', fall: '#f0d890', climb: '#90c8e8', ramp: '#e8a070', ride: '#a0e0a0', zip: '#c0a0e8', lift: '#8ad0c8', pole: '#e0d070' };

/** Debug view: collision box, feet, state, speeds. */
export function debugPlayer(p, overlay) {
  const b = p.body;
  overlay.box(b.x, b.y, b.w, b.h, '#0f0');
  overlay.label(b.x - 4, b.y - 10, `${p.fsm.state} ${p.fsm.time.toFixed(2)}`);
  overlay.section('LUKE');
  overlay.meter('hearts', p.quarters / p.maxQuarters, { note: `${p.quarters / 4}/${p.maxQuarters / 4} ×${p.lives}`, color: '#e05a6a' });
  overlay.meter('stamina', p.stamina, { note: p.exhausted ? 'SPENT' : '' });
  overlay.meter('haste', p.haste, { note: p.running ? 'RUN' : '', color: '#ff8a6a' });
  overlay.meter('precarity', p.precarity ?? 0, { note: `${Math.round(p.heightUp ?? 0)}px up`, color: '#e0a04a' });
  overlay.value('state', `${p.fsm.state} · ${p.onGround ? (p.ramp ? 'on ' + p.ramp.kind : 'ground') : 'air'}${p.running ? ' · run' : ''}`);
  overlay.value('speed', `vx ${Math.round(b.vx)} vy ${Math.round(b.vy)} coyote ${p.coyote.toFixed(2)}`);
  overlay.value('wind push', `${Math.round(p.windPush ?? 0)} px/s`);
  overlay.value('carry', p.carry ? `${p.carry.kind} w${p.carry.weight}` : '—');
  overlay.value('supplies', `nails ${p.inv.nails} rope ${p.inv.rope} tape ${p.inv.tape}`);
  overlay.value('hurt', `iframes ${p.iFrames.toFixed(1)} stun ${p.stun.toFixed(1)}${p.floorT > 0 ? ' FLOORED' : ''}${p.koT > 0 ? ' KO' : ''}${p.clung ? ' CLUNG' : ''} drop ${p.airTop == null ? 0 : Math.round(b.y + b.h - p.airTop)}/${p.T.fall.deadly}`);
  overlay.value('armor', `hat ${p.armor.hat ? '✓' : '–'} gloves ${p.armor.gloves ? '✓' : '–'} rubber ${p.armor.rubber ? '✓' : '–'}`);
}
