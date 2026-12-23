// Darkness overlay at half resolution (320x180): filled with the ambient colour (white = no
// darkness), each light paints a soft radial cut-out back toward its colour, then the canvas is
// scaled up with smoothing on (soft light may blur) and multiplied over the world. flash() is a
// one-frame-ish lightning flash that decays. Lights are re-added after every update(), which clears them, so
// a step that is drawn twice (120 Hz screens) or never (slow machines) keeps the right set. Milestone: M6.

/**
 * @param {{width: number, height: number, maxLights?: number, order?: number, scale?: number}} opts
 */
export function createLighting({ width, height, maxLights = 24, order = 11, scale = 0.5 }) {
  const w = Math.round(width * scale), h = Math.round(height * scale);
  let canvas = null, g = null;
  const lights = [];
  const L = {
    order, parallax: 0,
    ambient: 0,               // 0 = daylight (overlay off) .. 1 = full darkness
    color: '#141032',         // darkness colour at ambient 1
    flashT: 0,
    get count() { return lights.length; },
    /** World-space light: radius px, intensity 0..1, colour of the light. */
    addLight(x, y, r, intensity = 1, color = '#fff4d8') { if (lights.length < maxLights) lights.push({ x, y, r, intensity, color }); },
    flash(strength = 1) { L.flashT = Math.max(L.flashT, strength); },
    /** Start a new step: drops the last step's lights. */
    update(dt) { lights.length = 0; L.flashT = Math.max(0, L.flashT - dt * 4); },
    draw(ctx, view, alpha, stats) {
      const amb = Math.max(0, L.ambient - L.flashT);
      if (amb <= 0.01) return;
      if (!canvas) { canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; g = canvas.getContext('2d'); }
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = mix('#ffffff', L.color, amb);
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        const x = (l.x - view.x) * scale, y = (l.y - view.y) * scale, r = l.r * scale;
        if (x < -r || y < -r || x > w + r || y > h + r) continue;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, rgba(l.color, l.intensity * amb));
        grad.addColorStop(1, rgba(l.color, 0));
        g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(canvas, 0, 0, width, height);
      ctx.restore();
      if (stats) stats.drawCalls++;
    },
  };
  return L;
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };
function mix(a, b, t) { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }
