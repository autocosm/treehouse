// Layer helpers: solid colour or gradient sky, tiled parallax plate (mirror-tiled so seams always
// match), cached static canvas, and the spec's layer order constants.
// Milestone: M6. See docs/MILESTONES.md.

/** Spec draw order (docs/SPEC.md, "Graphics layering"). */
export const LAYER = Object.freeze({
  SKY: 1, DISTANT: 2, MIDGROUND: 3, NEIGHBORHOOD: 4, TREES: 5, TILES: 6, ADDITIONS: 7,
  ENTITIES: 8, PARTICLES: 9, FOREGROUND: 10, LIGHTING: 11, HUD: 12, DEBUG: 13,
});

/**
 * A background plate that scrolls with `parallax`, tiled sideways with every other copy mirrored so
 * seams always match. `y` is the plate's top on screen when the camera's top is at `viewY`; the
 * plate moves up / down by parallax as the camera does. The mirrored strip is built once.
 * @param {CanvasImageSource & {width: number, height: number}} image
 * @param {{order: number, parallax: number, y: number, viewY?: number, mirror?: boolean, alpha?: number}} opts
 */
export function plateLayer(image, { order, parallax, y, viewY = 0, mirror = true, alpha = 1 }) {
  let strip = null;
  const layer = {
    order, parallax: 0, alpha, // parallax handled here, so the renderer passes the raw view
    draw(ctx, view, a, stats) {
      if (!image?.width) return;
      if (!strip) strip = buildStrip(image, mirror);
      const w = strip.width;
      const off = ((Math.round(view.x * parallax) % w) + w) % w;
      const top = Math.round(y - (view.y - viewY) * parallax);
      ctx.save();
      ctx.globalAlpha = layer.alpha;
      for (let x = -off, end = viewSize(ctx).w; x < end; x += w) { ctx.drawImage(strip, x, top); if (stats) stats.drawCalls++; }
      ctx.restore();
    },
  };
  return layer;
}

/** Size of the drawing buffer in game pixels (the renderer scales the context by the screen's density). */
function viewSize(ctx) { const s = ctx.getTransform().a || 1; return { w: ctx.canvas.width / s, h: ctx.canvas.height / s }; }

function buildStrip(image, mirror) {
  const c = document.createElement('canvas');
  c.width = image.width * (mirror ? 2 : 1); c.height = image.height;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(image, 0, 0);
  if (mirror) { g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(image, 0, 0); }
  return c;
}

/** Linear blend of two '#rrggbb' colours (t 0..1). */
export function mixColor(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('');
}

/**
 * Vertical gradient sky, parallax 0 (screen space). `stops` is a list or a function returning one
 * (for a sky that changes with the clock); the cached canvas is rebuilt only when the stops change.
 * @param {[number, string][] | (() => [number, string][])} stops [offset 0..1, colour]
 * @param {number} order
 */
export function gradientLayer(stops, order) {
  let cache = null, key = '';
  return {
    order, parallax: 0,
    /** @param {CanvasRenderingContext2D} ctx */
    draw(ctx, view, alpha, stats) {
      const st = typeof stops === 'function' ? stops() : stops;
      const k = st.map((s) => s.join()).join('|');
      if (!cache || k !== key) {
        key = k;
        cache ??= document.createElement('canvas');
        const V = viewSize(ctx);
        cache.width = V.w; cache.height = V.h;
        const g = cache.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 0, cache.height);
        for (const [o, c] of st) grad.addColorStop(o, c);
        g.fillStyle = grad; g.fillRect(0, 0, cache.width, cache.height);
      }
      ctx.drawImage(cache, 0, 0);
      if (stats) stats.drawCalls++;
    },
  };
}
