// The board (one-wheel style, name TBD). A loose item of kind "board" with a `board` component
// {charge 0..1}. Near it: L rides, S + L carries it (weight board.weight: hands full, too heavy for
// ladders). Riding (player state "ride", board-ride.js): momentum (accel / coast / brake), a hop,
// terrain is followed; M11: stairs with W / S, and a plank rides along. Balance 0..1 drops on hard landings, rough terrain and hard
// reversals, and recovers; under bailBelow, or a wall hit at speed, Luke bails (bail damage) and the
// board stays where it fell. Charge drains with speed; under `pushback` top speed drops; it charges
// near the ground outlet (M16: or the shed outlet, while the generator runs). L while slow steps off. HUD bars live in ui/hud-layout.js. Milestone: M5.
// The ride itself (player state "ride", stairs, hauling) lives in board-ride.js.
// QA after M7: one-wheel physics. Luke stands sideways with the nose toward `facing`: leaning
// forward drives, leaning back brakes, and once nearly stopped, holding back pivots the board round
// (a short turn, then he rolls the new way). Slopes pull it downhill. Jump off: K again in the air
// after a hop, or W + K; Luke leaps clear and the board rolls on with its own momentum.

import { spawnItem } from './material.js';
import { startRide } from './board-ride.js';
import { rampSurface } from '../engine.js';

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
  if (p.carry) { // M11: hauling. Planks ride along (Q3.1 default: planks only)
    if (!sim.T.board.haul[p.carry.kind]) return false; // too heavy: carrying.js falls through to Drop
    sim.prompts.show('L', 'Ride', head);
    if (!I.pressed('interact')) return true;
    sim.world.despawn(id);
    startRide(p, charge);
    sim.prompts.used('Ride');
    return true;
  }
  const carry = I.held('down');
  sim.prompts.show('L', carry ? 'Carry' : 'Ride (S+L carry)', head);
  if (!I.pressed('interact')) return true;
  sim.world.despawn(id);
  if (carry) { p.carry = { kind: 'board', weight: sim.T.board.weight, home: null, charge }; sim.prompts.used('Carry'); return true; }
  startRide(p, charge);
  sim.prompts.used('Ride (S+L carry)');
  return true;
}

/** Charge boards lying near an outlet; riding slowly past one charges too. */
export const boardSystem = {
  name: 'board',
  update(sim, dt) {
    const B = sim.T.board, p = sim.player;
    const outlets = sim.outlets ?? [];
    const live = (o) => !o.power || (!!sim.power?.gen?.running && !sim.power.tripped); // M16: the shed outlet runs off the generator
    for (const o of outlets) o.charging = false;
    const nearOutlet = (x) => outlets.some((o) => live(o) && Math.abs(o.x - x) <= B.outletReach && (o.charging = true));
    for (const id of sim.world.query('item', 'board')) {
      const b = sim.world.get(id, 'body'), bd = sim.world.get(id, 'board');
      if (nearOutlet(b.x + b.w / 2)) bd.charge = Math.min(1, bd.charge + B.chargeRate * dt);
    }
    if (p.riding && Math.abs(p.body.vx) < 30 && nearOutlet(p.body.x + p.body.w / 2)) p.riding.charge = Math.min(1, p.riding.charge + B.chargeRate * dt);
    if (p.carry?.kind === 'board' && nearOutlet(p.body.x + p.body.w / 2)) p.carry.charge = Math.min(1, (p.carry.charge ?? 0) + B.chargeRate * dt);
    sim.values.charge = p.riding?.charge ?? p.carry?.charge ?? null;
  },
};

/** Outlets (and board items) for the debug overlay. */
export function debugBoard(sim, overlay) {
  for (const o of sim.outlets ?? []) overlay.box(o.x - sim.T.board.outletReach, o.y - 20, sim.T.board.outletReach * 2, 20, '#ff0');
  const p = sim.player, r = p.riding;
  if (r) {
    overlay.section('BOARD');
    overlay.meter('charge', r.charge, { note: r.charge < sim.T.board.pushback ? 'PUSHBACK' : '' });
    overlay.meter('balance', r.balance, { note: r.pivotT > 0 ? 'pivot' : r.surface ? 'slope' : '' });
    overlay.value('surface', r.surface ? (r.surface.kind === 'stair' ? `${rampSurface(r.surface)} stair` : r.surface.walkable ? 'bridge' : 'terrain') : 'flat');
    overlay.value('climb drain', `x${r.climbDrain.toFixed(1)}`);
    overlay.value('carried', p.carry ? `${p.carry.kind} ${p.carry.weight}` : 'none');
  }
  for (const id of sim.world.query('item', 'board')) { const b = sim.world.get(id, 'body'); overlay.label(b.x, b.y - 10, `board ${sim.world.get(id, 'board').charge.toFixed(2)}`); }
}
