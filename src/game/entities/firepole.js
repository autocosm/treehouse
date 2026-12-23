// The fire pole (Level 9, M18): the quick way down from the second storey (addition spawn {type:
// 'firepole', x, y, groundY}). At its top S grabs it (player state "pole") and Luke slides to the ground
// past the decks in between, with anything light enough for a ladder; no fall, however far down. Feel
// values: tunables.pole. Debug: the pole, the grab box, his speed. Milestone: M18.

import { approach } from '../engine.js';

/** @param {object} sim @returns {Record<string, Function>} addition spawner */
export const poleSpawners = (sim) => ({ firepole: (sp, add) => { sim.pole = { node: add.id, x: sp.x, top: sp.y, ground: sp.groundY, slides: 0 }; } });

/** The pole's part of the interaction pass (systems/carrying.js). @returns {boolean} handled */
export function poleInteract(sim, head, fx, fy, grounded) {
  const q = sim.pole, p = sim.player;
  if (!q || !grounded || Math.abs(fx - q.x) > sim.T.pole.reach || Math.abs(fy - q.top) > 6) return false;
  if ((p.carry?.weight ?? 0) > sim.T.carry.ladderMaxWeight) { sim.prompts.show('S', 'Too heavy to slide', head, true); return false; } // falls through to Drop
  sim.prompts.show('S', 'Slide down', head);
  if (!sim.input.pressed('down')) return false;
  p.running = false; p.facing = Math.sign(q.x - fx) || p.facing;
  p.fsm.go('pole');
  sim.prompts.used('Slide down');
  sim.events.emit('poleStart', {});
  return true;
}

/** Player state "pole": sliding down, faster and faster up to pole.speed. */
export const POLE_STATE = {
  enter(p) { p.body.vx = 0; p.body.vy = 0; p.ramp = null; p.onGround = false; p.airTop = null; },
  update(p, dt) {
    const q = p.sim?.pole, b = p.body, P = p.T.pole;
    if (!q) return 'fall';
    b.vx = 0; b.vy = approach(b.vy, P.speed, P.accel * dt); p.airTop = null; p.onGround = false;
    b.x = approach(b.x, q.x - p.facing * P.side - b.w / 2, P.swing * dt);
    b.y = Math.min(q.ground - b.h, b.y + b.vy * dt);
    if (b.y < q.ground - b.h) return;
    q.slides++; b.vy = 0;
    p.sim.events.emit('poleEnd', { x: q.x, y: q.ground });
    return 'fall';
  },
};

/** Debug view: the pole, where it can be grabbed, the slide. */
export function debugPole(sim, overlay) {
  const q = sim.pole;
  if (!q) return;
  overlay.box(q.x - 2, q.top - 60, 4, q.ground - q.top + 60, '#fd6');
  overlay.box(q.x - sim.T.pole.reach, q.top - 58, sim.T.pole.reach * 2, 58, '#6cf');
  overlay.section('ELEVATOR');
  overlay.value('fire pole', `${sim.player.fsm.state === 'pole' ? `sliding ${Math.round(sim.player.body.vy)} px/s` : 'free'}, slides ${q.slides}`);
}
