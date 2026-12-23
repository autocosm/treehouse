// Themes (data/themes/*.json): sky gradient stops, land plates (assets/plates/<set>/ with plates.json
// placement), the skies for each part of the day (assets/plates/skies/), tints, and the `art` palette.
// loadTheme() fetches the JSON and the pictures (a missing one is skipped, never fatal). skyAt()
// blends the gradient sky, the fallback under the pictures, toward night; dayPhase() says which two
// parts of the day to blend and how far. art/backdrop.js draws them. A theme drawn
// for the evening can hold a `morning` too: its sky, and the same land in morning light. Milestone: M6, seasons 2026-12.

import { mixColor } from '../engine.js';

export const PLATE_ORDER = ['far', 'town', 'near']; // back to front (sky is drawn separately)
/** Sideways parallax per plate: the valley, the town, the street (spec "Graphics layering"). */
export const PLATE_PARALLAX = { far: 0.1, town: 0.3, near: 0.5 };
/** Parts of the day. `morning` is only for a set drawn for the evening (its `day` is the low sun): what the hours before it look like. */
export const PHASES = ['dawn', 'morning', 'day', 'evening', 'night'];

/**
 * @param {string} name
 * @param {ReturnType<import('../engine.js').createLoader>} assets
 * @returns {Promise<{def: object, plates: Record<string, {image: object, lit: object|null, early?: object|null, y: number, mirror: boolean}>, skies: Record<string, object>}>}
 */
export async function loadTheme(name, assets) {
  const def = (await assets.json(`theme:${name}`, `data/themes/${name}.json`).catch(() => null)) ?? { id: name, sky: [[0, '#5a9ad8'], [1, '#cfe6f4']] };
  const out = { def, plates: {}, skies: {} };
  const picture = async (path, density) => {
    const img = await assets.image(`plate:${path}`, `assets/plates/${path}.png`, { w: 1, h: 1, color: 'rgba(0,0,0,0)' });
    if (!img?.width || img.width <= 1) return null;
    img.density = density;
    return img;
  };
  await Promise.all(PHASES.map(async (p) => { const s = def.skies?.[p]; if (s) out.skies[p] = await picture(`skies/${s}`, 2); }));
  if (!def.plates) return out;
  const place = await assets.json(`plates:${def.plates}`, `assets/plates/${def.plates}/plates.json`).catch(() => null);
  await Promise.all(PLATE_ORDER.map(async (k) => {
    const at = place?.[k], image = at && await picture(`${def.plates}/${k}`, place.density ?? 1);
    if (image) out.plates[k] = { image, y: at.y, mirror: at.mirror ?? true, lit: at.lit ? await picture(`${def.plates}/${k}_lit`, place.density ?? 1) : null,
      early: place.morning ? await picture(`${def.plates}/${k}_morning`, place.density ?? 1) : null };
  }));
  return out;
}

/**
 * The two parts of the day to blend for this light and time, and how far toward the second (0..1).
 * Full day above `dayAt`; low light is dawn before noon and evening after it; night below `nightAt`.
 * With `early` (the theme has a morning of its own) the day starts as `morning` and turns into `day`
 * between morningUntil and dayFrom.
 * @param {number} light 0..1 @param {number} t time of day 0..1
 * @param {{dayAt: number, lowAt: number, nightAt: number, morningUntil?: number, dayFrom?: number}} B @param {boolean} [early]
 * @returns {{from: string, to: string, k: number}}
 */
export function dayPhase(light, t, B, early = false) {
  const low = t < 0.5 ? 'dawn' : 'evening', c = (v) => Math.max(0, Math.min(1, v));
  if (light < B.lowAt) return { from: low, to: 'night', k: c((B.lowAt - light) / (B.lowAt - B.nightAt)) };
  const turn = early ? c((t - B.morningUntil) / (B.dayFrom - B.morningUntil)) : 1;
  if (light >= B.dayAt && turn > 0 && turn < 1) return { from: 'morning', to: 'day', k: turn };
  return { from: turn < 0.5 ? 'morning' : 'day', to: low, k: c((B.dayAt - light) / (B.dayAt - B.lowAt)) };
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
