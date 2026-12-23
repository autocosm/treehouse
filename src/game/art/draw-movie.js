// Level 11 (Pizza and a Movie, M20) drawing: the television on its frame of two beams (the movie, snow without a
// signal, dark without power), the antenna on its pole, the brick oven as it goes up, its smoke, sparks and embers,
// the movie bench with Luke's daughter on it, and the guest's folding chair. With no kit (greybox) the same
// pieces are plain boxes. What stands is read from sim.telly, sim.oven, sim.antenna and sim.bigBench. Milestone: M20.

import { blit, blitPart, stand, imgW, imgH, drawFrame } from '../engine.js';
import { box, cord } from './draw-lines.js';
import { frameAt } from './sprites.js';
import { signal } from '../entities/antenna.js';
import { ovenLit } from '../entities/oven.js';
import { tvPicture } from '../entities/television.js';
import { isGuest } from '../entities/neighbor-yard.js';
import { audienceHere } from '../systems/movie.js';

const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);
const onScreen = (x0, x1, view) => x1 >= view.x - 80 && x0 <= view.x + 720;
const POST = 9;                               // px, a 4x4 seen side on
const TV = { w: 107, h: 61, glass: [3, 2.5, 100.5, 56] }; // px: hung without its foot; the lit part, from its corner
const FILMS = ['film1', 'film2', 'film3', 'film4'], REEL = 5; // s a scene stays up
const POLE = 40;                              // px, the antenna's pole
const MOUTH = { x: 0, y: 56 };                // px: the oven's fire, up from the deck
const FLUE = 86;                              // px: the top of its chimney
const SEAT = -20;                             // px from the bench's middle: where she sits

/** Additions layer, over the decks and behind everyone. @param {object|null} kit @param {number} t s */
export function drawMovieNight(ctx, kit, sim, view, t) {
  if (!sim.telly) return;
  if (kit) kit.items.tv = kit.sprites[tvPicture(sim)]; // the box shows what it has been through
  screen(ctx, kit, sim, view, t);
  oven(ctx, kit, sim, view, t);
  antenna(ctx, kit, sim, view);
  seats(ctx, kit, sim, view, t);
}

function screen(ctx, kit, sim, view, t) {
  const V = sim.telly, f = V.frame;
  if (!f || !onScreen(f.x0, f.x1, view)) return;
  const top = Y(f.top, view), h = f.floor - f.top;
  for (const x of [X(f.x0, view) + 2, X(f.x1, view) - 2 - POST]) if (kit) blit(ctx, kit.timber(POST, h, 1), x, top); else box(ctx, x, top, POST, h, '#8a6a44');
  if (kit) blit(ctx, kit.timber(f.x1 - f.x0, POST, 3), X(f.x0, view), top + 34); else box(ctx, X(f.x0, view), top + 34, f.x1 - f.x0, POST, '#8a6a44');
  if (V.bracket && !V.hung) { if (kit) blit(ctx, kit.sprites.bracket, X(V.bracket.x, view) - imgW(kit.sprites.bracket) / 2, Y(V.bracket.y, view) - 40); else box(ctx, X(V.bracket.x, view) - 20, Y(V.bracket.y, view) - 40, 40, 28, '#4a5060'); }
  if (!V.hung) return;
  const x = X(V.hung.x, view) - TV.w / 2, y = Y(V.hung.y, view) - TV.h, on = V.hung.on && sim.power.live, snow = on && !signal(sim);
  if (!kit) { box(ctx, x, y, TV.w, TV.h, !on ? '#1c1c24' : snow ? '#b8b8c0' : '#5a7ad8'); return; }
  blitPart(ctx, kit.sprites[snow ? 'tvSnow' : 'tv'], 0, 0, TV.w, TV.h, x, y);
  if (!on) return;
  const [gx, gy, gw, gh] = TV.glass;
  if (snow) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + gx, y + gy + ((t * 40) % (gh - 6)), gw, 6); return; } // the bar rolls
  blitPart(ctx, kit.sprites[FILMS[Math.floor((sim.movie?.t ?? 0) / REEL) % FILMS.length]], 0, 0, gw, gh, x + gx, y + gy, gw, gh);
}

