// The game's text styles: Cabin, a sans-serif bundled in assets/fonts/, in a few sizes. The style objects exist at
// once, so any draw function can import them; loadFonts() waits for the font files (until then, or if
// one is missing, the browser's own sans-serif stands in).

import { createTextFont } from '../engine.js';

const FAMILY = 'Cabin, system-ui, sans-serif';
const FILES = [[500, 'assets/fonts/cabin-500.woff2'], [700, 'assets/fonts/cabin-700.woff2']];

/** Sizes in game px (a 640x360 screen). Capital letters stand 7 px tall in `body`. */
export const FONTS = {
  small: createTextFont({ family: FAMILY, size: 8, weight: 500, height: 8, baseline: 6 }),
  body: createTextFont({ family: FAMILY, size: 10, weight: 500, height: 9, baseline: 7 }),
  big: createTextFont({ family: FAMILY, size: 18, weight: 500, height: 18, baseline: 14 }),
  clock: createTextFont({ family: FAMILY, size: 18, weight: 500, height: 18, baseline: 14, tabular: true }),
  huge: createTextFont({ family: FAMILY, size: 32, weight: 700, height: 27, baseline: 22 }),
};

/** Load the font files once per game. @returns {Promise<typeof FONTS>} */
export async function loadFonts(game) {
  game.fontsReady ??= Promise.all(FILES.map(([weight, url]) => game.assets.font(`font:${weight}`, 'Cabin', url, { weight: String(weight) })));
  await game.fontsReady;
  return FONTS;
}
