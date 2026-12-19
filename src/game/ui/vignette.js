// The yard vignette behind the title and intermission screens: the dusk sky and plates with a slow
// parallax drift, then a baked yard (ground, the oak with a small treehouse, the playhouse) and Luke
// idling on his sheet. Built from the same bakers as the levels. `stage` 0..2 grows the treehouse for
// the intermission. Milestone: M8.

import { LAYER, gradientLayer, plateLayer, createAtlas, createAnimator, drawFrame, blit } from '../engine.js';
import { loadTheme, PLATE_ORDER, PLATE_PARALLAX } from '../art/themes.js';
import { bakeGroundTex, bakeTileArt } from '../art/bake-ground.js';
import { bakeOak } from '../art/bake-env.js';
import { PLAYHOUSE } from '../art/bake-props.js';

const GROUND = 322, W = 640, H = 360;

/**
 * Add the vignette layers to the renderer. @returns {Promise<{layers: object[], update(dt: number): void, stage: number}>}
 */
export async function addVignette(game, { theme: themeId = 'dusk', stage = 2 } = {}) {
  const theme = await loadTheme(themeId, game.assets);
  const A = theme.def.art ?? {};
  const layers = [];
  const add = (l) => { layers.push(game.renderer.addLayer(l)); return l; };
  add(gradientLayer(theme.def.sky, LAYER.SKY));
  if (theme.sky) add(plateLayer(theme.sky.image, { order: LAYER.SKY + 0.5, parallax: 0, y: theme.sky.y, viewY: 0 }));
  PLATE_ORDER.forEach((k, i) => { const p = theme.plates[k]; if (p) add(plateLayer(p.image, { order: LAYER.DISTANT + i, parallax: PLATE_PARALLAX[k], y: p.y, viewY: 0 })); });
  let yard = null, atlas = null, anim = null;
  try {
    yard = [0, 1, 2].map((s) => bakeYard(A, s));
    const json = await game.assets.json('atlas:luke', 'assets/sprites/luke.json');
    const image = json ? await game.assets.image('sprite:luke', 'assets/sprites/luke.png') : null;
    if (image?.width > 1) { atlas = createAtlas(image, json); anim = createAnimator(atlas, 'idle'); }
  } catch (e) { console.warn('[vignette] art failed, sky only', e); }
  const v = {
    layers, stage,
    update(dt) { anim?.update(dt); },
  };
  add({ order: LAYER.TREES, parallax: 0, draw: (ctx) => {
    if (yard) ctx.drawImage(yard[Math.max(0, Math.min(2, v.stage))], 0, 0);
    if (anim) drawFrame(ctx, atlas, anim.frame(), 252, GROUND + 1, false);
  } });
  return v;
}

/** Ground strip, oak, treehouse (bigger each stage), playhouse. One 640x360 canvas. */
function bakeYard(A, stage) {
  const tex = bakeGroundTex(A), tiles = bakeTileArt(32);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const oak = bakeOak({ x: 500, y: GROUND, trunkW: 50, canopyY: 110 - stage * 8, canopyW: 300 + stage * 30, canopyH: 180 + stage * 14 }, A);
  g.drawImage(oak.trunk, oak.x, oak.y);
  g.drawImage(oak.canopy, oak.x, oak.y);
  // the treehouse: decks on posts around the trunk, a ladder; it grows with the stage
  const decks = [[420, 214, 4], [520, 180, 3], [360, 150, 3]].slice(0, stage + 1);
  for (const [x, y, n] of decks) {
    for (const px of [x + 4, x + n * 32 - 8]) { g.fillStyle = '#5a3e2a'; g.fillRect(px, y + 9, 4, GROUND - y - 9); g.fillStyle = '#8a6a44'; g.fillRect(px, y + 9, 1, GROUND - y - 9); }
    for (let i = 0; i < n; i++) g.drawImage(tiles.deck[i % tiles.deck.length], x + i * 32, y);
  }
  for (let y = decks[0][1]; y < GROUND; y += 32) g.drawImage(tiles.ladder[0], 404, y, 32, Math.min(32, GROUND - y));
  blit(g, PLAYHOUSE(), 92, GROUND - 113);
  for (let x = 0; x < W; x += 256) { // ground: grass lip over soil
    g.drawImage(tex.soilImg, 0, 0, 256, H - GROUND, x, GROUND, 256, H - GROUND);
    g.drawImage(tex.lipImg, x, GROUND - 8);
  }
  return c;
}
