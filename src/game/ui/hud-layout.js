// The HUD in the concept-art layout, in the shared text font and engine/ui widgets. Panels live in HUD
// slots that fade in only when relevant: objectives (top left), the clock at the top right in a
// larger font with the day small beside it (yellow from 8 PM, red from 10 PM, blinking as it changes), the bottom HUD (ui/hud-bottom.js: portrait, lives, hearts, worn items,
// the carried item), supplies near a toolbox / socket / weak spot, wind above breezy, board charge and
// balance while riding, the level-complete
// banner (the level-complete screen takes over after it, M8) and
// the lights-out card while Luke sleeps. World-anchored: stamina ring under ui.ringBelow, "!!" at critical
// haste, build / cut progress, weak-spot and carry-target arrows at the screen edge, and one-liners
// as speech bubbles. Precarity is never shown. Level 4: the power panel (state, fuel, load against
// capacity) once the generator has started. Milestone: M3, M4, M6 (slots, bubbles), Level 4.
// Mike (2026-12-22): no integrity meter (weak spots keep their markers and edge arrows), no pickup bubbles.

import { gustWarning } from '../entities/nest.js';
import { createHud, createBubbles, widgets } from '../engine.js';
import { targetsFor, goalSockets } from '../entities/socket.js';
import { objectiveLines } from '../systems/objectives.js';
import { weakSpots } from '../systems/structure.js';
import { clockLabel } from '../systems/clock.js';
import { workdayOn, hourBand, bedOpen, houseDoor } from '../systems/workday.js';
import { drawBottomHud } from './hud-bottom.js';
import { createHeartMeter } from './heart-meter.js';
import { drawTroubles } from './hud-movie.js';
import { drawVisit } from './hud-inspection.js';
import { breakerLimit } from '../systems/power.js';
import { ITEM_COLOURS } from '../entities/player.js';

const { panel, meter, ring } = widgets;
const INK = '#e8e0d0', DIM = '#b8b0c8', GOOD = '#8fe08a', WARN = '#ffb45a', HEART = '#e05a6a';
const CLOCK = { day: INK, evening: '#ffd84a', late: '#ff5a4a' }; // Mike (2026-12-23): yellow from 8 PM (bed is open), red from 10 PM

/**
 * @param {object} sim @param {ReturnType<import('../engine.js').createTextFont>} font
 * @param {{w: number, h: number}} VIEW @param {object} [big] a larger font for the clock (default: font)
 */
