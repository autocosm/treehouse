// Play scene: loads a level, builds the simulation state (`sim`) and runs its systems in a fixed
// order each step: player -> items -> stamina -> haste -> carrying -> checkpoints -> objectives ->
// text timers -> camera. Rendering: sky, decor, tiles, ramps, sockets, items, player, prompts, HUD.
// Milestone: M2 (movement), M3 (carrying, sockets, objectives).

import { LAYER, createCamera, gradientLayer, createTileRenderer, createWorld, createSystems, createPrompts } from '../engine.js';
import { loadLevel } from '../levels.js';
import { createPlayer, updatePlayer, drawPlayer, debugPlayer, centre } from '../entities/player.js';
import { spawnItem, updateItems, drawItems } from '../entities/material.js';
import { spawnStation, drawStations } from '../entities/stations.js';
import { spawnSocket, drawSockets } from '../entities/socket.js';
import { staminaSystem } from '../systems/stamina.js';
import { hasteSystem } from '../systems/haste.js';
import { carryingSystem } from '../systems/carrying.js';
import { createCheckpoints } from '../systems/checkpoints.js';
import { objectivesSystem } from '../systems/objectives.js';
import { applyAddition, additionsFor } from '../progression.js';
import { createStrings } from '../ui/strings.js';
import { drawHud } from '../ui/hud-layout.js';
import { VIEW } from '../tunables.js';

const TILE_COLOURS = { solid: '#5a4a3a', oneway: '#b08a5a', ladder: '#c8a070', hazard: '#d05a4a', shelter: '#3a4a3a' };
const SKY = [[0, '#5a9ad8'], [1, '#cfe6f4']];

/** Build the simulation for a loaded level. Pure enough for tests: no DOM, no fetch. */
export function createSim({ level, T, input, rng, events, strings, additions, camera = null }) {
  const world = createWorld();
  const sim = {
    level, T, input, rng, events, strings, world, camera,
    player: createPlayer(level.spawn, T),
    prompts: createPrompts({ get fadeAfter() { return T.ui.promptFadeAfter; }, get hideAfter() { return T.ui.promptHideAfter; } }),
    applied: [], texts: [], complete: false, progress: { required: 0, filled: 0 }, t: 0,
    say(p, text) { sim.texts.push({ text, x: p.body.x + p.body.w / 2, y: p.body.y - 26, t: 1.5 }); },
    applyAddition(id) { const def = additions[id]; if (def) applyAddition(def, sim); else console.warn(`[play] missing addition ${id}`); },
  };
  for (const o of level.def.objects ?? []) {
    if (o.type === 'socket') spawnSocket(world, o);
    else if (o.type === 'item') spawnItem(world, o.kind, o.x, o.y);
    else if (o.type !== 'raccoonSpawn') spawnStation(world, o);
  }
  events.on('levelComplete', () => { sim.beatLine = strings.all(level.def.beat ?? '').join(' '); });
  const systems = createSystems();
  systems.add({ name: 'player', update: (s, dt) => updatePlayer(s.player, { input: s.input, map: s.level.map, ramps: s.level.ramps, T: s.T }, dt) });
  systems.add({ name: 'items', update: (s, dt) => updateItems(s.world, s.level, s.T, dt) });
  systems.add(staminaSystem);
  systems.add(hasteSystem);
  systems.add(carryingSystem);
  systems.add(createCheckpoints(sim));
  systems.add(objectivesSystem);
  systems.add({ name: 'texts', update: (s, dt) => { for (const t of s.texts) t.t -= dt; s.texts = s.texts.filter((t) => t.t > 0); } });
  sim.step = (dt) => { sim.t += dt; systems.run(sim, dt); world.flush(); if (sim.camera) sim.camera.follow(centre(sim.player), T.camera, dt, rng.next); };
  sim.systems = systems;
  return sim;
}

