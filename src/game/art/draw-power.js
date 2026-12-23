// Level 4 drawing: the shed, the generator (shakes while it runs), cable runs (along the bridge's
// live deck), the breaker box (lever and trip light), the work lamp with its glow, the mini fridge,
// sparking frays, the squirrel and its acorns. With the art kit it draws the sheet's sprites;
// without one (greybox) it draws boxes. Render-side only. Milestone: Level 4.

import { stand } from '../engine.js';
import { frameAt } from './sprites.js';
import { drawFoe } from './foe-alerts.js';
import { box, cord } from './draw-lines.js';
import { fraySpots } from '../systems/power.js';

const THROW = 0.16; // s the throwing frame shows after an acorn leaves
const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);

/** Back layer: the shed. */
export function drawShed(ctx, kit, world, view) {
  for (const id of world.query('deco')) {
    const d = world.get(id, 'deco');
    if (d.type !== 'shed') continue;
    if (kit) { stand(ctx, kit.shed, X(d.x + d.w / 2, view), Y(d.y + 1, view)); continue; }
    ctx.fillStyle = '#8a5a3a'; ctx.fillRect(X(d.x, view), Y(d.y - d.h, view), d.w, d.h);
    ctx.fillStyle = '#5a4a52'; ctx.fillRect(X(d.x - 8, view), Y(d.y - d.h - 10, view), d.w + 16, 12);
    ctx.fillStyle = '#1a1210'; ctx.fillRect(X(d.x + 18, view), Y(d.y - d.h + 30, view), 40, d.h - 30);
  }
}

/** Cable polyline points in world px ("bridge" expands to the live bridge deck). */
export function cablePoints(sim, run) {
  const out = [];
  for (const q of run.pts) {
    if (q === 'bridge') { for (const c of [...(sim.bridge?.chain.points ?? [])].reverse()) out.push([c.x, c.y - 2]); continue; }
    out.push(q);
  }
  return out;
}

/** Additions layer: cable runs, generator, breaker, lamp, fridge, frays. */
export function drawPower(ctx, kit, sim, view, t) {
  const P = sim.power;
  if (!P?.gen) return;
  const g = P.gen, shake = g.running ? (Math.floor(t * 30) % 2) : 0;
  for (const r of Object.values(P.runs)) {
    const pts = cablePoints(sim, r);
    cord(ctx, pts.map(([x, y]) => [x - view.x, y - view.y]), 2, P.energized ? '#f0902a' : '#a85a20', '#241410');
  }
  ctx.lineWidth = 1;
  if (kit) stand(ctx, kit.sprites.generator, X(g.x, view) + shake, Y(g.y + 1, view));
  else { ctx.fillStyle = '#c8402a'; ctx.fillRect(X(g.x - 24, view) + shake, Y(g.y - 32, view), 48, 32); }
  if (g.running) { // exhaust puffs
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.8 + i / 3) % 1;
      ctx.fillStyle = `rgba(200,200,210,${(0.5 * (1 - u)).toFixed(2)})`;
      ctx.fillRect(X(g.x + 22 + u * 10, view), Y(g.y - 24 - u * 30, view), 3 + u * 4, 3 + u * 4);
    }
  }
  if (P.breaker) drawBreaker(ctx, kit, P, view, t);
  for (const d of P.devices) {
    if (d.kind === 'lamp') drawLamp(ctx, kit, d, P.live || P.backup, view, t); // M17: or on the battery bank
    else if (d.kind === 'loftLight') drawBulb(ctx, d, P.live, view); // M19
    else if (d.kind === 'fridge') {
      if (kit) stand(ctx, kit.sprites.fridge, X(d.x, view), Y(d.y + 1, view) + (P.surge > 0 ? Math.floor(t * 20) % 2 : 0));
      else { ctx.fillStyle = '#e8ecf0'; ctx.fillRect(X(d.x - 13, view), Y(d.y - 34, view), 26, 34); }
      if (P.live) { ctx.fillStyle = '#8fe08a'; ctx.fillRect(X(d.x + 9, view), Y(d.y - 36, view), 2, 2); }
    }
  }
  drawFrays(ctx, sim, view, t);
}

function line(ctx, pts, view) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x, view) + 0.5, Y(y, view) + 0.5) : ctx.moveTo(X(x, view) + 0.5, Y(y, view) + 0.5)));
  ctx.stroke();
}

