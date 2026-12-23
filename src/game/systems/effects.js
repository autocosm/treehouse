// Render-side effects: particles and lights driven by what the simulation did. Never changes the
// simulation and uses its own seeded rng, so play stays deterministic. Particles: sawdust while
// sawing, a puff when a socket fills, dust from collapse debris, landing dust, hurt sparks, board
// sparks at speed, leaves off the oaks in wind. Lights (after dusk): string-light bulbs, the house
// and playhouse windows, the pulley lamp. Level 4: the work lamp, string lights only while the power
// is live (in a level with a generator), sparks at live frays, a puff on a thwack. M17: the lightning's flash, splashes under leaks, shoveled
// snow, the lantern and the heater; M20: the television's flicker, the oven and its embers; no house or window lights once the street is dark. Milestone: M6, Level 4.

import { stand } from '../engine.js';
import { lightsPath } from './supports.js';
import { fraySpots, lampLit } from './power.js';
import { heaterOn } from './cabin.js';
import { pestsOf } from './foes.js';

const HOUSE_LIGHTS = [[58, 128, 44], [164, 128, 44], [66, 60, 52], [194, 66, 40]]; // window and porch-lamp spots on the house sprite: x from its left, y up, radius

/**
 * @param {object} sim
 * @param {{particles: object, lighting: object, presets: Record<string, object>, rand: () => number}} fx
 */
export function createEffects(sim, { particles, lighting, presets, rand }) {
  const P = (name, x, y, n) => presets[name] && particles.emit(presets[name], x, y, n);
  let nearBolt = false;
  sim.events.on('lightning', ({ strength, near }) => { nearBolt = near; lighting.flash(strength); });
  sim.events.on('shovel', ({ x, y }) => P('snowPuff', x, y - 8));
  sim.events.on('leak', ({ x, y }) => P('splash', x, y - 4));
  let debrisSeen = 0, prevState = null, prevVy = 0;
  sim.events.on('socketFilled', ({ x, y }) => P('buildPuff', x, y));
  sim.events.on('hurt', () => { const p = sim.player; P('hurtSpark', p.body.x + p.body.w / 2, p.body.y + 20); });
  sim.events.on('thwack', ({ x, y }) => P('buildPuff', x, y + 6));
  sim.events.on('rustle', ({ x, y }) => P('acornLeaf', x, y));
  sim.events.on('acorn', ({ x, y }) => P('acornBits', x, y));
  sim.events.on('acornBat', ({ x, y }) => P('acornBits', x, y));
  sim.events.on('splat', ({ x, y }) => P('splatDust', x, y));
  sim.events.on('heartContainer', ({ x, y }) => P('heartPop', x, y - 16));
  sim.events.on('stamp', ({ x, y }) => P('landDust', x, y));
  sim.events.on('tvCrack', ({ x, y }) => P('hurtSpark', x, y - 30, 16));
  sim.events.on('pizzaServed', ({ x, y }) => P('heartPop', x, y - 40));
  sim.events.on('power:short', ({ x, y }) => P('hurtSpark', x, y - 6, 12));

  return {
    /** M17: the last flash was the close one. */
    get nearBolt() { return nearBolt; },
    /** Call once per rendered step (after sim.step). */
    /** @param {ReturnType<import('../art/backdrop.js').createBackdrop>|null} [backdrop] its moon lights the sky round it, its sunrise lifts the dark */
    update(dt, view, backdrop = null) {
      const p = sim.player, fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
      if (p.action?.type === 'saw' && rand() < 0.6) P('sawdust', fx + p.facing * 14, fy - 24);
      if (p.action?.type === 'build' && rand() < 0.15) P('sawdust', fx + p.facing * 10, fy - 6, 1);
      for (; debrisSeen < sim.debris.length; debrisSeen++) { const d = sim.debris[debrisSeen]; P('collapseDust', d.x + d.w / 2, d.y + d.h / 2); }
      if (sim.debris.length < debrisSeen) debrisSeen = sim.debris.length;
      const st = p.fsm.state;
      if ((prevState === 'fall' || prevState === 'air') && st !== 'fall' && st !== 'air' && prevVy > 420) P('landDust', fx, fy);
      prevState = st; prevVy = p.body.vy;
      if (sim.power?.energized && rand() < 0.3) for (const f of fraySpots(sim)) P('hurtSpark', f.x, f.y - 6, 1);
      for (const l of sim.weather?.leaks ?? []) if (l.open && rand() < 0.2) P('splash', l.x, l.y - 2, 1);
      if (p.riding && Math.abs(p.body.vx) > sim.T.board.maxSpeed * 0.7 && rand() < 0.4) P('boardSpark', fx - Math.sign(p.body.vx) * 14, fy + 4);
      particles.windX = (sim.wind?.force(1, sim.T.wind.baseForce, sim.T.wind.gustMax) ?? 0) * 0.5;
      const w = sim.wind?.value ?? 0;
      if (w > 0.3 && rand() < (w - 0.3) * 0.25) {
        for (const id of sim.world.query('deco')) {
          const d = sim.world.get(id, 'deco');
          if (d.type === 'oak' && Math.abs(d.x - (view.x + 320)) < 500) P('leaf', d.x, d.canopyY + d.canopyH * 0.3);
        }
      }
      particles.update(dt);
      lighting.update(dt);
      lighting.ambient = Math.max(0, Math.min(0.75, (0.8 - sim.values.light) * 1.1)) * (1 - (backdrop?.dawn ?? 0) * sim.T.backdrop.dawnLift); // capped so night still reads
      const moon = backdrop?.moon();
      if (lighting.ambient > 0.01 && moon) { lighting.addLight(view.x + moon.x, view.y + moon.y, sim.T.backdrop.moonGlow * 0.3, moon.k, '#ffffff'); lighting.addLight(view.x + moon.x, view.y + moon.y, sim.T.backdrop.moonGlow, moon.k * 0.6, '#c0ccff'); }
      if (lighting.ambient > 0.01) addLights(sim, lighting, view);
    },
  };
}