export function createPlayScene(game) {
  let sim = null, layers = [];
  const addLayer = (l) => layers.push(game.renderer.addLayer(l));

  return {
    async enter(ctx, params = {}) {
      sim = null;
      const level = await loadLevel(params.level ?? 'test-room', game.assets);
      const table = await game.assets.json('strings:en', 'data/strings/en.json');
      const additions = {};
      for (const id of additionsFor(level.def)) additions[id] = await game.assets.json(`addition:${id}`, `data/additions/${id}.json`);
      const camera = createCamera(VIEW, level.bounds);
      camera.snapTo(level.spawn.x, level.spawn.y - 60);
      game.camera = camera;
      const s = createSim({ level, T: game.tunables, input: game.input, rng: game.rng, events: game.events, strings: createStrings(table, game.rng), additions, camera });
      addLayer(gradientLayer(SKY, LAYER.SKY));
      addLayer({ order: LAYER.TREES, parallax: 1, draw: (c, v) => drawStations(c, s.world, v, 'back') });
      addLayer(createTileRenderer(level.map, { colors: TILE_COLOURS, order: LAYER.TILES }));
      addLayer({ order: LAYER.ADDITIONS, parallax: 1, draw: (c, v) => { drawRamps(c, level.ramps, v); drawSockets(c, s.world, v, s.t); } });
      addLayer({ order: LAYER.ENTITIES, parallax: 1, draw: (c, v, a) => { drawStations(c, s.world, v, 'front'); drawItems(c, s.world, v); drawPlayer(c, s.player, v, a); } });
      addLayer({ order: LAYER.HUD, parallax: 0, draw: (c, v) => { s.prompts.draw(c, v); drawHud(c, s, v); } });
      sim = s;
    },
    exit() { for (const l of layers) game.renderer.removeLayer(l); layers = []; },
    update(dt) {
      if (!sim) return;
      sim.step(dt);
      if (game.overlay.visible) debugSim(sim, game.overlay);
    },
    get sim() { return sim; },
    get player() { return sim?.player; },
  };
}

function debugSim(sim, overlay) {
  debugPlayer(sim.player, overlay);
  const { world } = sim;
  for (const id of world.query('socket')) { const s = world.get(id, 'socket'); overlay.box(s.x, s.y - 40, s.w, 40, s.filled ? '#888' : '#9fd0ff'); overlay.label(s.x, s.y - 50, `${s.id} ${s.have}/${s.need}`); }
  for (const id of world.query('item', 'body')) { const b = world.get(id, 'body'); overlay.box(b.x, b.y, b.w, b.h, '#ff0'); }
  for (const id of world.query('pile')) { const p = world.get(id, 'pile'); overlay.label(p.x, p.y - 60, `${p.kind} x${p.count}`); }
  for (const r of sim.level.ramps) if (r.kind === 'stair') { overlay.label(r.x0 - 10, r.y0 + 2, 'W'); overlay.label(r.x1 - 10, r.y1 - 12, 'S'); }
  overlay.value('checkpoint', `${Math.round(sim.checkpoint.x)},${Math.round(sim.checkpoint.y)}`);
  overlay.value('applied', sim.applied.length);
  overlay.value('entities', world.count());
}

function drawRamps(ctx, ramps, v) {
  for (const r of ramps) {
    const x0 = Math.round(r.x0 - v.x), y0 = Math.round(r.y0 - v.y), x1 = Math.round(r.x1 - v.x), y1 = Math.round(r.y1 - v.y);
    const base = Math.max(y0, y1);
    if (r.kind === 'terrain') { // a wedge of ground under the slope
      ctx.fillStyle = TILE_COLOURS.solid;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, base); ctx.lineTo(x0, base); ctx.closePath(); ctx.fill();
      continue;
    }
    ctx.fillStyle = '#b08a5a'; // stair: a plank ramp on posts
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 + 6); ctx.lineTo(x0, y0 + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a5a3a';
    const n = Math.max(1, Math.round(Math.abs(x1 - x0) / 32));
    for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; ctx.fillRect(Math.round(x) - 1, Math.round(y) + 6, 3, Math.max(0, base - Math.round(y) - 6)); }
  }
}
