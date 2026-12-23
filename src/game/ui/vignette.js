// The yard vignette behind the title and intermission screens: the dusk sky and plates with a slow
// parallax drift, then a baked yard (ground, the oak with a small treehouse, the playhouse) and Luke
// idling on his sheet. Built from the same bakers as the levels. `stage` 0..2 grows the treehouse for
// the intermission. Milestone: M8.

import { LAYER, gradientLayer, plateLayer, createAnimator, drawFrame, blit, stand, blitPart } from '../engine.js';
import { loadTheme, PLATE_ORDER, PLATE_PARALLAX } from '../art/themes.js';
import { bakeGroundTex, bakeTileArt, drawDeck, DECK } from '../art/bake-ground.js';
import { bakeOak } from '../art/bake-trees.js';
import { timberImg } from '../art/bake-props.js';
import { loadArt } from '../art/sprites.js';
import { DENSITY } from '../art/pixelbuffer.js';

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
    const art = await loadArt(game.assets);
    if (art) { yard = [0, 1, 2].map((s) => bakeYard(A, s, art)); atlas = art.luke; anim = createAnimator(atlas, 'idle'); }
  } catch (e) { console.warn('[vignette] art failed, sky only', e); }
  const v = {
    layers, stage,
    update(dt) { anim?.update(dt); },
  };
  add({ order: LAYER.TREES, parallax: 0, draw: (ctx) => {
    if (yard) blit(ctx, yard[Math.max(0, Math.min(2, v.stage))], 0, 0);
    if (anim) drawFrame(ctx, atlas, anim.frame(), 252, GROUND + 1, false);
  } });
  return v;
}

/** Ground strip, oak, treehouse (bigger each stage), playhouse. One 640x360 canvas. */
function bakeYard(A, stage, art) {
  const tex = bakeGroundTex(A), tiles = bakeTileArt(32);
  const c = document.createElement('canvas');
  c.width = W * DENSITY; c.height = H * DENSITY; c.density = DENSITY;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.scale(DENSITY, DENSITY);
  const oak = bakeOak({ x: 500, y: GROUND, trunkW: 50, canopyY: 110 - stage * 8, canopyW: 300 + stage * 30, canopyH: 180 + stage * 14 }, A);
  blit(g, oak.trunk, oak.x, oak.y); blit(g, oak.canopy, oak.x, oak.y);
  // the treehouse: decks on posts around the trunk, a ladder; it grows with the stage
  const decks = [[420, 214, 4], [520, 180, 3], [360, 150, 3]].slice(0, stage + 1);
  for (const [x, y, n] of decks) {
    const under = y + DECK.floor + DECK.joist;
    for (const px of [x + 5, x + n * 32 - 15]) blit(g, timberImg(10, GROUND - under, 1), px, under);
    drawDeck(g, tiles.deck, x / 32 | 0, x, y, n, 32, [true, true]);
  }
  for (let y = decks[0][1]; y < GROUND; y += 32) blitPart(g, tiles.ladder, 0, 0, 32, Math.min(32, GROUND - y), 388, y);
  stand(g, art.props.playhouse, 150, GROUND + 1);
  for (let x = 0; x < W; x += 256) { // ground: grass lip over soil
    blitPart(g, tex.soilImg, 0, 0, 256, H - GROUND, x, GROUND);
    blit(g, tex.lipImg, x, GROUND - 8);
  }
  return c;
}
