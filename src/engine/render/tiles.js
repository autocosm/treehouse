// Tile drawing: pre-renders the geometry layer into 512 px chunk canvases, so a frame costs a few
// drawImage calls instead of ~720 tile draws. Chunks re-bake when the map's version changes
// (an addition patched it). Greybox colours per type until a tileset exists (M7). Milestone: M2.

const CHUNK = 512;

/**
 * @param {ReturnType<import('../world/tilemap.js').createTilemap>} map
 * @param {{colors: Record<string, string>, order: number, tileset?: CanvasImageSource|null}} opts
 */
export function createTileRenderer(map, { colors, order }) {
  const T = map.tileSize;
  const cols = Math.ceil(map.pixelWidth / CHUNK), rows = Math.ceil(map.pixelHeight / CHUNK);
  let chunks = [], baked = -1;

  function bake() {
    chunks = [];
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
      const c = document.createElement('canvas');
      c.width = CHUNK; c.height = CHUNK;
      const g = c.getContext('2d');
      const t0x = (cx * CHUNK) / T, t0y = (cy * CHUNK) / T, n = CHUNK / T;
      map.forEach((tx, ty, type) => drawTile(g, (tx - t0x) * T, (ty - t0y) * T, T, type, colors), t0x, t0y, t0x + n - 1, t0y + n - 1);
      chunks.push({ c, x: cx * CHUNK, y: cy * CHUNK });
    }
    baked = map.version;
  }

  return {
    order, parallax: 1,
    /** @param {CanvasRenderingContext2D} ctx */
    draw(ctx, view, alpha, stats) {
      if (baked !== map.version) bake();
      for (const k of chunks) {
        const x = k.x - view.x, y = k.y - view.y;
        if (x > 640 || y > 360 || x + CHUNK < 0 || y + CHUNK < 0) continue;
        ctx.drawImage(k.c, x, y);
        if (stats) stats.drawCalls++;
      }
    },
  };
}

function drawTile(g, x, y, T, type, colors) {
  const col = colors[type] ?? '#ff00ff';
  if (type === 'ladder') {
    g.fillStyle = col;
    g.fillRect(x + 6, y, 3, T); g.fillRect(x + T - 9, y, 3, T);
    for (let i = 4; i < T; i += 8) g.fillRect(x + 6, y + i, T - 12, 2);
  } else if (type === 'oneway') {
    g.fillStyle = col; g.fillRect(x, y, T, 6);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 5, T, 1);
  } else if (type === 'hazard') {
    g.fillStyle = col;
    for (let i = 0; i < T; i += 8) { g.fillRect(x + i + 3, y + T - 12, 2, 12); g.fillRect(x + i + 1, y + T - 6, 6, 6); }
  } else {
    g.fillStyle = col; g.fillRect(x, y, T, T);
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x, y, T, 1);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, y + T - 1, T, 1); g.fillRect(x + T - 1, y, 1, T);
  }
}
