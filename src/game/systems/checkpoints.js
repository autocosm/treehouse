// Checkpoints are set when a socket is filled, so finished work is never lost. Respawn (fell off the
// map, hazard): back to the checkpoint, the carried item returns to its pile (or drops at the
// checkpoint if it had none), and it costs `lives.nailCost` nails. Hearts and lives arrive in M4.
// Milestone: M3.

import { spawnItem } from '../entities/material.js';

export function createCheckpoints(sim) {
  sim.checkpoint = { x: sim.level.spawn.x, y: sim.level.spawn.y };
  sim.events.on('socketFilled', ({ x, y }) => { sim.checkpoint = { x, y }; sim.say(sim.player, 'Checkpoint'); });
  return {
    name: 'checkpoints',
    update(sim) {
      const p = sim.player;
      const fell = p.body.y > sim.level.bounds.h + 64;
      if (!fell && !p.contacts?.hazard) return;
      respawn(sim);
    },
  };
}

export function respawn(sim) {
  const p = sim.player, T = sim.T;
  if (p.carry) {
    const home = p.carry.home != null && sim.world.alive(p.carry.home) ? sim.world.get(p.carry.home, 'pile') : null;
    if (home) home.count++;
    else spawnItem(sim.world, p.carry.kind, sim.checkpoint.x + 30, sim.checkpoint.y);
    p.carry = null;
  }
  p.inv.nails = Math.max(0, p.inv.nails - T.lives.nailCost);
  p.action = null; p.locked = false;
  p.body.x = sim.checkpoint.x - p.body.w / 2; p.body.y = sim.checkpoint.y - p.body.h;
  p.body.px = p.body.x; p.body.py = p.body.y;
  p.body.vx = p.body.vy = 0;
  p.fsm.go('fall');
  sim.camera?.snapTo(sim.checkpoint.x, sim.checkpoint.y - 60);
  sim.events.emit('respawn', {});
}
