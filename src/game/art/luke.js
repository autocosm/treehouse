// Luke on his sprite sheet (assets/sprites/luke.png + luke.json): picks the animation from the
// player's state each rendered step, plays it with the engine animator, and draws the frame at his
// feet with the lumber behind his shoulder and the hard hat, held item and board on top. Frames carry
// `head` and `grip` anchors (px from the feet), so what he wears and carries follows the pose. Render-side only; never touches the sim.
// Gloves and sore hands go over the frame (luke-hands.js); the crank, starter cord, lumber on the
// sawhorse and zip trolley fit the hands' anchor (luke-props.js). Frame events (footsteps) are
// returned for audio. Milestone: M7.

import { createAnimator, drawFrame, lerpPos, stand, imgW, imgH } from '../engine.js';
import { drawCarried } from './draw-world.js';
import { createHands } from './luke-hands.js';
import { showClip, drawShow } from './luke-show.js';
import { crankTurn, standAt, drawPropsBehind, drawPropsFront } from './luke-props.js';

const GET_UP = 0.3; // s of the time on his back that he spends getting up (clip length)
const LUMBER = new Set(['beam', 'plank']);

/**
 * Which clip fits the player right now.
 * @param {object} p player (entities/player.js)
 * @param {{landT: number, hurtT: number, soreT?: number, duckT?: number}} s view state
 * @returns {string}
 */
export function lukeClip(p, s) {
  const st = p.fsm.state, moving = Math.abs(p.body.vx) > 12;
  if (p.koT > 0) return 'splat'; // down a whole screen
  if (p.quarters <= 0) return 'ko';
  if (p.floorT > 0 && (st === 'ground' || st === 'ramp')) return p.floorT > GET_UP ? 'floored' : 'getup'; // knocked on his back
  if (p.clung && !p.riding && st !== 'climb') return 'shake'; // a raccoon on his back
  if (s.duckT > 0 && !p.carry && !p.riding && st !== 'climb') return 'duck'; // an acorn off the hard hat
  if (s.hurtT > 0) return 'hurt';
  const lumber = p.carry && LUMBER.has(p.carry.kind);
  if (p.riding) return lumber ? 'carry_idle' : 'balance'; // M11 hauling: the plank stays on his shoulder (Mike)
  if (st === 'climb') return 'climb';
  if (st === 'pole') return 'climb'; // M18: hugging the fire pole
  if (st === 'lift') return lumber ? 'carry_idle' : 'idle'; // M18: riding the elevator
  if (st === 'zip') return 'zip'; // M16: hanging from the zip trolley
  if (lumber && (st === 'air' || st === 'fall' || s.landT > 0)) return 'carry_idle'; // keep the beam on his shoulder
  if (st === 'air') return 'jump';
  if (st === 'fall') return p.airTop != null && p.body.y + p.body.h - p.airTop > p.T.fall.safeDrop ? 'plunge' : 'fall'; // arms and legs going: this will hurt
  if (p.cranking) return p.cranking.chain ? 'pull' : 'crank'; // M19: hand over hand on the chain
  if (p.action?.type === 'pull') return 'pull';
  if (p.action?.type === 'saw' || p.repairing?.prune) return 'saw';
  if (p.action?.type === 'build' || p.repairing) return 'hammer';
  if (p.action || p.bracing) return 'interact'; // braced: both hands on the rope
  if ((p.swingT ?? 0) > 0) return p.swingPlank ? 'interact' : 'hammer'; // plank thwack: arms out, the plank is drawn on top
  if (s.landT > 0) return 'land';
  if (s.soreT > 0 && !moving && !p.carry) return 'sore'; // shaking a burnt hand
  if (lumber) return moving ? 'carry_run' : 'carry_idle'; // the beam is drawn behind him, at the pose's grip
  return moving ? 'run' : 'idle';
}

const TUCK = 150, SLIDE = 14; // px/s on the zip line below which he tucks his knees; how fast the picture moves over to a prop (share per s)

/**
 * @param {ReturnType<import('../engine.js').createAtlas>} atlas @param {object} [sim] for its hurt events
 */
