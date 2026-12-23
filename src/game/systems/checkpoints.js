// Checkpoints are set when a socket is filled, so finished work is never lost. respawn() (called on
// a lost life or a failed objective): back to the checkpoint, the carried item returns to its pile
// (or drops at the checkpoint if it had none), and it costs `lives.nailCost` nails.
// Milestone: M3 (M4 moved the fall / hazard triggers into damage.js).

import { spawnItem } from '../entities/material.js';

export function createCheckpoints(sim) {
  sim.checkpoint = { x: sim.level.spawn.x, y: sim.level.spawn.y };
  sim.events.on('socketFilled', ({ x, y }) => { sim.checkpoint = { x, y }; sim.say(sim.player, 'Checkpoint'); });
  return { name: 'checkpoints', update() {} };
}

/** @param {{costNails?: boolean, at?: {x: number, y: number}}} [o] `at`: somewhere other than the checkpoint (the house door, after a night in bed) */
export function respawn(sim, { costNails = true, at = sim.checkpoint } = {}) {
  const p = sim.player, T = sim.T;
  if (p.carry) {
    const home = p.carry.home != null && sim.world.alive(p.carry.home) ? sim.world.get(p.carry.home, 'pile') : null;
    if (home) home.count++;
    else spawnItem(sim.world, p.carry.kind, sim.checkpoint.x + 30, sim.checkpoint.y);
    p.carry = null;
  }
  if (costNails) p.inv.nails = Math.max(0, p.inv.nails - T.lives.nailCost);
  p.action = null; p.repairing = null; p.locked = false; p.airTop = null; p.floorT = 0; p.koT = 0;
  p.body.x = at.x - p.body.w / 2; p.body.y = at.y - p.body.h;
  p.body.px = p.body.x; p.body.py = p.body.y;
  p.body.vx = p.body.vy = 0;
  p.fsm.go('fall');
  sim.camera?.snapTo(at.x, at.y - 60);
  sim.events.emit('respawn', {});
}
