// Layer helpers: solid colour or gradient sky, tiled parallax plate (mirror-tiled so seams always
// match), and the spec's layer order constants.
// Milestone: M6. See docs/MILESTONES.md.

/** Spec draw order (docs/SPEC.md, "Graphics layering"). */
export const LAYER = Object.freeze({
  SKY: 1, DISTANT: 2, MIDGROUND: 3, NEIGHBORHOOD: 4, TREES: 5, TILES: 6, ADDITIONS: 7,
  ENTITIES: 8, PARTICLES: 9, FOREGROUND: 10, LIGHTING: 11, UI_FROM: 11.5, HUD: 12, DEBUG: 13, // from UI_FROM up, layers draw at display resolution (renderer.drawUi)
});

/**
 * A background plate that scrolls with `parallax`, tiled sideways with every other copy mirrored so seams
 * always match (`mirror: false` for a strip whose own ends meet). `y` is the plate's top on screen
 * when the camera's top is at `viewY`; the plate moves up / down by `parallaxY` as the camera does.
 * All sizes are game px; an image may hold `density` pixels per game pixel.
 * The layer's `image`, `alpha`, `parallaxY` and `over` may change at any time. `over` is a list of
 * { image, alpha } drawn on the plate in the same place: a second time of day fading in, lit windows.
 * @param {CanvasImageSource & {width: number, height: number, density?: number}} image
 * @param {{order: number, parallax: number, parallaxY?: number, y: number, viewY?: number, mirror?: boolean, alpha?: number}} opts
 */
export function plateLayer(image, { order, parallax, parallaxY = parallax, y, viewY = 0, mirror = true, alpha = 1 }) {
  const layer = {
    order, parallax: 0, alpha, image, parallaxY, over: [], // parallax handled here, so the renderer passes the raw view
    draw(ctx, view, a, stats) {
      if (!layer.image?.width) return;
      const d = layer.image.density ?? 1, w = layer.image.width / d, period = mirror ? w * 2 : w;
      const snap = (v) => Math.round(v * d) / d;
      const off = snap((((view.x * parallax) % period) + period) % period);
      const top = snap(y - (view.y - viewY) * layer.parallaxY), V = viewSize(ctx), end = V.w;
      if (top >= V.h) return;
      ctx.save();
      for (const p of [{ image: layer.image, alpha: layer.alpha }, ...layer.over]) {
        if (!p.image?.width || p.alpha <= 0.004) continue;
        ctx.globalAlpha = p.alpha;
        for (let x = -off, flip = false; x < end; x += w, flip = mirror && !flip) {
          if (x + w <= 0) continue;
          if (stats) stats.drawCalls++;
          if (!flip) { ctx.drawImage(p.image, x, top, w, p.image.height / d); continue; }
          ctx.save(); ctx.translate(x + w, top); ctx.scale(-1, 1); ctx.drawImage(p.image, 0, 0, w, p.image.height / d); ctx.restore();
        }
      }
      ctx.restore();
    },
  };
  return layer;
}

/** Size of the drawing buffer in game pixels (the renderer scales the context by the screen's density). */
function viewSize(ctx) { const s = ctx.getTransform().a || 1; return { w: ctx.canvas.width / s, h: ctx.canvas.height / s }; }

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
