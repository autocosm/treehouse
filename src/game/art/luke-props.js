// What Luke works with, drawn to fit the pose he is in: the windlass on a hoist's post and its crank
// arm in his fists, the generator's starter cord, the beam under his saw, the zip trolley over his
// hands. Also where he has to stand for each (his body stays put; the picture eases over). Every
// frame of those clips carries a `hand` anchor (px from the feet), so the prop meets the hand.
// Milestone: Luke's new actions (Mike, 2026-12-23).

import { blit, stand, imgH, lineY } from '../engine.js';
import { cord, box } from './draw-lines.js';

const HUB = [13, 46];      // px: the windlass's axle from Luke's feet when his hands go round it
const CORD_AT = [16, 27];  // px: the starter grip on the generator, from its middle and up from the ground
const PULL_FROM = 36, SAW_FROM = 38, SAW_TOP = 28; // px: how far he stands from the generator and the sawhorse; the lumber's top under his flat hand
const TROLLEY_EYE = 11;    // px: the trolley's eye under the rope, where his bar hangs

/** The axle of a hoist's windlass, world px. @param {{x: number, top: number}} c @param {object} T tunables */
export const crankHub = (c, T) => ({ x: c.x - T.pulley.crankX, y: c.top - HUB[1] });

/** Which quarter of a turn the crank is at: it follows the rope, so it stops when the load does. */
export const crankTurn = (c, T) => Math.floor(((c.ground - c.y) / T.pulley.crankTravel) * 4) & 3;

/**
 * Where the picture of Luke belongs for what he is doing, as an offset from his feet (world px).
 * @param {object} p player @param {{hand?: [number, number]}} f his frame @param {number} fx @param {number} fy his feet
 * @returns {[number, number]}
 */
export function standAt(p, f, fx, fy) {
  const d = p.facing < 0 ? -1 : 1, a = p.action;
  if (p.zip && p.sim?.zip && f.hand) { const L = p.sim.zip.line; return [p.zip.x - f.hand[0] * d - fx, (lineY(L, p.zip.x) ?? L.y1) + TROLLEY_EYE - f.hand[1] - fy]; }
  if (p.cranking && !p.cranking.chain) return [crankHub(p.cranking, p.T).x - HUB[0] * d - fx, 0];
  if (a?.type === 'pull' && a.target) return [a.target.x - PULL_FROM * d - fx, 0];
  if (a?.type === 'saw' && a.target) return [a.target.x + 30 - SAW_FROM * d - fx, 0];
  return [0, 0];
}

/** The windlass: a drum and ratchet on the hoist's post, its rope up to the wheel, and the crank hanging down when nobody winds it. */
export function drawWindlass(ctx, kit, c, view, T, busy) {
  const hub = crankHub(c, T), x = Math.round(hub.x - view.x), y = Math.round(hub.y - view.y), top = Math.round(c.top - view.y);
  if (c.tackle) blit(ctx, kit.timber(9, HUB[1] + 14, 1), x - 5, top - HUB[1] - 13); // the crate's hoist has a post already
  cord(ctx, [[x + 4, y - 2], [c.x - view.x - 4, top - 54]], 1.5, '#cfae74', '#4a3318');
  box(ctx, x - 8, y - 6, 16, 12, '#8a5c34');
  ctx.fillStyle = '#cfae74'; for (let k = -5; k < 6; k += 3) ctx.fillRect(x + k, y - 5, 2, 10); // the rope on the drum
  disc(ctx, x, y, 5, '#1c1a20'); disc(ctx, x, y, 4, '#8a96a4'); disc(ctx, x, y, 1.5, '#d6dde6');
  if (!busy) crank(ctx, x, y, x + 2, y + 15);
}

function disc(ctx, x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
/** The crank: a steel arm from the axle to its wooden grip. */
function crank(ctx, x, y, gx, gy) { cord(ctx, [[x, y], [gx, gy]], 2.5, '#9aa6b4', '#1c1a20'); box(ctx, gx - 4, gy - 1.5, 8, 3, '#5a3a20'); }

/** Props behind his hands. (x, y) is where his feet are drawn, screen px. */
export function drawPropsBehind(ctx, kit, p, f, x, y, view) {
  const d = p.facing < 0 ? -1 : 1, a = p.action, hand = f.hand && [x + f.hand[0] * d, y + f.hand[1]];
  if (!hand) return;
  if (p.cranking?.chain) cord(ctx, [[hand[0], hand[1] - 44], hand, [hand[0] - 2 * d, hand[1] + 26]], 1.5, '#8a94a0', '#1c1a20'); // M19: the hand chain
  else if (p.cranking) { const h = crankHub(p.cranking, p.T); crank(ctx, h.x - view.x, h.y - view.y, hand[0], hand[1]); }
  else if (a?.type === 'saw' && a.target && p.carry) { const img = kit.items[p.carry.kind]; if (img) stand(ctx, img, a.target.x + 30 - view.x, a.target.y - SAW_TOP + imgH(img) - view.y); }
}

/** Over him: the starter cord, from the generator to his fist, slack before the pull and tight in it. */
export function drawPropsFront(ctx, p, f, x, y, view) {
  const d = p.facing < 0 ? -1 : 1, a = p.action;
  if (a?.type !== 'pull' || !a.target || !f.hand) return;
  cord(ctx, [[a.target.x - CORD_AT[0] * d - view.x, a.target.y - CORD_AT[1] - view.y], [x + f.hand[0] * d, y + f.hand[1]]], 1, '#f6f0de', '#2a2226');
}
