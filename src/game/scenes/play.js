// Play scene: owns the level world and runs the simulation step in a fixed order:
// player -> (entities, M3+) -> camera. Rendering: sky gradient, tiles, ramps, player, debug.
// Milestone: M2.

import { LAYER, createCamera, gradientLayer, createTileRenderer } from '../engine.js';
import { loadLevel } from '../levels.js';
import { createPlayer, updatePlayer, drawPlayer, debugPlayer, centre } from '../entities/player.js';
import { VIEW } from '../tunables.js';

const TILE_COLOURS = { solid: '#5a4a3a', oneway: '#b08a5a', ladder: '#c8a070', hazard: '#d05a4a', shelter: '#3a4a3a' };
const SKY = [[0, '#5a9ad8'], [1, '#cfe6f4']];

export function createPlayScene(game) {
  let level = null, player = null, camera = null, layers = [], ready = false;

  function addLayer(l) { layers.push(game.renderer.addLayer(l)); }

  return {
    async enter(ctx, params = {}) {
      ready = false;
      level = await loadLevel(params.level ?? 'test-room', game.assets);
      player = createPlayer(level.spawn, game.tunables);
      camera = createCamera(VIEW, level.bounds);
      camera.snapTo(level.spawn.x, level.spawn.y - 60);
      game.camera = camera;
      addLayer(gradientLayer(SKY, LAYER.SKY));
      addLayer(createTileRenderer(level.map, { colors: TILE_COLOURS, order: LAYER.TILES }));
      addLayer({ order: LAYER.ADDITIONS, parallax: 1, draw: (c, v) => drawRamps(c, level.ramps, v) });
      addLayer({ order: LAYER.ENTITIES, parallax: 1, draw: (c, v, a) => drawPlayer(c, player, v, a) });
      ready = true;
    },
    exit() { for (const l of layers) game.renderer.removeLayer(l); layers = []; },
    update(dt) {
      if (!ready) return;
      const T = game.tunables;
      updatePlayer(player, { input: game.input, map: level.map, ramps: level.ramps, T }, dt);
      // fell off the map: back to spawn (lives and checkpoints arrive in M3/M4)
      if (player.body.y > level.bounds.h + 64) {
        player.body.x = level.spawn.x - player.body.w / 2; player.body.y = level.spawn.y - player.body.h;
        player.body.vx = player.body.vy = 0; player.fsm.go('fall');
      }
      camera.follow(centre(player), T.camera, dt, game.rng.next);
      if (game.overlay.visible) {
        debugPlayer(player, game.overlay);
        for (const r of level.ramps) game.overlay.label(r.x0, r.y0 + 2, 'ramp foot (hold W)');
      }
    },
    get player() { return player; },
    get level() { return level; },
  };
}

function drawRamps(ctx, ramps, v) {
  for (const r of ramps) {
    const x0 = Math.round(r.x0 - v.x), y0 = Math.round(r.y0 - v.y), x1 = Math.round(r.x1 - v.x), y1 = Math.round(r.y1 - v.y);
    ctx.fillStyle = '#b08a5a';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 + 6); ctx.lineTo(x0, y0 + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a5a3a';
    const n = Math.max(1, Math.round(Math.abs(x1 - x0) / 32));
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; ctx.fillRect(Math.round(x) - 1, Math.round(y) + 6, 3, Math.max(0, Math.round(Math.max(y0, y1) - y) + 2)); }
  }
}
