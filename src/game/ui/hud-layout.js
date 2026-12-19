// The HUD in the concept-art layout, on the pixel font and engine/ui widgets. Panels live in HUD
// slots that fade in only when relevant: objectives + clock (top left), integrity of the weakest
// piece (top right), hearts and lives (bottom left), supplies near a toolbox / socket / weak spot,
// the carry panel, wind above breezy, board charge and balance while riding, the level-complete
// banner (the level-complete screen takes over after it, M8), the day + clock (amber near lights out) and
// the lights-out card while Luke sleeps. World-anchored: stamina ring under ui.ringBelow, "!!" at critical
// haste, build / cut progress, weak-spot and carry-target arrows at the screen edge, and one-liners
// as speech bubbles. Precarity is never shown. Level 4: the power panel (state, fuel, load against
// capacity) once the generator has started. Milestone: M3, M4, M6 (pixel font, slots, bubbles), Level 4.

import { createHud, createBubbles, widgets } from '../engine.js';
import { targetsFor, goalSockets } from '../entities/socket.js';
import { objectiveLines } from '../systems/objectives.js';
import { weakSpots } from '../systems/structure.js';
import { clockLabel } from '../systems/clock.js';
import { workdayOn, hoursLeft } from '../systems/workday.js';
import { bandOf } from '../values.js';

const { panel, meter, ring } = widgets;
const INK = '#e8e0d0', DIM = '#b8b0c8', GOOD = '#8fe08a', WARN = '#ffb45a', HEART = '#e05a6a';

/**
 * @param {object} sim @param {ReturnType<import('../engine.js').createPixelFont>} font
 * @param {{w: number, h: number}} VIEW
 */