function oven(ctx, kit, sim, view, t) {
  const o = sim.oven, P = o?.parts;
  if (!P?.hearth || !onScreen(o.x0, o.x + 60, view)) return;
  const x = X(o.x, view), y = Y(o.y, view) + 1, lit = ovenLit(sim), img = lit ? 'ovenLit' : P.dome ? 'ovenDome' : 'ovenHearth';
  if (kit) stand(ctx, kit.sprites[img], x, y); else box(ctx, x - 32, y - (lit ? 88 : P.dome ? 69 : 46), 64, lit ? 88 : P.dome ? 69 : 46, '#b8503a');
  if (lit) for (let i = 0; i < 4; i++) { // smoke, leaning with the wind; black once a pizza burns
    const u = (t * 0.35 + i / 4) % 1, r = 3 + u * 6;
    ctx.fillStyle = `rgba(${sim.oven.t > sim.T.oven.bake + sim.T.oven.burn ? '40,34,40' : '210,205,215'},${(0.35 * (1 - u)).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(x + 1 + u * (8 + sim.wind.value * 50) * -1, y - FLUE - u * 34, r, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of o.sparks) {
    const u = s.t / sim.T.oven.fly;
    if (u < 1) { const sx = x + MOUTH.x + (X(s.x, view) - x) * u, sy = y - MOUTH.y * (1 - u) - 60 * u * (1 - u); ctx.fillStyle = '#ffd24a'; ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3); ctx.fillStyle = '#ff7a2a'; ctx.fillRect(sx + 2, sy + 1, 1.5, 1.5); continue; }
    const glow = 0.6 + 0.4 * Math.sin(t * 9 + s.x), sx = X(s.x, view); // it smoulders until a boot finds it
    ctx.fillStyle = '#2a1a18'; ctx.fillRect(sx - 6, y - 2, 12, 2);
    ctx.fillStyle = `rgba(255,110,40,${glow.toFixed(2)})`; ctx.fillRect(sx - 4, y - 5, 8, 4); ctx.fillStyle = '#ffe08a'; ctx.fillRect(sx - 1, y - 7 - glow * 2, 2, 4);
    ctx.fillStyle = 'rgba(90,84,92,0.5)'; ctx.fillRect(sx + Math.sin(t * 3 + s.x) * 2, y - 16 - ((t * 14) % 8), 2, 5);
  }
}

function antenna(ctx, kit, sim, view) {
  const A = sim.antenna;
  if (!A || !onScreen(A.x - 40, A.x + 40, view)) return;
  const x = X(A.x, view), y = Y(A.y, view), turn = A.angle;
  cord(ctx, [[x, y], [x, y - POLE]], 3, '#9aa4b0', '#1c1a20');
  ctx.save(); ctx.translate(x, y - POLE + 4); ctx.rotate(turn * 0.45); ctx.scale(1 - turn * 0.45, 1); // turned away, and hanging
  if (kit) { const img = kit.sprites.antenna; ctx.drawImage(img, -23, -imgH(img), imgW(img), imgH(img)); } else box(ctx, -26, -30, 52, 6, '#9aa4b0');
  ctx.restore();
}

function seats(ctx, kit, sim, view, t) {
  const B = sim.bigBench, n = sim.neighbor?.yard, M = sim.movie;
  if (B && onScreen(B.x - 60, B.x + 60, view)) {
    const x = X(B.x, view), y = Y(B.y, view) + 1;
    if (kit) stand(ctx, kit.sprites.bench, x, y); else box(ctx, x - 48, y - 24, 96, 24, '#a8443a');
    if (audienceHere(sim)) {
      const clip = M.phase === 'on' && !M.picture && M.dark > 1 ? 'teen_look' : 'teen_sit';
      if (kit) drawFrame(ctx, kit.family, frameAt(kit.family, clip, t), x + SEAT, y, false); else box(ctx, x + SEAT - 8, y - 46, 16, 46, '#d86a9a');
    }
    if (M?.served && M.phase === 'on') { if (kit) stand(ctx, kit.sprites.pizzaBox, x + 24, y - 18); else box(ctx, x + 12, y - 24, 24, 6, '#e8d8b8'); }
  }
  for (const S of n?.chairs ?? []) if (!(isGuest(n) && n.x === S.x && n.y === S.y)) { if (kit) stand(ctx, kit.sprites.lawnchair, X(S.x, view), Y(S.y, view) + 1); else box(ctx, X(S.x, view) - 14, Y(S.y, view) - 18, 28, 18, '#3f8f62'); }
}
