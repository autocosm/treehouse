// Greybox HUD in the concept-art layout: objective panel top-left, carrying panel bottom-centre only
// while carrying, supplies only near a toolbox or socket, a stamina ring beside Luke under
// `ui.ringBelow`, "!!" when haste is critical, a build/cut progress bar, floating one-liners; M4 adds
// the clock beside the objective, integrity top-right, hearts and lives bottom-left, and weak-spot
// arrows at the screen edge.
// Canvas system font until the pixel font and HUD widgets land (M6). Milestone: M3.

import { targetsFor } from '../entities/socket.js';
import { objectiveLines } from '../systems/objectives.js';
import { weakSpots } from '../systems/structure.js';
import { clockLabel } from '../systems/clock.js';
import { bandOf } from '../values.js';

/** @param {CanvasRenderingContext2D} ctx */
export function drawHud(ctx, sim, view) {
  const p = sim.player, T = sim.T;
  ctx.save();
  ctx.font = '8px monospace'; ctx.textBaseline = 'top';

  // objective panel (top-left)
  const lines = objectiveLines(sim);
  const panelW = 210;
  ctx.fillStyle = 'rgba(18,14,22,0.72)'; ctx.fillRect(6, 6, panelW, 12 + lines.length * 11);
  lines.forEach((l, i) => {
    const pr = l.progress && !l.done ? ` (${l.progress.filled}/${l.progress.required})` : '';
    ctx.fillStyle = l.done ? '#8fe08a' : l.extra ? '#b8b0c8' : '#ffffff';
    ctx.fillText(`${l.done ? '✓' : l.extra ? '·' : '▸'} ${l.text}${pr}`, 11, 11 + i * 11);
  });

  // clock beside the objective
  ctx.fillStyle = 'rgba(18,14,22,0.72)'; ctx.fillRect(panelW + 10, 6, 58, 16);
  ctx.fillStyle = '#e8e0d0'; ctx.fillText(clockLabel(sim.clock.t), panelW + 15, 10);

  // integrity (top-right): the weakest built piece
  let worst = null;
  for (const n of sim.structure.nodes()) if (!worst || n.integrity < worst.integrity) worst = n;
  if (worst) {
    ctx.fillStyle = 'rgba(18,14,22,0.72)'; ctx.fillRect(520, 6, 114, 22);
    ctx.fillStyle = '#e8e0d0'; ctx.fillText(`integrity ${bandOf('integrity', worst.integrity)}`, 525, 9);
    ctx.fillStyle = '#2a2236'; ctx.fillRect(525, 20, 104, 4);
    ctx.fillStyle = worst.integrity < T.structure.weakAt ? '#ffb45a' : '#8fe08a'; ctx.fillRect(525, 20, Math.round(104 * worst.integrity), 4);
  }

  // hearts and lives (bottom-left)
  ctx.fillStyle = 'rgba(18,14,22,0.72)'; ctx.fillRect(6, 322, 8 + (p.maxQuarters / 4) * 14, 32);
  for (let i = 0; i < p.maxQuarters / 4; i++) {
    const q = Math.max(0, Math.min(4, p.quarters - i * 4));
    ctx.fillStyle = '#3a2a36'; ctx.fillRect(11 + i * 14, 327, 11, 10);
    ctx.fillStyle = '#e05a6a'; ctx.fillRect(11 + i * 14, 327 + Math.round(10 * (1 - q / 4)), 11, Math.round(10 * q / 4));
  }
  ctx.fillStyle = '#e8e0d0'; ctx.fillText(`x${p.lives}${p.armor.hat ? '  hat' : ''}${p.armor.gloves ? '  gloves' : ''}`, 11, 341);

  // supplies (only near a toolbox, socket or weak spot)
  const spots = weakSpots(sim);
  const nearWeak = spots.some((w) => Math.abs(w.x - (p.body.x + p.body.w / 2)) < 120 && Math.abs(w.y - p.body.y) < 120);
  if (p.nearSupplies || nearWeak) {
    const rope = sim.level.def.supplies?.rope;
    ctx.fillStyle = 'rgba(18,14,22,0.72)'; ctx.fillRect(6, 304, rope ? 150 : 92, 16);
    ctx.fillStyle = '#e8e0d0'; ctx.fillText(`nails ${p.inv.nails}/${T.supplies.nailsMax}${rope ? `  rope ${p.inv.rope}/${T.supplies.ropeMax}` : ''}`, 11, 308);
  }

  // off-screen weak spots: arrows at the screen edge
  for (const w of spots) {
    const sx = w.x - view.x, sy = w.y - view.y;
    if (sx >= 0 && sx <= 640 && sy >= 0 && sy <= 360) continue;
    const ax = Math.max(10, Math.min(630, sx)), ay = Math.max(36, Math.min(300, sy));
    ctx.fillStyle = '#ffb45a';
    ctx.beginPath(); ctx.arc(ax, ay, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2236'; ctx.fillText('!', ax - 2, ay - 4);
  }

  // carrying: off-screen sockets that take the item get a yellow edge arrow
  if (p.carry) for (const s of targetsFor(sim.world, p.carry)) {
    const sx = s.x + s.w / 2 - view.x, sy = s.y - view.y;
    if (sx >= 0 && sx <= 640 && sy >= 0 && sy <= 360) continue;
    const ax = Math.max(10, Math.min(630, sx)), ay = Math.max(36, Math.min(300, sy));
    const a = Math.atan2(sy - ay, sx - ax);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // carrying panel (bottom-centre)
  if (p.carry) {
    const label = `carrying ${p.carry.kind}  ·  weight ${p.carry.weight}`;
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(18,14,22,0.72)'; ctx.fillRect(320 - w / 2, 338, w, 16);
    ctx.fillStyle = '#e8e0d0'; ctx.fillText(label, 326 - w / 2, 342);
  }

  // world-anchored: stamina ring, haste, action progress
  const px = Math.round(p.body.x + p.body.w / 2 - view.x), py = Math.round(p.body.y - view.y);
  if (p.stamina < T.ui.ringBelow || p.exhausted) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px + 22, py + 6, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = p.exhausted ? '#e05a4a' : '#8fe08a';
    ctx.beginPath(); ctx.arc(px + 22, py + 6, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.stamina); ctx.stroke();
  }
  if (p.haste >= T.haste.criticalAt) { ctx.fillStyle = '#ffb45a'; ctx.fillText('!!', px - 20, py - 2); }
  if (p.action) {
    const u = Math.min(1, p.action.t / p.action.dur);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(px - 16, py - 34, 32, 5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(px - 16, py - 34, Math.round(32 * u), 5);
  }
  for (const t of sim.texts) {
    ctx.globalAlpha = Math.min(1, t.t * 2);
    ctx.fillStyle = '#ffffff';
    const w = ctx.measureText(t.text).width;
    ctx.fillText(t.text, Math.round(t.x - view.x - w / 2), Math.round(t.y - view.y - (1.5 - t.t) * 12));
  }
  ctx.globalAlpha = 1;

  if (sim.complete && (sim.completeT = (sim.completeT ?? 0) + 1 / 60) < 7) {
    ctx.fillStyle = 'rgba(18,14,22,0.8)'; ctx.fillRect(170, 140, 300, 60);
    ctx.fillStyle = '#8fe08a'; ctx.textAlign = 'center';
    ctx.fillText(sim.strings.get(`${sim.level.def.id}.complete`), 320, 152);
    ctx.fillStyle = '#e8e0d0'; ctx.fillText(sim.beatLine ?? '', 320, 172);
  }
  ctx.restore();
}
