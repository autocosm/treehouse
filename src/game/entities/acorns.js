// Acorns: the ones squirrels throw and the ones that come down in a shower from an oak. A level object
// acornSpot {x, y, w, count, every} hangs a laden twig at (x, y): when Luke stops or passes under it,
// it shakes for a moment, then drops `count` acorns across w px, and grows back after `every` s. The
// spots sit where Luke has to slow down: under stair ends, ladder feet and the sockets he builds at.
// On the head the hard hat takes the worst of it (and he keeps his grip); from the side it does nothing.
// A swing bats away acorns in reach. Feel values: tunables.acorn. Debug view: spots, their state and
// each acorn. Milestone: Level 4 (one straight drop); showers and throws, Mike 2026-12-23.

import { FLAG, blitPart, imgW, imgH } from '../engine.js';
import { hurt } from '../systems/damage.js';

const DOWN = 24; // tiles looked down for the floor under a twig
const GONE = 0.35; // s a batted acorn is still drawn past the ground check

/** @param {object} sim @param {{x: number, y: number, w?: number, count?: number, every?: number}} def */
export function spawnAcornSpot(sim, def) {
  const s = { x: def.x, y: def.y, w: def.w ?? 80, count: def.count ?? 5, every: def.every ?? sim.T.acorn.every, state: 'ready', t: 0, left: 0 };
  sim.acornSpots.push(s);
  return s;
}

/** Acorns in the air and the laden twigs. Call once per sim, before the level's objects spawn. */
export function createAcorns(sim) {
  sim.acorns = []; sim.acornSpots = [];
  sim.events.on('swing', (s) => {
    for (const a of sim.acorns) {
      const dx = a.x - s.x;
      if (a.batted || Math.sign(dx) !== s.facing || Math.abs(dx) > s.reach || Math.abs(a.y - (s.y - 40)) > sim.T.acorn.batHeight) continue;
      a.batted = GONE; a.vx = s.facing * sim.T.acorn.batSpeed; a.vy = -sim.T.acorn.batSpeed * 0.6;
      sim.events.emit('acornBat', { x: a.x, y: a.y });
    }
  });
}

/** Throw one from (x, y) so that it lands on (tx, ty). */
export function throwAcorn(sim, x, y, tx, ty) {
  const A = sim.T.acorn, t = Math.max(A.minFlight, Math.min(A.maxFlight, Math.hypot(tx - x, ty - y) / A.speed));
  sim.acorns.push({ x, y, vx: (tx - x) / t, vy: (ty - y) / t - 0.5 * A.gravity * t, spin: 0 });
}

/** World y of the first floor under a twig: a deck once he has built one there, else the ground. */
function floorUnder(map, s) {
  const ts = map.tileSize, tx = Math.floor(s.x / ts), t0 = Math.floor(s.y / ts) + 1;
  for (let ty = t0; ty < t0 + DOWN; ty++) if (map.flagsAt(tx, ty) & (FLAG.SOLID | FLAG.ONEWAY)) return ty * ts;
  return s.y + DOWN * ts;
}

function updateSpot(sim, s, dt) {
  const A = sim.T.acorn, p = sim.player, fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
  s.t += dt; s.floor = floorUnder(sim.level.map, s);
  if (s.state === 'ready') {
    const under = Math.abs(fx - s.x) <= s.w / 2 + A.margin && fy > s.y + 40 && fy <= s.floor + 10;
    if (under && !sim.complete && !sim.sleep) { s.state = 'shake'; s.t = 0; sim.events.emit('rustle', { x: s.x, y: s.y }); }
  } else if (s.state === 'shake') {
    if (s.t >= A.warn) { s.state = 'drop'; s.t = A.gap; s.left = s.count; }
  } else if (s.state === 'drop') {
    if (s.t < A.gap) return;
    s.t = 0; s.left--;
    sim.acorns.push({ x: s.x + (sim.rng.next() - 0.5) * s.w, y: s.y + 6, vx: 0, vy: 0, spin: 0, fell: true });
    if (s.left <= 0) s.state = 'bare';
  } else if (s.t >= s.every) { s.state = 'ready'; s.t = 0; }
}

