// The zip line (Level 7, M16): a rope from the sycamore deck down to the second platform, with a
// trolley on it (engine/world/ride.js does the sliding). On the deck by the rope's top, L grabs the
// trolley (player state "zip"): Luke hangs under it and slides down under gravity, against friction
// and drag, up to zip.maxSpeed. A plank (zip.carry) rides along; a beam is too heavy. K lets go (a fall
// from there hurts). At the bottom the brake board (addition l7-landing) stops him softly; without it
// he slams into the end faster than zip.slamSpeed and it costs damage.zipSlam. The trolley then reels
// itself back up in zip.returnTime s. Milestone: M16.

import { createLine, lineY, stepAlong, approach } from '../engine.js';
import { hurt } from '../systems/damage.js';

/** @param {object} sim @returns {Record<string, Function>} addition spawners: zipline, zipBrake */
export function ziplineSpawners(sim) {
  return {
    zipline: (sp, add) => {
      sim.zip = { line: createLine(sp), top: sp.top, bottom: sp.bottom, node: add?.id ?? null, trolley: 'top', returnT: 0, brake: !!sim.zipBrake, rides: 0, lastSpeed: 0 };
    },
    zipBrake: () => { sim.zipBrake = true; if (sim.zip) sim.zip.brake = true; },
  };
}

/** Can Luke take this on the zip? */
const rideable = (sim, carry) => !carry || !!sim.T.zip.carry[carry.kind];

/**
 * The zip part of the interaction pass (systems/carrying.js): at the rope's top with the trolley there.
 * @returns {boolean} handled
 */
export function zipInteract(sim, head, fx, fy, grounded) {
  const z = sim.zip, p = sim.player, Z = sim.T.zip;
  if (!z || !grounded || Math.abs(fx - z.line.x0) > Z.reach || Math.abs(fy - z.top) > 8) return false;
  if (z.trolley !== 'top') { sim.prompts.show('L', 'Trolley on its way', head, true); return true; }
  if (!rideable(sim, p.carry)) { sim.prompts.show('L', 'Too heavy to zip', head, true); return true; }
  sim.prompts.show('L', 'Zip', head);
  if (!sim.input.pressed('interact')) return true;
  sim.input.consume?.('interact');
  p.zip = { x: z.line.x0, v: 0 };
  z.trolley = 'riding';
  p.fsm.go('zip');
  sim.prompts.used('Zip');
  sim.events.emit('zipStart', {});
  return true;
}

function arrive(p, z, sim) {
  const Z = sim.T.zip, speed = Math.abs(p.zip.v);
  z.lastSpeed = speed; z.rides++;
  z.trolley = 'bottom'; z.returnT = Z.returnTime;
  p.body.y = z.bottom - p.body.h; p.body.vy = 0; p.body.vx = 0;
  if (!z.brake && speed > Z.slamSpeed) { hurt(sim, sim.T.damage.zipSlam, 'zip', p.body.x + p.body.w / 2 - Math.sign(p.zip.v) * 20); sim.say(p, sim.strings.get('l7.zip.slam')); }
  sim.events.emit('zipEnd', { speed, brake: z.brake });
  p.zip = null;
}

/** Player state "zip": hang under the trolley and slide. */
export const ZIP_STATE = {
  enter(p) { p.running = false; p.body.climbing = false; p.ramp = null; p.onGround = false; },
  exit(p) { const z = p.sim?.zip; if (p.zip && z) { z.trolley = 'bottom'; z.returnT = p.sim.T.zip.returnTime; } p.zip = null; },
  update(p, dt) {
    const sim = p.sim, z = sim?.zip, body = p.body, T = p.T, Z = T.zip;
    if (!z || !p.zip) return 'fall';
    if (p.input.pressed('jump')) { p.input.consume('jump'); body.vx = p.zip.v * 0.5; body.vy = 0; return 'fall'; } // let go
    const r = p.zip, endX = z.line.x1, left = Math.abs(endX - r.x);
    const end = stepAlong(r, z.line, { gravity: T.gravity, ...Z }, dt);
    if (z.brake && left < (r.v * r.v) / Z.brakeDecel + 10) r.v = approach(r.v, Math.sign(r.v) * 30, Z.brakeDecel * dt); // the brake board (against gravity: about half of it stops him)
    const y = lineY(z.line, r.x) ?? z.line.y1;
    body.x = r.x - body.w / 2; body.y = y + Z.hang; body.vx = r.v; body.vy = 0; p.onGround = false;
    if (r.v) p.facing = Math.sign(r.v);
    z.lastSpeed = Math.abs(r.v);
    if (end === 'end' || (z.brake && left < 8 && Math.abs(r.v) <= 40)) { arrive(p, z, sim); return 'fall'; }
    if (end === 'start' && r.v === 0) { z.trolley = 'top'; p.zip = null; body.y = z.top - body.h; return 'fall'; } // never left the top
  },
};

export const zipSystem = {
  name: 'zip',
  update(sim, dt) {
    const z = sim.zip;
    if (!z || z.trolley !== 'bottom') return;
    z.returnT -= dt;
    if (z.returnT <= 0) { z.trolley = 'top'; sim.events.emit('zipReturn', {}); }
  },
};

/** The rope, the trolley and the speed for the debug overlay. */
export function debugZip(sim, overlay) {
  const z = sim.zip;
  if (!z) return;
  const L = z.line;
  for (let i = 0; i <= 12; i++) { const x = L.x0 + ((L.x1 - L.x0) * i) / 12; overlay.box(x - 2, lineY(L, x) - 2, 4, 4, '#9cf'); }
  overlay.section('EXPRESS');
  overlay.meter('zip speed', z.lastSpeed / sim.T.zip.maxSpeed, { note: `${Math.round(z.lastSpeed)} px/s` });
  overlay.value('zip', `trolley ${z.trolley}${z.trolley === 'bottom' ? ` (${z.returnT.toFixed(1)} s)` : ''}, brake ${z.brake ? 'yes' : 'no'}, rides ${z.rides}`);
}