function drawBreaker(ctx, kit, P, view, t) {
  const b = P.breaker, x = X(b.x - 10, view), y = Y(b.y - 40, view);
  if (kit) stand(ctx, kit.sprites.breaker, x + 9, y + 28); else { ctx.fillStyle = '#9aa0a8'; ctx.fillRect(x, y, 20, 26); }
  const on = P.on && !P.tripped;
  box(ctx, x + 17, y + 6, 3, 11, '#2a2a30'); box(ctx, x + 16, on ? y + 6 : y + 13, 5, 3, on ? '#e8e4dc' : '#d04a34'); // main lever up = on
  const lit = P.tripped ? (Math.floor(t * 4) % 2 ? '#ff4a3a' : '#601a14') : P.live ? '#8fe08a' : '#3a3a40';
  box(ctx, x + 3, y + 21, 4, 3, lit);
}

function drawLamp(ctx, kit, d, live, view, t) {
  if (d.wire) { ctx.strokeStyle = '#1e1418'; ctx.lineWidth = 1; line(ctx, d.wire.map(([x, y]) => [x, y]), view); }
  const x = X(d.x, view), y = Y(d.y - 44, view);
  if (live) { // warm cone and halo (the lighting pass adds the real light)
    const flick = 0.85 + 0.15 * Math.sin(t * 17);
    ctx.fillStyle = `rgba(255,230,150,${(0.18 * flick).toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(x - 6, y + 14); ctx.lineTo(x + 6, y + 14); ctx.lineTo(x + 34, y + 44); ctx.lineTo(x - 34, y + 44); ctx.closePath(); ctx.fill();
  }
  if (kit) stand(ctx, kit.sprites.lamp, x, y + 17); else { ctx.fillStyle = '#c0c8d0'; ctx.fillRect(x - 7, y + 4, 14, 8); }
  ctx.fillStyle = live ? '#fff8d0' : '#6a6a60'; ctx.fillRect(x - 3, y + 13, 6, 2);
}

/** M19: the drum loft's shaded bulb on its wire. */
function drawBulb(ctx, d, live, view) {
  if (d.wire) cord(ctx, [...d.wire, [d.x, d.y - 8]].map(([x, y]) => [x - view.x, y - view.y]), 1, '#e08a2a', '#241410');
  const x = X(d.x, view), y = Y(d.y, view);
  if (live) { ctx.fillStyle = 'rgba(255,230,150,0.16)'; ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y); ctx.lineTo(x + 52, y + 80); ctx.lineTo(x - 52, y + 80); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#1c1a20'; ctx.beginPath(); ctx.moveTo(x - 4, y - 9); ctx.lineTo(x + 4, y - 9); ctx.lineTo(x + 12, y + 1); ctx.lineTo(x - 12, y + 1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3f8f62'; ctx.beginPath(); ctx.moveTo(x - 3, y - 8); ctx.lineTo(x + 3, y - 8); ctx.lineTo(x + 10, y); ctx.lineTo(x - 10, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = live ? '#fff8d0' : '#6a6a60'; ctx.fillRect(x - 3, y, 6, 3);
}

/** Frayed runs: sparks while energized, bare copper otherwise. */
export function drawFrays(ctx, sim, view, t) {
  for (const s of fraySpots(sim)) {
    const x = X(s.x, view), y = Y(s.y, view) - 6;
    ctx.fillStyle = '#d08040'; ctx.fillRect(x - 3, y, 6, 2);
    if (!sim.power.energized) continue;
    const k = Math.floor(t * 20 + s.x);
    ctx.fillStyle = k % 3 ? '#fff080' : '#80e0ff';
    for (let i = 0; i < 4; i++) { const a = (k * 1.7 + i * 1.6) % 6.28; ctx.fillRect(x + Math.round(Math.cos(a) * (4 + (k + i) % 5)), y - 2 + Math.round(Math.sin(a) * (3 + (k + i) % 4)), 1 + (i % 2), 1); }
  }
}

/** Squirrels on their frames (walk, chew, idle, zapped), and acorns. */
export function drawSquirrelsArt(ctx, kit, sim, view, t) {
  for (const id of sim.world.query('squirrel')) {
    const c = sim.world.get(id, 'squirrel'), st = c.fsm.state;
    if (st === 'hidden') continue;
    const S = kit.squirrel, f = frameAt(S, st === 'zapped' ? 'zapped' : c.thrownAt != null && sim.t - c.thrownAt < THROW ? 'throw' : st === 'aim' ? 'aim' : c.chewing ? 'busy' : Math.abs(c.body.vx) > 5 ? 'walk' : 'idle', t);
    drawFoe(ctx, sim, S, f, c, c.body.x + c.body.w / 2 - view.x, c.body.y + c.body.h - view.y + 1, c.face > 0, st === 'thwacked');
  }
}
