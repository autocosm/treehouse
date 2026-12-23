// Loads images, JSON and fonts with progress. A missing file never throws: images resolve to a
// coloured-box fallback and the failure is logged once. Milestone: M1.

import { fallbackImage } from './fallback.js';

/** @param {{base?: string}} [opts] */
export function createLoader({ base = '' } = {}) {
  const store = new Map();
  const pending = new Set();
  let total = 0, done = 0;

  function track(key, promise) {
    total++;
    const p = promise.then((v) => { store.set(key, v); return v; }).finally(() => { done++; pending.delete(p); });
    pending.add(p);
    return p;
  }

  return {
    /** @returns {Promise<CanvasImageSource>} */
    image(key, url, fallback = { w: 32, h: 32, color: '#ff00ff' }) {
      return track(key, new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => { console.warn(`[assets] missing image ${url}, using fallback`); resolve(fallbackImage(fallback.w, fallback.h, fallback.color, key)); };
        img.src = base + url;
      }));
    },
    /** @returns {Promise<any>} resolves to null if the file is missing or invalid */
    json(key, url) {
      // revalidate: data must match the code just deployed (a stale cached level JSON can't mix with new code)
      return track(key, fetch(base + url, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .catch((e) => { console.warn(`[assets] could not load ${url} (${e})`); return null; }));
    },
    /** Load a font file and register it as `family`. @returns {Promise<FontFace|null>} null if missing: text then uses the next family in the CSS list */
    font(key, family, url, descriptors = {}) {
      const face = new FontFace(family, `url("${base + url}")`, descriptors);
      return track(key, face.load().then((f) => { document.fonts.add(f); return f; })
        .catch((e) => { console.warn(`[assets] could not load font ${url} (${e})`); return null; }));
    },
    get: (key) => store.get(key),
    has: (key) => store.has(key),
    progress: () => (total ? done / total : 1),
    all: () => Promise.all([...pending]).then(() => {}),
  };
}