export function createGameHud(sim, font, VIEW) {
  const hud = createHud({ rate: 5 });
  const bubbles = createBubbles(font, { w: VIEW.w, h: VIEW.h });
  const seen = new WeakSet();
  const p = sim.player, T = sim.T, LH = font.height + 2;
  let view = { x: 0, y: 0 }, completeT = 0, objW = 0;

  hud.slot('objectives', (ctx) => {
    const lines = objectiveLines(sim).map((l) => ({
      ...l, s: `${l.done ? '✓' : l.extra ? '·' : '→'} ${l.text}${l.progress && !l.done ? ` (${l.progress.filled}/${l.progress.required})` : ''}`,
    }));
    objW = Math.max(...lines.map((l) => font.measure(l.s))) + 10;
    panel(ctx, 6, 6, objW, 6 + lines.length * LH);
    lines.forEach((l, i) => font.draw(ctx, l.s, 11, 9 + i * LH, l.done ? GOOD : l.extra ? DIM : '#ffffff'));
    const wd = workdayOn(sim), cl = `${wd ? `day ${sim.day}  ` : ''}${clockLabel(sim.clock.t)}`, cw = font.measure(cl) + 10;
    panel(ctx, objW + 10, 6, cw, LH + 4);
    font.draw(ctx, cl, objW + 15, 9, wd && hoursLeft(sim) <= T.workday.quitHour - T.workday.warnHour ? WARN : INK);
  });
  hud.slot('integrity', (ctx) => {
    const worst = weakest(sim);
    if (!worst) return;
    panel(ctx, VIEW.w - 120, 6, 114, LH + 10);
    font.draw(ctx, `integrity ${bandOf('integrity', worst.integrity)}`, VIEW.w - 115, 9, INK);
    meter(ctx, VIEW.w - 115, 9 + LH, 104, 4, worst.integrity, { fill: GOOD, warn: WARN, warnBelow: T.structure.weakAt });
  }, false);
  hud.slot('hearts', (ctx) => {
    const n = p.maxQuarters / 4;
    panel(ctx, 6, VIEW.h - 38, 10 + n * 14, 32);
    for (let i = 0; i < n; i++) {
      const q = Math.max(0, Math.min(4, p.quarters - i * 4));
      ctx.fillStyle = '#3a2a36'; ctx.fillRect(11 + i * 14, VIEW.h - 33, 11, 10);
      ctx.fillStyle = HEART; ctx.fillRect(11 + i * 14, VIEW.h - 33 + Math.round(10 * (1 - q / 4)), 11, Math.round(10 * q / 4));
    }
    font.draw(ctx, `x${p.lives}${p.armor.hat ? '  hat' : ''}${p.armor.gloves ? '  gloves' : ''}${p.armor.rubber ? '  rubber' : ''}`, 11, VIEW.h - 20, INK);
  });
  hud.slot('supplies', (ctx) => {
    const rope = sim.level.def.supplies?.rope, tape = sim.level.def.supplies?.tape;
    const s = `nails ${p.inv.nails}/${T.supplies.nailsMax}${rope ? `  rope ${p.inv.rope}/${T.supplies.ropeMax}` : ''}${tape ? `  tape ${p.inv.tape}/${T.supplies.tapeMax}` : ''}`;
    panel(ctx, 6, VIEW.h - 58, font.measure(s) + 10, LH + 4);
    font.draw(ctx, s, 11, VIEW.h - 55, INK);
  }, false);
  hud.slot('carry', (ctx) => {
    if (!p.carry) return;
    const s = `carrying ${p.carry.kind} · weight ${p.carry.weight}`, w = font.measure(s) + 12;
    panel(ctx, VIEW.w / 2 - w / 2, VIEW.h - 22, w, LH + 4);
    font.draw(ctx, s, VIEW.w / 2, VIEW.h - 19, INK, 'center');
  }, false);
  hud.slot('wind', (ctx) => {
    const v = sim.wind.value, n = Math.ceil(v * 5), y = 12 + LH * 4;
    panel(ctx, 6, y, 72, LH + 4);
    font.draw(ctx, 'wind', 10, y + 3, INK);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i < n ? (sim.wind.gust > 0.4 ? WARN : '#cfe6f4') : 'rgba(255,255,255,0.2)'; ctx.fillRect(40 + i * 7, y + 3, 5, 8); }
  }, false);
  hud.slot('power', (ctx) => {
    const P = sim.power, W = T.power, y = 12 + LH * 2;
    const state = P.tripped ? 'TRIPPED' : P.live ? 'ON' : P.energized ? 'ready' : 'off';
    panel(ctx, VIEW.w - 120, y, 114, LH * 3 + 8);
    font.draw(ctx, `power ${state}`, VIEW.w - 115, y + 3, P.tripped ? '#ff6a4a' : P.live ? GOOD : INK);
    meter(ctx, VIEW.w - 115, y + 4 + LH, 60, 5, P.gen.fuel, { fill: '#e0a04a', warn: '#ff6a4a', warnBelow: 0.2 });
    font.draw(ctx, 'fuel', VIEW.w - 50, y + 1 + LH, DIM);
    meter(ctx, VIEW.w - 115, y + 4 + LH * 2, 60, 5, Math.min(1, P.load / W.capacity), { fill: P.load > W.capacity * 0.85 ? WARN : '#9fd0ff' });
    font.draw(ctx, 'load', VIEW.w - 50, y + 1 + LH * 2, DIM);
  }, false);
  hud.slot('board', (ctx) => {
    const r = p.riding;
    if (!r) return;
    const y = VIEW.h - 84;
    panel(ctx, 6, y, 130, LH * 2 + 6);
    meter(ctx, 10, y + 4, 70, 6, r.charge, { fill: GOOD, warn: '#ff6a4a', warnBelow: T.board.pushback });
    font.draw(ctx, 'charge', 86, y + 2, INK);
    meter(ctx, 10, y + 4 + LH, 70, 6, r.balance, { fill: '#9fd0ff', warn: WARN, warnBelow: 0.4 });
    font.draw(ctx, 'balance', 86, y + 2 + LH, INK);
  }, false);
  hud.slot('banner', (ctx) => {
    if (sim.completeScreen) return; // the level-complete screen has taken over (no fade: play is frozen under it)
    panel(ctx, VIEW.w / 2 - 150, 140, 300, 52, { bg: 'rgba(18,14,22,0.85)' });
    font.draw(ctx, sim.strings.get(`${sim.level.def.id}.complete`), VIEW.w / 2, 150, GOOD, 'center');
    font.draw(ctx, sim.beatLine ?? '', VIEW.w / 2, 170, INK, 'center');
  }, false);

  hud.slot('sleep', (ctx) => { // lights out: the yard goes dark, then the next morning
    ctx.fillStyle = 'rgba(8,6,14,0.92)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    const day = sim.sleep?.day ?? sim.day - 1;
    font.draw(ctx, sim.strings.get('workday.sleep'), VIEW.w / 2, 150, INK, 'center');
    font.draw(ctx, sim.strings.get('workday.sleepSub').replace('{day}', day), VIEW.w / 2, 170, DIM, 'center');
  }, false);

  return {
    hud, bubbles,
    update(dt) {
      const spots = weakSpots(sim);
      const near = spots.some((w) => Math.abs(w.x - (p.body.x + p.body.w / 2)) < 120 && Math.abs(w.y - p.body.y) < 120);
      if (sim.complete) completeT += dt; else completeT = 0;
      hud.show('integrity', !!weakest(sim));
      hud.show('supplies', p.nearSupplies || near);
      hud.show('carry', !!p.carry);
      hud.show('wind', sim.wind.value >= 0.25);
      hud.show('board', !!p.riding);
      hud.show('power', !!sim.power?.gen?.started);
      hud.show('sleep', !!sim.sleep);
      hud.show('banner', sim.complete && completeT < 7 && !sim.completeScreen);
      sim.completeT = completeT;
      for (const t of sim.texts) if (!seen.has(t)) { seen.add(t); bubbles.say({ x: t.x, y: t.y }, t.text, t.t + 0.3); }
      hud.update(dt); bubbles.update(dt);
    },
    draw(ctx, v) {
      view = v;
      hud.draw(ctx);
      drawWorldAnchored(ctx, sim, view, font);
      bubbles.draw(ctx, view);
    },
  };
}