export function createGameHud(sim, font, VIEW, big = font) {
  const hud = createHud({ rate: 5 });
  const bubbles = createBubbles(font, { w: VIEW.w, h: VIEW.h });
  const seen = new WeakSet(), hearts = createHeartMeter(sim);
  const p = sim.player, T = sim.T, LH = font.height + 3;
  let view = { x: 0, y: 0 }, completeT = 0, objRows = 0, band = hourBand(sim), flashT = 0, kit = null;

  hud.slot('objectives', (ctx) => {
    const lines = objectiveLines(sim).map((l) => ({
      ...l, s: `${l.done ? '✓' : l.timer ? '·' : '→'} ${l.text}${l.progress && !l.done ? ` (${l.progress.filled}/${l.progress.required})` : ''}`,
    }));
    objRows = lines.length;
    const objW = Math.max(...lines.map((l) => font.measure(l.s))) + 10;
    panel(ctx, 6, 6, objW, 6 + lines.length * LH);
    lines.forEach((l, i) => font.draw(ctx, l.s, 11, 9 + i * LH, l.done ? GOOD : l.timer ? DIM : '#ffffff'));
  });
  hud.slot('clock', (ctx) => { // far right: the time in the big font, the day small and dim on its baseline (Mike, 2026-12-23)
    const day = workdayOn(sim) ? `day ${sim.day}` : '', dw = day ? font.measure(day) + 7 : 0, cl = clockLabel(sim.clock.t), cw = dw + big.measure(cl) + 14;
    panel(ctx, VIEW.w - 6 - cw, 6, cw, big.height + 8);
    if (day) font.draw(ctx, day, VIEW.w - 6 - cw + 7, 10 + (big.height - font.height) * 0.8, DIM);
    big.draw(ctx, cl, VIEW.w - 6 - cw + 7 + dw, 10, flashT > 0 && Math.floor(flashT * 4) % 2 ? INK : CLOCK[band]); // blinks as it changes
  });
  hud.slot('hearts', (ctx) => drawBottomHud(ctx, sim, font, VIEW, kit, ITEM_COLOURS, hearts)); // prototype layout: portrait, lives, hearts, worn, carrying
  hud.slot('supplies', (ctx) => {
    const rope = sim.level.def.supplies?.rope, tape = sim.level.def.supplies?.tape;
    const s = `nails ${p.inv.nails}/${T.supplies.nailsMax}${rope ? `  rope ${p.inv.rope}/${T.supplies.ropeMax}` : ''}${tape ? `  tape ${p.inv.tape}/${T.supplies.tapeMax}` : ''}`;
    panel(ctx, 6, VIEW.h - 58, font.measure(s) + 10, LH + 4);
    font.draw(ctx, s, 11, VIEW.h - 55, INK);
  }, false);
  hud.slot('wind', (ctx) => {
    const v = sim.wind.value, n = Math.ceil(v * 5), y = 16 + LH * Math.max(4, objRows); // under the list, however long
    panel(ctx, 6, y, 72, LH + 4);
    font.draw(ctx, 'wind', 10, y + 3, INK);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i < n ? (sim.wind.gust > 0.4 ? WARN : '#cfe6f4') : 'rgba(255,255,255,0.2)'; ctx.fillRect(40 + i * 7, y + 3, 5, 8); }
    const g = gustWarning(sim); // M15: the weather vane warns of the next gust
    if (g != null) { const w = `gust in ${Math.ceil(g)}`; panel(ctx, 80, y, font.measure(w) + 10, LH + 4); font.draw(ctx, w, 85, y + 3, WARN); }
  }, false);
  hud.slot('power', (ctx) => {
    const P = sim.power, W = T.power, y = 16 + LH * 3; // under the 2x clock
    const state = P.tripped ? 'TRIPPED' : P.live ? 'ON' : P.energized ? 'ready' : 'off';
    panel(ctx, VIEW.w - 120, y, 114, LH * (P.battery ? 4 : 3) + 8);
    font.draw(ctx, `power ${P.backup ? 'BATTERY' : state}`, VIEW.w - 115, y + 3, P.tripped ? '#ff6a4a' : P.live ? GOOD : INK);
    meter(ctx, VIEW.w - 115, y + 4 + LH, 60, 5, P.gen.fuel, { fill: '#e0a04a', warn: '#ff6a4a', warnBelow: 0.2 });
    font.draw(ctx, 'fuel', VIEW.w - 50, y + 1 + LH, DIM);
    meter(ctx, VIEW.w - 115, y + 4 + LH * 2, 60, 5, Math.min(1, P.load / breakerLimit(sim)), { fill: P.load > breakerLimit(sim) * 0.92 ? WARN : '#9fd0ff' });
    font.draw(ctx, 'load', VIEW.w - 50, y + 1 + LH * 2, DIM);
    if (P.battery) { // M17: amber while it carries what the breaker can't
      meter(ctx, VIEW.w - 115, y + 4 + LH * 3, 60, 5, P.battery.charge, { fill: P.battery.using ? WARN : '#7ad0c0', warn: '#ff6a4a', warnBelow: 0.15 });
      font.draw(ctx, 'battery', VIEW.w - 50, y + 1 + LH * 3, DIM);
    }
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
    const how = sim.lastNight?.home ? 'workday.bed' : 'workday.sleep'; // his own bed, or wherever 11 PM found him
    font.draw(ctx, sim.strings.get(how).replace('{time}', clockLabel(sim.lastNight?.at ?? 0)), VIEW.w / 2, 150, INK, 'center');
    font.draw(ctx, sim.strings.get(sim.lastNight?.home && !sim.lastNight.quiet ? 'workday.bedNoisySub' : `${how}Sub`).replace('{day}', day), VIEW.w / 2, 170, DIM, 'center');
  }, false);

  return {
    hud, bubbles, hearts,
    /** The baked art kit, once it has loaded (icons, portrait). */
    setKit(k) { kit = k; },
    update(dt) {
      const spots = weakSpots(sim);
      const near = spots.some((w) => Math.abs(w.x - (p.body.x + p.body.w / 2)) < 120 && Math.abs(w.y - p.body.y) < 120);
      if (sim.complete) completeT += dt; else completeT = 0;
      flashT = Math.max(0, flashT - dt);
      if (hourBand(sim) !== band) { band = hourBand(sim); flashT = band === 'day' ? 0 : T.ui.clockFlash; }
      hud.show('supplies', p.nearSupplies || near);
      hud.show('wind', sim.wind.value >= 0.25 || !!sim.nest?.vane);
      hud.show('board', !!p.riding);
      hud.show('power', !!sim.power?.gen?.started);
      hud.show('sleep', !!sim.sleep);
      hud.show('banner', sim.complete && completeT < 7 && !sim.completeScreen);
      sim.completeT = completeT;
      for (const t of sim.texts) if (!seen.has(t)) { seen.add(t); bubbles.say({ x: t.x, y: t.y }, t.text, t.t + 0.3); }
      hearts.update(dt); hud.update(dt); bubbles.update(dt);
    },
    draw(ctx, v) {
      view = v;
      hud.draw(ctx);
      drawWorldAnchored(ctx, sim, view, font);
      bubbles.draw(ctx, view);
    },
  };
}

