// Play scene: loads a level and its strings and additions, builds the simulation (game/sim.js),
// steps it, and draws it: sky, decor, tiles, ramps, structure, sockets, items, raccoons, player,
// darkness (greybox lighting until M6), prompts and HUD. Lives at 0 pushes the game-over scene.
// Milestone: M2 (movement), M3 (carrying), M4 (health, raccoons, structure), M5 (bridge, pulley,
// board, wind, inherited additions from the save, Enter for the next level).

import { LAYER, createCamera, gradientLayer, createTileRenderer } from '../engine.js';
import { loadLevel } from '../levels.js';
import { drawPlayer, debugPlayer } from '../entities/player.js';
import { drawItems } from '../entities/material.js';
import { drawStations } from '../entities/stations.js';
import { drawSockets } from '../entities/socket.js';
import { drawRaccoons, debugRaccoons } from '../entities/raccoon.js';
import { drawNeighbor } from '../entities/neighbor.js';
import { drawPickups } from '../entities/pickups.js';
import { drawStructure, debugStructure } from '../systems/structure.js';
import { drawBridge, debugBridge } from '../entities/bridge.js';
import { drawPulley, debugPulley } from '../entities/pulley.js';
import { drawBoardHud, debugBoard } from '../entities/board.js';
import { ITEM_COLOURS } from '../entities/player.js';
import { drawWindPanel } from '../systems/wind.js';
import { additionsFor, inheritedFor, nextLevel } from '../progression.js';
import { loadSave, writeSave, recordLevel } from '../save.js';
import { createSim } from '../sim.js';
import { createStrings } from '../ui/strings.js';
import { drawHud } from '../ui/hud-layout.js';
import { debugValues } from '../values.js';
import { VIEW } from '../tunables.js';

const TILE_COLOURS = { solid: '#5a4a3a', oneway: '#b08a5a', ladder: '#c8a070', hazard: '#d05a4a', shelter: '#3a4a3a' };
const SKY = [[0, '#5a9ad8'], [1, '#cfe6f4']];

export function createPlayScene(game) {
  let sim = null, layers = [], levelId = null;
  const addLayer = (l) => layers.push(game.renderer.addLayer(l));

  return {
    async enter(ctx, params = {}) {
      sim = null;
      levelId = params.level ?? 'level-01';
      const level = await loadLevel(levelId, game.assets);
      const table = await game.assets.json('strings:en', 'data/strings/en.json');
      const save = loadSave();
      const inherited = params.fresh ? inheritedFor(level.def, null) : inheritedFor(level.def, save);
      const additions = {};
      for (const id of additionsFor(level.def, inherited)) additions[id] = await game.assets.json(`addition:${id}`, `data/additions/${id}.json`);
      const camera = createCamera(VIEW, level.bounds);
      camera.snapTo(level.spawn.x, level.spawn.y - 60);
      game.camera = camera;
      const s = createSim({ level, T: game.tunables, input: game.input, rng: game.rng, strings: createStrings(table, game.rng), additions, camera, inherited });
      s.events.on('gameOver', () => game.scenes.push('gameOver', { level: levelId }));
      s.events.on('levelComplete', ({ applied }) => writeSave(recordLevel(loadSave(), levelId, applied, nextLevel(levelId))));
      addLayer(gradientLayer(SKY, LAYER.SKY));
      addLayer({ order: LAYER.TREES, parallax: 1, draw: (c, v) => { drawStations(c, s.world, v, 'back'); drawNeighbor(c, s.neighbor, v); } });
      addLayer(createTileRenderer(level.map, { colors: TILE_COLOURS, order: LAYER.TILES }));
      addLayer({ order: LAYER.ADDITIONS, parallax: 1, draw: (c, v) => { drawRamps(c, level.ramps, v); drawBridge(c, s, v); drawPulley(c, s, v, ITEM_COLOURS); drawStructure(c, s, v, s.t); drawSockets(c, s.world, v, s.t, s.player.carry); } });
      addLayer({ order: LAYER.ENTITIES, parallax: 1, draw: (c, v, a) => { drawStations(c, s.world, v, 'front'); drawPickups(c, s.world, v, s.t); drawItems(c, s.world, v); drawRaccoons(c, s.world, v); drawPlayer(c, s.player, v, a); } });
      addLayer({ order: LAYER.LIGHTING, parallax: 0, draw: (c) => { const d = (1 - s.values.light) * 0.62; if (d > 0.01) { c.fillStyle = `rgba(14,12,40,${d.toFixed(3)})`; c.fillRect(0, 0, VIEW.w, VIEW.h); } } });
      addLayer({ order: LAYER.HUD, parallax: 0, draw: (c, v) => { s.prompts.draw(c, v); drawHud(c, s, v); drawWindPanel(c, s); drawBoardHud(c, s); drawNext(c, s, levelId); } });
      sim = s;
    },
    exit() { for (const l of layers) game.renderer.removeLayer(l); layers = []; },
    update(dt) {
      if (!sim) return;
      sim.step(dt);
      if (game.overlay.visible) debugSim(sim, game.overlay);
      // after the level-complete banner: Enter goes on to the next level (applied work carries over)
      const next = nextLevel(levelId);
      if (sim.complete && next && (sim.completeT ?? 0) > 1.5 && game.input.pressed('confirm')) {
        writeSave(recordLevel(loadSave(), levelId, sim.applied, next));
        game.scenes.go('play', { level: next });
      }
    },
    get sim() { return sim; },
    get player() { return sim?.player; },
  };
}

function drawNext(ctx, sim, levelId) {
  if (!sim.complete || (sim.completeT ?? 0) < 1.5) return;
  const next = nextLevel(levelId), teaser = sim.level.def.teaser;
  const text = next ? `Press Enter for ${sim.strings.get(`${next}.name`)}` : teaser ? sim.strings.get(teaser) : null;
  if (!text) return;
  ctx.font = '10px monospace'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(320 - w / 2, 206, w, 16);
  ctx.fillStyle = '#ffe9a8'; ctx.fillText(text, 320, 218);
  ctx.textAlign = 'left';
}

function debugSim(sim, overlay) {
  debugPlayer(sim.player, overlay);
  debugBridge(sim, overlay);
  debugPulley(sim, overlay);
  debugBoard(sim, overlay);
  overlay.value('precarity', `${(sim.player.precarity ?? 0).toFixed(2)} (${Math.round(sim.player.heightUp ?? 0)} px up)`);
  overlay.value('wind', `${sim.wind.value.toFixed(2)} gust ${sim.wind.gust.toFixed(2)} push ${Math.round(sim.player.windPush ?? 0)}`);
  debugRaccoons(sim.world, overlay);
  debugStructure(sim, overlay);
  debugValues(sim.values, overlay);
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
    if (r.walkable) continue; // the bridge draws itself (entities/bridge.js)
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
