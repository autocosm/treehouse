// The tool key (J), one control by context. At a weak spot with supplies: hold to repair (uses
// nails automatically). At a sparking cable fray (Level 4): hold to tape it. Elsewhere with empty hands: tap for a quick swing, hold past
// swing.bigTime and release for a big swing (more reach, costs stamina). Swings scare raccoons.
// The saw cut is handled in carrying.js (it needs a beam in hand). With a plank in hand, J swings the
// plank instead: longer reach, and a raccoon or squirrel it hits is thwacked (knocked flying, hides
// longer). Luke keeps the plank. Milestone: M4, Level 4 (plank thwack). M13: at a limb marked for
// pruning, hold J (empty hands) to saw it off; it falls as a branch. M17: under a leak, hold J to patch it
// (not in the dark); with the snow shovel in hand, J shovels (and shoos). M21: with the rake, it rakes.
// S + J held on a built piece drives in a lag bolt (bolts.js).

import { repair } from '../engine.js';
import { weakSpots } from './structure.js';
import { fraySpots, tapeFray } from './power.js';
import { prunableNear, dropLimb } from '../entities/limb.js';
import { boltInteract, boltsInHand, finishBolt } from './bolts.js';
import { rakeAt } from './leaves.js';
import { leakNear, patchLeak, shovelAt, tooDark } from './cabin.js';

export const repairSystem = {
  name: 'repair',
  update(sim, dt) {
    const p = sim.player, T = sim.T, I = sim.input;
    p.swingT = Math.max(0, (p.swingT ?? 0) - dt);
    if (p.clung) { p.repairing = null; p.toolHold = 0; sim.prompts.show('J', 'Shake it off', { x: p.body.x + p.body.w / 2, y: p.body.y - T.ui.labelRise }); return; } // J shakes the raccoon off first (entities/raccoon-attacks.js)
    if (p.repairing) {
      const r = p.repairing;
      if (!I.held('tool')) { p.repairing = null; p.locked = false; return; }
      r.t += dt; p.locked = true;
      if (r.prune) { // M13: sawing off a marked limb
        if (r.t >= T.limb.pruneTime) { const l = sim.limbs.find((q) => q.id === r.prune); if (l && !l.flex.broken) dropLimb(sim, l, 'cut'); p.repairing = null; p.locked = false; sim.prompts.used('Prune (hold)'); }
        return;
      }
      if (r.leak) { // M17: a leak in the cabin roof
        if (r.t >= T.cabin.patchTime) { p.inv.nails -= T.repair.nails; patchLeak(sim, r.leak); p.repairing = null; p.locked = false; sim.prompts.used('Patch leak'); sim.say(p, 'Patched.'); }
        return;
      }
      if (r.bolt) { // a lag bolt into a built piece
        sim.noise(T.neighbor.hammerNoise * dt);
        if (r.t >= T.bolt.time) { p.repairing = null; p.locked = false; finishBolt(sim, r.bolt); }
        return;
      }
      if (r.fray) { // taping a frayed cable run (Level 4)
        if (r.t >= T.power.tapeTime) { p.inv.tape -= T.power.tape; tapeFray(sim, r.fray); p.repairing = null; p.locked = false; sim.prompts.used('Tape'); sim.say(p, 'Taped.'); }
        return;
      }
      sim.noise(T.neighbor.hammerNoise * dt);
      if (r.t >= T.build.repairTime) {
        p.inv.nails -= T.repair.nails;
        repair(sim.structure, r.id, T.build.repairRestore, T.structure.weakAt, sim.events);
        p.repairing = null; p.locked = false; sim.prompts.used('Repair'); sim.prompts.used('Repair (S+J bolt)'); sim.say(p, 'Patched.');
      }
      return;
    }
    if (p.carry?.kind === 'plank' && !p.action && p.onGround && p.fsm.state !== 'climb') { // the plank thwack
      p.toolHold = 0;
      if (I.pressed('tool') && p.swingT <= 0 && p.stamina > 0) plankSwing(sim);
      return;
    }
    if (p.carry?.kind === 'shovel' && !p.action && p.onGround) { // M17
      p.toolHold = 0;
      if (I.pressed('tool') && p.swingT <= 0 && p.stamina > 0) longStroke(sim, T.shovel, shovelAt);
      return;
    }
    if (p.carry?.kind === 'rake' && !p.action && p.onGround) { // M21
      p.toolHold = 0;
      if (I.pressed('tool') && p.swingT <= 0 && p.stamina > 0) longStroke(sim, T.rake, rakeAt);
      return;
    }
    if (p.action || p.carry || !p.onGround) { p.toolHold = 0; return; }
    const fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h, head = { x: fx, y: p.body.y - T.ui.labelRise };
    const limb = prunableNear(sim, fx, fy); // M13: a limb marked for the saw
    if (limb) {
      sim.prompts.show('J', 'Prune (hold)', head);
      if (I.pressed('tool')) { p.repairing = { prune: limb.id, t: 0 }; p.locked = true; p.body.vx = 0; }
      return;
    }
    const leak = leakNear(sim, fx, fy); // M17
    if (leak) {
      const why = tooDark(sim) ? 'Too dark: need power' : p.inv.nails < T.repair.nails ? `Need ${T.repair.nails} nails` : null;
      sim.prompts.show('J', why ?? 'Patch leak', head, !!why);
      if (!why && I.pressed('tool')) { p.repairing = { leak, t: 0 }; p.locked = true; p.body.vx = 0; }
      return;
    }
    if (boltInteract(sim, head, dt)) return;
    const spot = weakSpots(sim).find((w) => Math.abs(w.x - fx) < T.repair.reach + 40 && Math.abs(w.y - fy) < T.repair.reach);
    if (spot) {
      p.toolHold = 0;
      const ok = p.inv.nails >= T.repair.nails;
      sim.prompts.show('J', ok ? (boltsInHand(sim) ? 'Repair (S+J bolt)' : 'Repair') : `Need ${T.repair.nails} nails`, head, !ok);
      if (ok && I.pressed('tool')) { p.toolHold = 0; p.repairing = { id: spot.id, t: 0 }; p.locked = true; p.body.vx = 0; }
      return;
    }
    const fray = fraySpots(sim).find((w) => Math.abs(w.x - fx) < T.repair.reach && Math.abs(w.y - fy) < 30);
    if (fray) {
      const ok = p.inv.tape >= T.power.tape;
      sim.prompts.show('J', ok ? 'Tape' : 'Need tape', head, !ok);
      if (ok && I.pressed('tool')) { p.repairing = { fray: fray.id, t: 0 }; p.locked = true; p.body.vx = 0; }
      return;
    }
    // swing: tap = quick, hold + release = big
    if (I.held('tool')) p.toolHold = (p.toolHold ?? 0) + dt;
    else if (p.toolHold > 0 && p.swingT <= 0) {
      const big = p.toolHold >= T.swing.bigTime && p.stamina > T.stamina.bigSwing * 0.5;
      p.toolHold = 0;
      swing(sim, big);
    } else p.toolHold = 0;
  },
};