function weakest(sim) {
  let worst = null;
  for (const n of sim.structure.nodes()) if (!worst || n.integrity < worst.integrity) worst = n;
  return worst;
}

function edgeArrow(ctx, sx, sy, color, mark) {
  if (sx >= 0 && sx <= 640 && sy >= 0 && sy <= 360) return;
  const ax = Math.max(10, Math.min(630, sx)), ay = Math.max(40, Math.min(296, sy));
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(sy - ay, sx - ax));
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (mark) mark(ax, ay);
}

function drawWorldAnchored(ctx, sim, view, font) {
  const p = sim.player, T = sim.T;
  for (const w of weakSpots(sim)) edgeArrow(ctx, w.x - view.x, w.y - view.y, WARN, (x, y) => font.draw(ctx, '!', x - 1, y - 4, '#2a2236'));
  if (p.carry) for (const s of targetsFor(sim.world, p.carry)) edgeArrow(ctx, s.x + s.w / 2 - view.x, s.y - view.y, '#ffd24a');
  if (!p.carry || !targetsFor(sim.world, p.carry).length) for (const s of goalSockets(sim.world)) edgeArrow(ctx, s.x + s.w / 2 - view.x, s.y - view.y, '#ffffff'); // where the objective is built
  const px = Math.round(p.body.x + p.body.w / 2 - view.x), py = Math.round(p.body.y - view.y);
  if (p.stamina < T.ui.ringBelow || p.exhausted) ring(ctx, px + 22, py + 6, 6, p.stamina, p.exhausted ? '#e05a4a' : GOOD, 3);
  if (p.haste >= T.haste.criticalAt) font.draw(ctx, '!!', px - 22, py - 2, WARN);
  if (p.action) meter(ctx, px - 16, py - 34, 32, 5, Math.min(1, p.action.t / p.action.dur), { fill: '#ffffff', track: 'rgba(0,0,0,0.6)' });
}