function edgeArrow(ctx, sx, sy, color, mark, top = 40) {
  if (sx >= 0 && sx <= 640 && sy >= 0 && sy <= 360) return;
  const ax = Math.max(10, Math.min(630, sx)), ay = Math.max(top, Math.min(296, sy));
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(sy - ay, sx - ax));
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (mark) mark(ax, ay);
}

/** Evenings: a "z" bobs over the house door until Luke gets there; from the warning hour a red edge arrow points home. */
function bedMarker(ctx, sim, view, font) {
  const d = houseDoor(sim), x = d.x - view.x, y = d.y - 84 - view.y, late = hourBand(sim) === 'late';
  if (Math.abs(sim.player.body.x + sim.player.body.w / 2 - d.x) > 40) font.draw(ctx, 'z Z', Math.round(x), Math.round(y - Math.sin(sim.t * 2.5) * 3), CLOCK[hourBand(sim)], 'center');
  if (late) edgeArrow(ctx, x, y + 50, CLOCK.late, (ax, ay) => font.draw(ctx, 'bed', ax, ay + 10, CLOCK.late, 'center'));
}

/** M17: in the storm, blue arrows point at open leaks and a red one at a tripped breaker. */
function stormArrows(ctx, sim, view, font) {
  for (const l of sim.weather.leaks) if (l.open) edgeArrow(ctx, l.x - view.x, l.y - 60 - view.y, '#7ac0ff', (x, y) => font.draw(ctx, '!', x - 1, y - 4, '#2a2236'));
  const P = sim.power;
  if (P?.tripped && P.breaker) edgeArrow(ctx, P.breaker.x - view.x, P.breaker.y - 30 - view.y, '#ff6a4a', (x, y) => font.draw(ctx, '!', x - 1, y - 4, '#2a2236'));
}

function drawWorldAnchored(ctx, sim, view, font) {
  const p = sim.player, T = sim.T;
  for (const w of weakSpots(sim)) edgeArrow(ctx, w.x - view.x, w.y - view.y, WARN, (x, y) => font.draw(ctx, '!', x - 1, y - 4, '#2a2236'));
  if (sim.weather) stormArrows(ctx, sim, view, font);
  drawTroubles(ctx, sim, view, font, edgeArrow); // M20
  drawVisit(ctx, sim, view, font, edgeArrow); // M21
  if (p.carry) for (const s of targetsFor(sim.world, p.carry)) edgeArrow(ctx, s.x + s.w / 2 - view.x, s.y - view.y, '#ffd24a');
  if (!p.carry || !targetsFor(sim.world, p.carry).length) for (const s of goalSockets(sim.world)) edgeArrow(ctx, s.x + s.w / 2 - view.x, s.y - view.y, '#ffffff'); // where the objective is built
  if (bedOpen(sim)) bedMarker(ctx, sim, view, font);
  const px = Math.round(p.body.x + p.body.w / 2 - view.x), py = Math.round(p.body.y - view.y);
  if (p.stamina < T.ui.ringBelow || p.exhausted) ring(ctx, px + 22, py + 6, 6, p.stamina, p.exhausted ? '#e05a4a' : GOOD, 3);
  if (p.haste >= T.haste.criticalAt) font.draw(ctx, '!!', px - 22, py - 2, WARN);
  if (p.repairing?.bolt) meter(ctx, px - 16, py - T.ui.meterRise, 32, 5, Math.min(1, p.repairing.t / T.bolt.time), { fill: '#cfe6f4', track: 'rgba(0,0,0,0.6)' }); // a lag bolt going in
  if (p.action) meter(ctx, px - 16, py - T.ui.meterRise, 32, 5, Math.min(1, p.action.t / p.action.dur), { fill: '#ffffff', track: 'rgba(0,0,0,0.6)' });
}
