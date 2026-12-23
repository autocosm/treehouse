// The drawn sprite sheets (assets/sprites/, made by tools/art/sprites/): creature atlases, Luke's hands
// (gloves and sore skin, laid over his frames), and sheets of named rects cut into their own canvases
// at load: props, buildings and people; vehicles and storm gear; the drum loft and the workshop (M19); movie night (M20); the final inspection (M21); the comic words; hearts and acorns.
// Every sheet holds 2 image pixels per game pixel (hearts 4, for the HUD's display resolution). Milestone: art pass 2.

import { createAtlas } from '../engine.js';
import { loadTextures, ready } from './textures.js';

const SHEETS = ['luke', 'raccoon', 'coyote', 'squirrel', 'crow', 'hawk', 'neighbor', 'luke_show', 'family', 'inspector'];
let art = null;

/**
 * Load every sheet and texture once. @param {ReturnType<import('../engine.js').createLoader>} assets
 * @returns {Promise<{props: Record<string, HTMLCanvasElement>, words: Record<string, HTMLCanvasElement>, icons: Record<string, HTMLCanvasElement>, hands: HTMLImageElement, [atlas: string]: object}|null>} null when a file is missing
 */
export async function loadArt(assets) {
  if (art) return art;
  const sheet = async (name) => {
    const json = await assets.json(`atlas:${name}`, `assets/sprites/${name}.json`);
    const image = json ? await assets.image(`sprite:${name}`, `assets/sprites/${name}.png`) : null;
    return image?.src ? { image, json } : null; // the loader's fallback box has no src
  };
  const [props, gear, soundcheck, movienight, inspection, words, hearts, hands, showHands, ...atlases] = await Promise.all([sheet('props'), sheet('gear'), sheet('soundcheck'), sheet('movienight'), sheet('inspection'), sheet('words'), sheet('hearts'),
    assets.image('sprite:luke_hands', 'assets/sprites/luke_hands.png'), assets.image('sprite:luke_show_hands', 'assets/sprites/luke_show_hands.png'), ...SHEETS.map(sheet), loadTextures(assets)]);
  if (!props || !gear || !soundcheck || !movienight || !inspection || !showHands?.src || !words || !hearts || !hands?.src || !ready() || atlases.slice(0, SHEETS.length).some((a) => !a)) return null;
  const icons = cutRects(hearts);
  art = { props: { ...cutRects(props), ...cutRects(gear), ...cutRects(soundcheck), ...cutRects(movienight), ...cutRects(inspection), heart: icons.big }, words: cutRects(words), icons, hands, showHands };
  SHEETS.forEach((n, i) => { art[n] = createAtlas(atlases[i].image, atlases[i].json); });
  return art;
}

function cutRects({ image, json }) {
  const out = {};
  for (const [name, r] of Object.entries(json.rects)) {
    const c = document.createElement('canvas');
    c.width = r.w; c.height = r.h; c.density = json.meta.density ?? 1;
    c.getContext('2d').drawImage(image, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    out[name] = c;
  }
  return out;
}

/** A copy of an image with a colour multiplied over it (theme light on the house). */
export function tinted(img, hex, alpha = 1) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height; c.density = img.density;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = hex; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(img, 0, 0);
  return c;
}

/**
 * Just the window glass of a building (its blue pixels) as warm lamplight, to lay over it after dark.
 * @param {[number, number, number, number][]|null} [panes] only inside these boxes (px: x, y, w, h), for a building with other blue parts
 */
export function litWindows(img, panes = null) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height; c.density = img.density;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data; // once, at load
  const inPane = (n) => { if (!panes) return true; const x = (n % c.width) / img.density, y = Math.floor(n / c.width) / img.density; return panes.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h); };
  for (let p = 0; p < d.length; p += 4) {
    const glass = d[p + 3] > 0 && d[p + 2] > d[p] + 12 && d[p + 1] > d[p] - 4 && inPane(p / 4), l = (d[p] + d[p + 1] + d[p + 2]) / 765;
    if (!glass) { d[p + 3] = 0; continue; }
    d[p] = 255; d[p + 1] = 175 + l * 90; d[p + 2] = 70 + l * 130;
  }
  g.putImageData(id, 0, 0);
  return c;
}

/** The frame of a looping clip at time t (s), at `rate` times its speed. */
export function frameAt(atlas, clip, t, rate = 1) {
  const F = atlas.anim(clip).frames, total = F.reduce((s, f) => s + f.ms, 0);
  let ms = (((t * rate * 1000) % total) + total) % total;
  for (const f of F) { if (ms < f.ms) return f; ms -= f.ms; }
  return F[F.length - 1];
}
