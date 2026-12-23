// Tile drawing: pre-renders the geometry layer into 512 px chunk canvases, so a frame costs a few
// drawImage calls instead of ~720 tile draws. Chunks re-bake when the map's version changes
// (an addition patched it). Greybox colours per type, or a `paint` hook that draws tiles itself
// (M7: the game paints grass, soil and deck planks). Chunks bake at `density` canvas pixels per game
// pixel and are cut to the tiles they hold, to save memory. Milestone: M2, M7 (paint hook).

const CHUNK = 512;
const LIP = 8; // px a tile may paint above its own top (grass)

/**
 * @param {ReturnType<import('../world/tilemap.js').createTilemap>} map
 * @param {{colors: Record<string, string>, order: number,
 *   paint?: ((g: CanvasRenderingContext2D, x: number, y: number, T: number, type: string, tx: number, ty: number, map: object) => boolean)|null}} opts
 *   density?: number (canvas pixels per game pixel)
 *   paint returns true when it drew the tile; false falls back to the greybox colour.
 */
export function createTileRenderer(map, { colors, order, paint = null, density = 1 }) {
  const T = map.tileSize;
  const cols = Math.ceil(map.pixelWidth / CHUNK), rows = Math.ceil(map.pixelHeight / CHUNK);
  let chunks = [], baked = -1;

  function bake() {
    chunks = [];
    const n = CHUNK / T;
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
      const list = [];
      map.forEach((tx, ty, type) => { if (type !== 'empty') list.push([tx, ty, type]); }, cx * n, cy * n, cx * n + n - 1, cy * n + n - 1);
      if (!list.length) continue; // open air needs no canvas
      const txs = list.map((t) => t[0]), tys = list.map((t) => t[1]);
      const x0 = Math.min(...txs), y0 = Math.min(...tys), w = (Math.max(...txs) - x0 + 1) * T, h = (Math.max(...tys) - y0 + 1) * T + LIP;
      const c = document.createElement('canvas');
      c.width = w * density; c.height = h * density;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.scale(density, density);
      for (const [tx, ty, type] of list) {
        const x = (tx - x0) * T, y = (ty - y0) * T + LIP;
        if (!paint || !paint(g, x, y, T, type, tx, ty, map)) drawTile(g, x, y, T, type, colors);
      }
      chunks.push({ c, x: x0 * T, y: y0 * T - LIP, w, h });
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
        if (x > ctx.canvas.width / density || y > ctx.canvas.height / density || x + k.w < 0 || y + k.h < 0) continue;
        ctx.drawImage(k.c, x, y, k.w, k.h);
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