function swing(sim, big) {
  const p = sim.player, T = sim.T;
  p.swingT = (big ? T.swing.bigTime : T.swing.quickTime) + T.swing.cooldown;
  p.swingBig = big; p.swingPlank = false;
  p.stamina = Math.max(0, p.stamina - (big ? T.stamina.bigSwing : T.stamina.smallSwing));
  sim.noise(T.neighbor.hammerNoise * (big ? 0.6 : 0.3));
  const reach = big ? T.raccoon.bigReach : T.raccoon.scareReach;
  const fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
  sim.events.emit('swing', { x: fx, y: fy, facing: p.facing, reach, big });
}

/** Swing the carried plank: one tap, plank reach, thwacks what it hits (raccoon.js, squirrel.js listen). */
function plankSwing(sim) {
  const p = sim.player, T = sim.T;
  p.swingT = T.swing.plankTime + T.swing.cooldown;
  p.swingBig = true; p.swingPlank = true;
  p.stamina = Math.max(0, p.stamina - T.stamina.plankSwing);
  sim.noise(T.neighbor.hammerNoise * 0.4);
  const fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
  sim.events.emit('swing', { x: fx, y: fy, facing: p.facing, reach: T.swing.plankReach, big: true, plank: true });
}

/** M17: one stroke of the snow shovel, M21: of the rake; with nothing to clear it scares a pest off like a big swing. */
function longStroke(sim, tool, clearAt) {
  const p = sim.player, T = sim.T, fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
  p.swingT = tool.time; p.swingBig = true; p.swingPlank = false;
  p.stamina = Math.max(0, p.stamina - tool.stamina);
  if (!clearAt(sim, fx, fy)) sim.events.emit('swing', { x: fx, y: fy, facing: p.facing, reach: T.raccoon.bigReach, big: true });
}
