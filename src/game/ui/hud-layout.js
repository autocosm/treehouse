// Greybox HUD in the concept-art layout: objective panel top-left, carrying panel bottom-centre only
// while carrying, supplies only near a toolbox or socket, a stamina ring beside Luke under
// `ui.ringBelow`, "!!" when haste is critical, a build/cut progress bar, and floating one-liners.
// Canvas system font until the pixel font and HUD widgets land (M6). Milestone: M3.

import { objectiveLines } from '../systems/objectives.js';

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

  // supplies (only near a toolbox or socket)
  if (p.nearSupplies) {
    ctx.fillStyle = 'rgba(18,14,22,0.72)'; ctx.fillRect(6, 330, 92, 24);
    ctx.fillStyle = '#e8e0d0'; ctx.fillText(`nails ${p.inv.nails}/${T.supplies.nailsMax}`, 11, 336);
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

  if (sim.complete) {
    ctx.fillStyle = 'rgba(18,14,22,0.8)'; ctx.fillRect(170, 140, 300, 60);
    ctx.fillStyle = '#8fe08a'; ctx.textAlign = 'center';
    ctx.fillText(sim.strings.get(`${sim.level.def.id}.complete`), 320, 152);
    ctx.fillStyle = '#e8e0d0'; ctx.fillText(sim.beatLine ?? '', 320, 172);
  }
  ctx.restore();
}