/** One acorn against Luke. @returns {boolean} it hit him */
function strike(sim, a) {
  const p = sim.player, b = p.body, A = sim.T.acorn;
  if (a.batted || a.x < b.x - 3 || a.x > b.x + b.w + 3 || a.y < b.y - 2 || a.y > b.y + b.h) return false;
  const head = a.y <= b.y + 18 && a.vy > Math.abs(a.vx), hat = p.armor.hat && head;
  const hit = hurt(sim, sim.T.damage.acorn, head ? 'acorn' : 'acornSide', a.x, { knock: A.knock, hold: hat || p.fsm.state === 'climb' }); // too small to knock him off a ladder
  if (hit && hat) sim.events.emit('word', { word: 'clonk', x: a.x, y: b.y });
  sim.events.emit('acorn', { x: a.x, y: a.y, hat: !!hat });
  return true;
}

export const acornSystem = {
  name: 'acorns',
  update(sim, dt) {
    const T = sim.T, map = sim.level.map, ts = map.tileSize;
    for (const s of sim.acornSpots) updateSpot(sim, s, dt);
    sim.acorns = sim.acorns.filter((a) => {
      a.vy = Math.min(T.maxFallSpeed, a.vy + T.acorn.gravity * dt);
      a.x += a.vx * dt; a.y += a.vy * dt; a.spin += dt * 7;
      if (a.batted) return (a.batted -= dt) > 0;
      if (strike(sim, a)) return false;
      return !(map.flagsAt(Math.floor(a.x / ts), Math.floor(a.y / ts)) & (a.fell ? FLAG.SOLID | FLAG.ONEWAY : FLAG.SOLID)) && a.y < sim.level.bounds.h;
    });
  },
};

/** Acorns and twigs, with or without the art kit. @param {Record<string, HTMLCanvasElement>|null} pics kit.icons */
export function drawAcorns(ctx, sim, view, pics = null) {
  const put = (img, x, y, turn, k = 1) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(k, k);
    blitPart(ctx, img, 0, 0, imgW(img), imgH(img), -imgW(img) / 2, -imgH(img) / 2); ctx.restore();
  };
  for (const s of sim.acornSpots) {
    const x = s.x - view.x, y = s.y - view.y, grown = s.state === 'bare' ? Math.max(0, 1 - (s.every - s.t) / 2) : 1;
    if (grown <= 0 || x < -60 || x > 700 || y < -40 || y > 400) continue;
    const shake = s.state === 'shake' || s.state === 'drop' ? Math.sin(sim.t * 55) : 0;
    for (const [dx, dy, tilt] of [[-0.32, -5, 0.2], [0, 2, 0], [0.32, -4, -0.2]]) {
      const px = x + dx * s.w + shake * 1.5, py = y + dy;
      if (pics) put(pics.acorns, px, py, tilt + shake * 0.12, grown);
      else { ctx.fillStyle = '#4a7a2a'; ctx.fillRect(px - 8, py - 8, 16, 8); ctx.fillStyle = '#8a5a2a'; ctx.fillRect(px - 4, py, 8, 6); }
    }
  }
  for (const a of sim.acorns) {
    const x = a.x - view.x, y = a.y - view.y;
    if (pics) put(pics.acorn, x, y, a.spin); else { ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x - 4, y - 4, 8, 8); }
  }
}

/** Debug: a box over the ground each spot covers, its state, and every acorn in the air. */
export function debugAcorns(sim, overlay) {
  if (!sim.acornSpots.length && !sim.acorns.length) return;
  overlay.section('ACORNS');
  sim.acornSpots.forEach((s, i) => {
    overlay.value(`spot ${i + 1}`, `${s.state}${s.state === 'bare' ? ` ${(s.every - s.t).toFixed(0)}s` : ''}`);
    overlay.box(s.x - s.w / 2 - sim.T.acorn.margin, s.y, s.w + sim.T.acorn.margin * 2, (s.floor ?? s.y + 60) - s.y, s.state === 'ready' ? '#c84' : s.state === 'bare' ? '#777' : '#f44');
    overlay.label(s.x - 16, s.y - 12, `acorns ${s.state}`);
  });
  overlay.value('in the air', sim.acorns.length);
  for (const a of sim.acorns) overlay.box(a.x - 4, a.y - 4, 8, 8, '#f80');
}