/** Night lights from decor and builds. */
function addLights(sim, L, view = null) {
  const seen = (x) => !view || (x > view.x - 40 && x < view.x + 680);
  if (lampLit(sim)) for (const d of sim.power.devices) if (d.kind === 'lamp') { L.addLight(d.x, d.y - 26, 70, 1, '#fff4d0'); L.addLight(d.x, d.y + 10, 170, 0.9, '#ffe0a0'); } // first: the light cap must not crowd it out
  if (sim.power?.live) for (const d of sim.power.devices) if (d.kind === 'loftLight') L.addLight(d.x, d.y + 40, 130, 1, '#ffe2a8'); // M19
  for (const d of sim.power?.devices ?? []) if (d.kind === 'floodlight' && d.lit > 0) { L.addLight(d.x, d.y, 60, 1, '#fffbe8'); L.addLight((d.x0 + d.x1) / 2, d.groundY - 30, 230, 0.95, '#fff4d0'); } // M15: the motion floodlight
  for (const f of pestsOf(sim)) if (f.c.scared && sim.t - (f.c.spookAt ?? -9) < sim.T.foes.flashTime) L.addLight(f.x, f.y - 12, sim.T.foes.flashGlow, 0.9, '#ffd24a'); // a fright shows in the dark too
  const tv = sim.telly?.hung;
  if (tv?.on && sim.power.live) { // M20: the movie lights itself, and flickers over the seats
    const f = 0.85 + 0.15 * Math.sin(sim.t * 7) * Math.sin(sim.t * 2.3);
    for (const dx of [-34, 0, 34]) L.addLight(tv.x + dx, tv.y - 30, 62, 1, '#dce6ff');
    L.addLight(tv.x, tv.y + 50, 170, 0.8 * f, '#a8c0ff');
  }
  if (sim.oven?.parts.chimney) { L.addLight(sim.oven.x, sim.oven.y - 46, 90, 1, '#ffb060'); for (const s of sim.oven.sparks) L.addLight(s.x, sim.oven.y - 6, 18, 0.8, '#ff8a3a'); }
  const dark = !!sim.weather?.outage; // M17
  if (lampLit(sim) && sim.applied.includes('l8-walls')) { const r = sim.weather.def.roof; L.addLight((r.x0 + r.x1) / 2, r.y + 50, 150, 1, '#ffe2a8'); }
  if (heaterOn(sim)) for (const d of sim.power.devices) if (d.kind === 'heater') L.addLight(d.x, d.y - 12, 70, 0.9, '#ff9a5a');
  if (sim.applied.includes('l8-lantern')) { const r = sim.weather.def.roof; L.addLight(r.x0 - 9, r.y + 52, 110, 1, '#ffd890'); }
  for (const id of sim.world.query('deco')) {
    const d = sim.world.get(id, 'deco');
    if (d.type === 'lights' && sim.power?.gen && !sim.power.live) continue; // Level 4: they run off the generator now
    if (d.type === 'lights') lightsPath(d).forEach((q, i) => { if ((i % 2 === 0 || d.x0 == null) && seen(q.x)) L.addLight(q.x + 2, q.y + 4, 34, 0.9, '#ffe7a0'); }); // M9: along the sag
    else if (dark) continue;
    else if (d.type === 'house') for (const [x, y, r] of HOUSE_LIGHTS) L.addLight(d.x + x, d.y - y, r, 0.8, '#ffd890');
    else if (d.type === 'playhouse') L.addLight(d.x + 54, d.y - 30, 46, 0.5, '#ffc8d8');
  }
  if (sim.pulley) L.addLight(sim.pulley.x, sim.pulley.top - 60, 50, 0.7, '#fff0c0');
  const n = sim.neighbor;
  if (n?.up > 0 && !dark) L.addLight(n.x, n.y - 60, 60, 0.6, '#ffe0b0');
}

