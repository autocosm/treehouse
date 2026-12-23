// The backdrop: the sky and the three land plates (valley, town, street), changing with the clock.
// Each part of the day (dawn, morning, day, evening, night) has its own sky picture and a tint for the land;
// two parts at a time are blended, and windows light up as it gets dark. The valley and the town
// sink more slowly than the street when the camera climbs, so height opens up a view. The tinted
// copies are baked when they are needed and dropped after. Draw side only. See docs/ASSETS.md, "Plates".

import { LAYER, plateLayer } from '../engine.js';
import { dayPhase, PLATE_ORDER, PLATE_PARALLAX } from './themes.js';

/**
 * @param {Awaited<ReturnType<import('./themes.js').loadTheme>>} theme
 * @param {{viewY?: number}} opts the camera's top when it stands at the bottom of the level
 */
export function createBackdrop(theme, { viewY = 0 } = {}) {
  const skies = theme.skies, tints = theme.def.tint ?? {}, baked = new Map();
  const skyOf = (p) => skies[p] ?? skies.day ?? null;
  const landOf = (k, p) => {
    const { image, early } = theme.plates[k], img = early && (p === 'dawn' || p === 'morning') ? early : image;
    if (!tints[p]) return img;
    const key = `${k}:${p}`;
    if (!baked.has(key)) baked.set(key, tinted(img, tints[p], p === 'night' ? theme.def.moonlit?.[k] : null));
    return baked.get(key);
  };
  const sky = skies.day ? plateLayer(skies.day, { order: LAYER.SKY + 0.5, parallax: 0, y: 0, viewY }) : null;
  const land = PLATE_ORDER.map((k, i) => {
    const p = theme.plates[k];
    return p && { k, lit: p.lit, layer: plateLayer(p.image, { order: LAYER.DISTANT + i, parallax: PLATE_PARALLAX[k], y: p.y, viewY, mirror: p.mirror }) };
  }).filter(Boolean);
  const B = {
    layers: [...(sky ? [sky] : []), ...land.map((l) => l.layer)],
    phase: { from: 'day', to: 'day', k: 0 },
    windows: 0,
    /** @param {number} light 0..1 @param {number} t time of day 0..1 @param {object} T tunables.backdrop @param {boolean} [outage] M17: the street's power is out */
    update(light, t, T, outage = false) {
      const ph = B.phase = dayPhase(light, t, T, !!skies.morning);
      B.windows = outage ? 0 : Math.max(0, Math.min(1, (T.windowsAt - light) / T.windowsFade));
      const main = ph.k >= 1 ? ph.to : ph.from, fade = ph.k > 0 && ph.k < 1;
      if (sky) { sky.image = skyOf(main); sky.over = fade && skyOf(ph.to) !== sky.image ? [{ image: skyOf(ph.to), alpha: ph.k }] : []; }
      for (const l of land) {
        l.layer.image = landOf(l.k, main);
        l.layer.parallaxY = T[`${l.k}Y`];
        l.layer.over = [];
        if (fade && landOf(l.k, ph.to) !== l.layer.image) l.layer.over.push({ image: landOf(l.k, ph.to), alpha: ph.k });
        if (l.lit) l.layer.over.push({ image: l.lit, alpha: B.windows });
      }
      for (const key of baked.keys()) if (![ph.from, ph.to].includes(key.split(':')[1])) baked.delete(key); // keep two parts of the day at most
    },
    /** How far the light is a sunrise's (0..1): the picture is drawn lighter than the clock's light alone would have it. */
    get dawn() { const { from, to, k } = B.phase; return to === 'dawn' ? k : from === 'dawn' ? 1 - k : 0; },
    /** The moon's place on screen (game px) and how bright it is, for the lighting pass; null when the night sky has none. */
    moon() {
      const m = theme.def.moon, k = B.phase.to === 'night' ? B.phase.k : 0;
      return m && k > 0 ? { x: m[0], y: m[1], k } : null;
    },
  };
  return B;
}

/** A copy of a plate multiplied by a colour, then lifted by a haze colour if there is one; its clear parts stay clear. */
function tinted(img, colour, lift = null) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height; c.density = img.density;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height);
  if (lift) { g.globalCompositeOperation = 'screen'; g.fillStyle = lift; g.fillRect(0, 0, c.width, c.height); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0);
  return c;
}
