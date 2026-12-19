// Themes (data/themes/*.json): sky gradient stops, plate set (assets/plates/<theme>/ with
// plates.json placement), haze, ambient darkness and grade. loadTheme() fetches the JSON and the
// plate PNGs (a missing plate is skipped, never fatal). skyAt() blends the day sky toward the night
// theme as light falls, so the clock drives the sky. Milestone: M6.

import { mixColor } from '../engine.js';

export const PLATE_ORDER = ['far', 'town', 'near']; // back to front (sky is drawn separately)
/** Parallax per plate: distant hills, the neighborhood, near trees (spec "Graphics layering"). */
export const PLATE_PARALLAX = { far: 0.1, town: 0.3, near: 0.5 };

/**
 * @param {string} name
 * @param {ReturnType<import('../engine.js').createLoader>} assets
 * @returns {Promise<{def: object, plates: Record<string, {image: object, y: number}>, sky: object|null}>}
 */
export async function loadTheme(name, assets) {
  const def = (await assets.json(`theme:${name}`, `data/themes/${name}.json`).catch(() => null)) ?? { id: name, sky: [[0, '#5a9ad8'], [1, '#cfe6f4']] };
  const out = { def, plates: {}, sky: null };
  if (!def.plates) return out;
  const place = await assets.json(`plates:${name}`, `${def.plates}plates.json`).catch(() => null);
  if (!place) return out;
  for (const k of ['sky', ...PLATE_ORDER]) {
    if (!place[k]) continue;
    const img = await assets.image(`plate:${name}:${k}`, `${def.plates}${k}.png`, { w: 1, h: 1, color: 'rgba(0,0,0,0)' });
    if (!img?.width || img.width <= 1) continue;
    if (k === 'sky') out.sky = { image: img, y: place.sky.y ?? 0 };
    else out.plates[k] = { image: img, y: place[k].y };
  }
  return out;
}

/** Colour of a gradient at offset o (0..1). */
export function sampleStops(stops, o) {
  if (o <= stops[0][0]) return stops[0][1];
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i], [b, cb] = stops[i + 1];
    if (o <= b) return mixColor(ca, cb, (o - a) / (b - a || 1));
  }
  return stops[stops.length - 1][1];
}

/**
 * Sky stops for the current light: the day theme's sky, mixed toward the night sky as light drops.
 * @param {[number, string][]} day @param {[number, string][]} night @param {number} light 0..1
 */
export function skyAt(day, night, light) {
  const t = Math.max(0, Math.min(1, (0.75 - light) / 0.6)); // full day sky from light 0.75 up
  return [0, 0.5, 1].map((o) => [o, mixColor(sampleStops(day, o), sampleStops(night, o), t)]);
}

/**
 * M13: the sky higher up a tall level. Pushes the gradient's stops down by altitude a (0..1) so the
 * upper colour fills more of the view; quantised so the cached gradient isn't rebuilt every frame.
 */
export function skyHigh(stops, a, stretch) {
  const q = Math.round(a * 20) / 20;
  return q ? stops.map(([o, c]) => [Math.min(1, o * (1 + q * stretch)), c]) : stops;
}

/** Daylight plate alpha: AI plates fade out toward night (night stays the gradient + lighting). */
export const plateAlpha = (light) => Math.max(0.25, Math.min(1, (light - 0.1) / 0.5));
