// Level 3 drawing: the shed, the generator (shakes while it runs), cable runs (along the bridge's
// live deck), the breaker box (lever and trip light), the work lamp with its glow, the mini fridge,
// sparking frays, the squirrel and its acorns. With a baked kit (bake-power.js) it blits sprites;
// without one (greybox) it draws boxes. Render-side only. Milestone: Level 3.

import { blit } from '../engine.js';
import { fraySpots } from '../systems/power.js';
import { drawAcorns } from '../entities/squirrel.js';

const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);

/** Back layer: the shed. */
export function drawShed(ctx, kit, world, view) {
  for (const id of world.query('deco')) {
    const d = world.get(id, 'deco');
    if (d.type !== 'shed') continue;
    if (kit) { const img = kit.shed(d.w, d.h); blit(ctx, img, X(d.x - 8, view), Y(d.y - img.height + 1, view)); continue; }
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
    ctx.strokeStyle = '#1e1418'; ctx.lineWidth = 3; line(ctx, pts, view);
    ctx.strokeStyle = P.energized ? '#f0a040' : '#b06a2a'; ctx.lineWidth = 1; line(ctx, pts, view);
  }
  ctx.lineWidth = 1;
  if (kit) blit(ctx, kit.sprites.generator, X(g.x - 26, view) + shake, Y(g.y - 35, view));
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
    if (d.kind === 'lamp') drawLamp(ctx, kit, d, P.live, view, t);
    else if (d.kind === 'fridge') {
      if (kit) blit(ctx, kit.sprites.fridgeBox, X(d.x - 14, view), Y(d.y - 35, view) + (P.surge > 0 ? Math.floor(t * 20) % 2 : 0));
      else { ctx.fillStyle = '#e8ecf0'; ctx.fillRect(X(d.x - 13, view), Y(d.y - 34, view), 26, 34); }
      if (P.live) { ctx.fillStyle = '#8fe08a'; ctx.fillRect(X(d.x + 8, view), Y(d.y - 30, view), 2, 2); }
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
  if (kit) blit(ctx, kit.sprites.breakerBox, x, y); else { ctx.fillStyle = '#9aa0a8'; ctx.fillRect(x, y, 20, 26); }
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(x + 16, y + 6, 3, 10);
  ctx.fillStyle = P.on && !P.tripped ? '#e8e4dc' : '#c04030'; ctx.fillRect(x + 15, P.on && !P.tripped ? y + 5 : y + 12, 5, 3); // main lever up = on
  const lit = P.tripped ? (Math.floor(t * 4) % 2 ? '#ff4a3a' : '#601a14') : P.live ? '#8fe08a' : '#3a3a40';
  ctx.fillStyle = lit; ctx.fillRect(x + 4, y + 21, 3, 2);
}

function drawLamp(ctx, kit, d, live, view, t) {
  if (d.wire) { ctx.strokeStyle = '#1e1418'; ctx.lineWidth = 1; line(ctx, d.wire.map(([x, y]) => [x, y]), view); }
  const x = X(d.x, view), y = Y(d.y - 44, view);
  if (live) { // warm cone and halo (the lighting pass adds the real light)
    const flick = 0.85 + 0.15 * Math.sin(t * 17);
    ctx.fillStyle = `rgba(255,230,150,${(0.18 * flick).toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(x - 6, y + 14); ctx.lineTo(x + 6, y + 14); ctx.lineTo(x + 34, y + 44); ctx.lineTo(x - 34, y + 44); ctx.closePath(); ctx.fill();
  }
  if (kit) blit(ctx, kit.sprites.lampHung, x - 9, y); else { ctx.fillStyle = '#c0c8d0'; ctx.fillRect(x - 7, y + 4, 14, 8); }
  ctx.fillStyle = live ? '#fff8d0' : '#6a6a60'; ctx.fillRect(x - 3, y + 13, 6, 2);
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
    const img = st === 'zapped' ? kit.squirrel('zapped', 0) : c.chewing ? kit.squirrel('busy', Math.floor(t * 8) % 2)
      : Math.abs(c.body.vx) > 5 ? kit.squirrel('walk', Math.floor(t * 14) % 4) : kit.squirrel('idle', 0);
    blit(ctx, img, X(c.body.x + c.body.w / 2 - 12, view), Y(c.body.y + c.body.h - 21, view), c.face > 0);
  }
  drawAcorns(ctx, sim, view);
}