/**
 * Foreground leaf clusters under each oak canopy at parallax 1.2 (in front of everything). They
 * fade when Luke is behind them so he is never hidden.
 */
export function drawForeground(ctx, sim, view, VIEW, bushes = null) {
  const p = sim.player, px = p.body.x + p.body.w / 2, py = p.body.y + p.body.h / 2;
  const W = sim.weather?.def, cut = W && sim.applied.includes('l8-walls'); // M17: the leaves in front of the cabin were cut back
  const F = sim.telly?.frame; // M20: and in front of the screen
  const inCabin = (x, y) => (F && x + view.x > F.x0 - 60 && x + view.x < F.x1 + 60 && y + view.y > F.top - 40 && y + view.y < F.floor + 40) || cut && x + view.x > W.roof.x0 - 60 && x + view.x < W.roof.x1 + 60 && y + view.y > W.roof.y - 20 && y + view.y < W.cabin.floor + 20;
  for (const id of sim.world.query('deco')) {
    const d = sim.world.get(id, 'deco');
    if (d.type !== 'oak' && d.type !== 'poplar') continue; // M9: the stair tree's high canopy too
    const cx = view.x + VIEW.w / 2;
    const sx = Math.round(d.x - view.x - (cx - d.x) * 0.2), sy = Math.round((d.type === 'poplar' ? d.canopyY - 24 : d.canopyY + d.canopyH * 0.12) - view.y); // above the decks that hang below the canopy
    if (sy < -40) continue;
    if (sx < -260 || sx > VIEW.w + 260) continue;
    const near = Math.abs(px - d.x) < d.canopyW * 0.45 && py > d.canopyY - d.canopyH * 0.5 && py < d.canopyY + d.canopyH * 0.6; // up to the loft (Level 4)
    ctx.save();
    ctx.globalAlpha = near ? 0.3 : 0.9;
    if (bushes?.length) { // M7: baked leafy clusters
      for (let i = -2; i <= 2; i++) { if (inCabin(sx + i * (d.canopyW / 6), sy)) continue; const img = bushes[(i + 3) % bushes.length]; stand(ctx, img, sx + i * (d.canopyW / 6), sy + 16 + ((i * 37) % 11)); }
    } else {
      ctx.fillStyle = '#2a4a26';
      for (let i = -3; i <= 3; i++) {
        const bx = sx + i * (d.canopyW / 8), by = sy + ((i * 37) % 13);
        ctx.beginPath(); ctx.ellipse(bx, by, 30, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
}