export function createLukeView(atlas, sim = null) {
  const anim = createAnimator(atlas, 'idle'), hands = createHands(sim);
  const s = { landT: 0, hurtT: 0, duckT: 0, soreT: 0, prevState: 'ground', prevIFrames: 0, slide: 0 };
  sim?.events?.on('acorn', ({ hat }) => { if (hat) s.duckT = 0.35; });
  /** The frame to show: the crank follows the rope and the zip pose his speed, the rest play by the clock. */
  const pose = (p) => {
    if (anim.name === 'crank' && p.cranking) return atlas.anim('crank').frames[crankTurn(p.cranking, p.T)] ?? anim.frame();
    if (anim.name === 'zip' && p.zip) return atlas.anim('zip').frames[Math.abs(p.zip.v) < TUCK ? 1 : 0] ?? anim.frame();
    return anim.frame();
  };
  return {
    anim, hands,
    /** Advance one rendered step. @returns {string[]} frame events, for example 'step' */
    update(p, dt, T) {
      const st = p.fsm.state;
      if ((s.prevState === 'fall' || s.prevState === 'air') && (st === 'ground' || st === 'ramp')) s.landT = 0.16;
      if (p.iFrames > s.prevIFrames + 0.01) s.hurtT = 0.25;
      s.prevState = st; s.prevIFrames = p.iFrames;
      s.landT = Math.max(0, s.landT - dt); s.duckT = Math.max(0, s.duckT - dt); s.hurtT = Math.max(0, s.hurtT - dt);
      hands.update(dt); s.soreT = hands.sore;
      const clip = lukeClip(p, s);
      anim.play(clip, clip === 'hurt' && s.hurtT > 0.24);
      const run = T?.runSpeed ?? 200;
      if (clip === 'run' || clip === 'carry_run') anim.speed = Math.max(0.5, Math.min(1.6, Math.abs(p.body.vx) / run));
      else if (clip === 'climb') anim.speed = Math.abs(p.body.vy) > 5 ? 1 : 0;
      else anim.speed = 1;
      const events = anim.update(dt), [to] = p.zip ? [0] : standAt(p, pose(p), p.body.x + p.body.w / 2, p.body.y + p.body.h);
      s.slide += (to - s.slide) * Math.min(1, SLIDE * dt);
      return events;
    },
    /** The missing-gloves sign over his head (UI layer). */
    drawCallout(ctx, p, view, kit) { hands.callout(ctx, kit, p.T, p.body.x + p.body.w / 2 - view.x, p.body.y - view.y); },
    /** Draw at the interpolated feet position. */
    draw(ctx, p, view, alpha, kit) {
      const [x, y] = lerpPos(p.body, alpha);
      const down = p.koT > 0 || p.floorT > 0;
      if (p.iFrames > 0 && !down && !p.clung && Math.floor(p.iFrames * 12) % 2 === 0) return; // hurt flicker
      const lift = p.riding ? DECK_Y : 0, f = pose(p), dir = p.facing < 0 ? -1 : 1, wx = x + p.body.w / 2, wy = y + p.body.h;
      const [mx, my] = p.zip ? standAt(p, f, wx, wy) : [s.slide, 0], fx = wx + mx - view.x, fy = wy + my - view.y;
      const at = (q, dflt) => { const [ax, ay] = f[q] ?? dflt; return [fx + ax * dir, fy - lift + 1 + ay]; };
      const show = showClip(p);
      if (show && kit.show) { drawShow(ctx, kit, p, show, hands, fx, fy); return; } // M19: at the drums
      if (p.riding) stand(ctx, kit.sprites.board, fx, fy + 1);
      drawPropsBehind(ctx, kit, p, f, fx, fy + 1, view);
      if (p.carry && LUMBER.has(p.carry.kind) && !((p.swingT ?? 0) > 0) && p.action?.type !== 'saw') { // on his shoulder, behind head and hands
        const img = kit.items[p.carry.kind], [gx, gy] = at('grip', [0, -54]);
        if (anim.name === 'hammer') stand(ctx, img, fx + 30 * dir, fy + 1); // laid down where he nails it
        else stand(ctx, img, gx + 6 * dir, gy + imgH(img) / 2);
      }
      drawFrame(ctx, atlas, f, fx, fy - lift + 1, p.facing < 0);
      hands.draw(ctx, atlas, kit.hands, p, f, fx, fy - lift + 1, p.facing < 0);
      drawPropsFront(ctx, p, f, fx, fy + 1, view);
      const [hx, hy] = at('head', [0, -73]);
      if (p.armor?.hat && anim.name === 'splat') stand(ctx, kit.sprites.hat, fx + 44 * dir, fy + 1, p.facing < 0); // knocked off, beside him
      else if (p.armor?.hat) stand(ctx, kit.sprites.hat, hx + 2 * dir, hy + 8, p.facing < 0);
      if (p.carry && !LUMBER.has(p.carry.kind)) drawCarried(ctx, kit, p.carry.kind, hx, hy - (p.armor?.hat ? 7 : 1));
      if (p.swingPlank && (p.swingT ?? 0) > 0 && kit.items.plank) drawPlankSwing(ctx, p, kit.items.plank, fx, fy);
    },
  };
}
const DECK_Y = 9; // px: the board's deck above the ground line its wheel rolls on

/** Swung plank: rotates from over the shoulder to straight out in front across swing.plankTime, then is held out for the cooldown. */
function drawPlankSwing(ctx, p, img, fx, fy) {
  const S = p.T.swing, u = Math.max(0, Math.min(1, 1 - (p.swingT - S.cooldown) / S.plankTime));
  const e = 1 - (1 - u) * (1 - u), a = -2.0 + 2.25 * e; // radians: from up and behind to slightly below level
  ctx.save();
  ctx.translate(Math.round(fx + p.facing * 6), Math.round(fy - 45));
  if (p.facing < 0) ctx.scale(-1, 1);
  if (u > 0.3 && u < 1) { // whoosh arc
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, imgW(img) - 4, -1.6, a, false); ctx.stroke(); ctx.lineWidth = 1;
  }
  ctx.rotate(a);
  ctx.drawImage(img, 0, -imgH(img) / 2, imgW(img), imgH(img));
  ctx.restore();
}
