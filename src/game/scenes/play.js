// Play scene: loads a level and its strings and additions, builds the simulation (game/sim.js),
// steps it, and draws it: sky, decor, tiles, ramps, structure, sockets, items, raccoons, player,
// darkness (greybox lighting until M6), prompts and HUD. Lives at 0 pushes the game-over scene.
// Milestone: M2 (movement), M3 (carrying), M4 (health, raccoons, structure), M5 (bridge, pulley,
// board, wind, inherited additions from the save), M6 (theme sky and
// plates with parallax, lighting overlay, particles, foreground, HUD and bubbles), M7 (baked
// art kit for tiles, decor, props and creatures, Luke on his sprite sheet, procedural sound), M8 (Esc pushes the pause menu; level complete pushes its screen).
// Level 4: shed, generator, cables, breaker, lamp, fridge, frays and squirrels (art/draw-power.js), power debug.
// M15: the coyote, the winch, stair gates, the floodlight, the nest's fittings, the horn (art/draw-night.js); coyote and nest debug.
// M16: the sycamore, alley, truck, mud, board track, tower framing, zip line and the lumber cart (art/draw-express.js); express debug.
// M17: the cabin, the snow, the rain and the lightning (art/draw-storm.js); weather and cabin debug.
// Comic words, the red "!" on a threat and the missing-gloves sign (2026-12-23) draw at display size over the dark (art/word-fx.js, foe-alerts.js, luke-hands.js).
// M18: the elevator, the bunk room, guard rails and the fire pole (art/draw-fullhouse.js); elevator and old frame debug.
// M19: the workshop and the drum loft, the chain hoist, the neighbor in the yard (art/draw-workshop.js); noise, drums and workshop debug.
// M20: the television, the oven, the antenna and the seats (art/draw-movie.js); movie debug.
// M21: the hot tub, the hose, the leaves, the inspector and the pulse (art/draw-inspection.js, draw-pulse.js); hot tub, leaves and inspection debug.
// M9: the support debug view (key 5) over everything but the HUD; supports readout in the overlay.
// Demo mode (params.demo, game/demo/): the autopilot drives its own input, nothing is saved, any key returns to the title.

import { LAYER, createCamera, gradientLayer, createTileRenderer, createParticles, createLighting, createRng } from '../engine.js';
import { loadLevel } from '../levels.js';
import { drawPlayer, debugPlayer } from '../entities/player.js';
import { drawItems } from '../entities/material.js';
import { drawStations } from '../entities/stations.js';
import { drawSockets } from '../entities/socket.js';
import { drawRaccoons, debugRaccoons } from '../entities/raccoon.js';
import { drawNeighbor } from '../entities/neighbor.js';
import { drawPickups } from '../entities/pickups.js';
import { drawStructure, debugStructure } from '../systems/structure.js';
import { drawBridge, debugBridge } from '../entities/bridge.js';
import { drawPulley, debugPulley } from '../entities/pulley.js';
import { drawBirds, debugBirds } from '../entities/birds.js';
import { drawCoyotes, debugCoyotes } from '../entities/coyote.js';
import { drawAcorns, debugAcorns } from '../entities/acorns.js';
import { debugNest } from '../entities/nest.js';
import { drawExpressBack, drawExpressAdditions, drawCartsArt } from '../art/draw-express.js';
import { debugTrack } from '../entities/track.js';
import { debugCarts } from '../entities/cart.js';
import { debugZip } from '../entities/zipline.js';
import { debugDeliveries } from '../systems/deliveries.js';
import { drawCoyotesArt, drawWinchArt, drawGatesArt, drawFloodlightArt, drawNestArt } from '../art/draw-night.js';
import { drawCabin, drawStormFittings, drawLyingSnow, drawStormSky, drawFlash } from '../art/draw-storm.js';
import { drawBunkRoom, drawElevator, drawElevatorGate, drawRailsAndPole } from '../art/draw-fullhouse.js';
import { drawWorkshop, drawDrums, drawChainHoist, drawYardNeighbor } from '../art/draw-workshop.js';
import { drawMovieNight } from '../art/draw-movie.js';
import { debugMovie } from '../systems/movie.js';
import { drawInspectionBack, drawInspector } from '../art/draw-inspection.js';
import { debugHottub } from '../entities/hottub.js';
import { debugInspection } from '../systems/inspection.js';
import { debugLeaves } from '../systems/leaves.js';
import { debugDrums } from '../entities/drums.js';
import { debugWorkshop } from '../systems/workshop.js';
import { debugNoise } from '../systems/neighborAnger.js';
import { debugElevator } from '../entities/elevator.js';
import { debugPole } from '../entities/firepole.js';
import { debugRails } from '../systems/guardrails.js';
import { debugFrame } from '../systems/frame.js';
import { debugWeather } from '../systems/weather.js';
import { debugCabin } from '../systems/cabin.js';
import { drawBirdsArt, drawLootArt, drawTackleArt, drawLeaves } from '../art/draw-autumn.js';
import { drawRacks } from '../entities/rack.js';
import { drawBucket } from '../entities/bucket.js';
import { debugLoads } from '../systems/loads.js';
import { debugBoard } from '../entities/board.js';
import { debugWorkday } from '../systems/workday.js';
import { debugBolts } from '../systems/bolts.js';
import { debugObjectives } from '../systems/objectives.js';
import { debugPower } from '../systems/power.js';
import { debugLimbs, drawBranches } from '../entities/limb.js';
import { debugGrip } from '../systems/grip.js';
import { drawSupportsDebug, debugSupports } from '../systems/supports.js';
import { drawSquirrels, debugSquirrels } from '../entities/squirrel.js';
import { drawShed, drawPower, drawSquirrelsArt } from '../art/draw-power.js';
import { ITEM_COLOURS } from '../entities/player.js';
import { createEffects, drawForeground } from '../systems/effects.js';
import { loadTheme, skyAt, skyHigh } from '../art/themes.js';
import { createBackdrop } from '../art/backdrop.js';
import { additionsFor, inheritedFor, nextLevel, LEVEL_ORDER } from '../progression.js';
import { loadSave, writeSave, recordLevel, recordHeart, recordBolt } from '../save.js';
import { createSim } from '../sim.js';
import { createArtKit } from '../art/kit.js';
import { loadArt } from '../art/sprites.js';
import { createLukeView } from '../art/luke.js';
import { glovesOn } from '../art/luke-hands.js';
import { drawThreats } from '../art/foe-alerts.js';
import { createWordFx } from '../art/word-fx.js';
import { debugFoes } from '../systems/foes.js';
import * as ART from '../art/draw-world.js';
import { createSound } from '../systems/sound.js';
import { debugMusic } from '../systems/music.js';
import { createStrings } from '../ui/strings.js';
import { loadFonts } from '../ui/fonts.js';
import { createGameHud } from '../ui/hud-layout.js';
import { debugValues } from '../values.js';
import { VIEW } from '../tunables.js';
import { loadDemo, exitPressed } from '../demo/demo-mode.js';

const T_COMPLETE = 2.5; // s of banner before the level-complete screen (UI timing, not feel)
const TILE_COLOURS = { solid: '#5a4a3a', oneway: '#b08a5a', ladder: '#c8a070', hazard: '#d05a4a', shelter: '#3a4a3a', frame: 'rgba(0,0,0,0)', wall: 'rgba(0,0,0,0)' }; // M16: bare joists draw as framing (art/draw-express.js); M17: the cabin's walls (art/draw-storm.js)

export function createPlayScene(game) {
  let sim = null, layers = [], levelId = null, fx = null, shownComplete = false, demo = null;
  const addLayer = (l) => { layers.push(game.renderer.addLayer(l)); return l; };

  return {
    async enter(ctx, params = {}) {
      sim = null; fx = null; shownComplete = false; demo = null;
      levelId = params.level ?? 'level-01';
      game.music?.cue(levelId);
      const dm = params.demo ? await loadDemo(game, levelId) : null;
      const level = await loadLevel(levelId, game.assets);
      const table = await game.assets.json('strings:en', 'data/strings/en.json');
      const save = loadSave();
      const inherited = params.fresh ? inheritedFor(level.def, null) : inheritedFor(level.def, save);
      const additions = {};
      for (const id of additionsFor(level.def, inherited)) additions[id] = await game.assets.json(`addition:${id}`, `data/additions/${id}.json`);
      const camera = createCamera(VIEW, level.bounds);
      camera.snapTo(level.spawn.x, level.spawn.y - 60);
      game.camera = camera;
      const s = createSim({ level, T: game.tunables, input: dm?.input ?? game.input, rng: dm?.rng ?? game.rng, strings: createStrings(table, game.rng), additions, camera, inherited, hearts: params.fresh ? [] : save.hearts, bolts: params.fresh ? {} : save.bolts });
      dm?.attach(s);
      s.events.on('gameOver', () => (dm ? game.scenes.go('title') : game.scenes.push('gameOver', { level: levelId })));
      if (!dm) s.events.on('levelComplete', ({ applied }) => writeSave(recordLevel(loadSave(), levelId, applied, nextLevel(levelId))));
      if (!dm) s.events.on('heartContainer', ({ id }) => writeSave(recordHeart(loadSave(), id)));
      if (!dm) for (const [ev, what] of [['boltFound', 'found'], ['boltSet', 'set'], ['boltBack', 'back']]) s.events.on(ev, ({ id }) => writeSave(recordBolt(loadSave(), what, id)));
      if (LEVEL_ORDER.includes(levelId) && !dm) { const sv = loadSave(); sv.current = levelId; writeSave(sv); } // Continue resumes here
      // M6 rendering: theme sky + plates, lighting, particles, foreground, HUD
      const theme = await loadTheme(game.themeId ?? level.def.theme ?? 'afternoon', game.assets);
      const night = await loadTheme('night', game.assets);
      const fonts = await loadFonts(game), font = fonts.body;
      const presets = (await game.assets.json('fx:particles', 'data/fx/particles.json')) ?? {};
      const fxRng = createRng(0x7ee);
      const particles = createParticles({ capacity: 400, rand: fxRng.next, order: LAYER.PARTICLES });
      const lighting = createLighting({ width: VIEW.w, height: VIEW.h, order: LAYER.LIGHTING, maxLights: 48 });
      const effects = createEffects(s, { particles, lighting, presets, rand: fxRng.next });
      const hud = createGameHud(s, font, VIEW, fonts.clock); // Mike (2026-12-22): a bigger clock
      s.promptOpts.font = font;
      const viewY = level.bounds.h - VIEW.h;
      const altitude = () => { const C = s.T.camera; return Math.max(0, Math.min(1, (viewY - game.camera.y) / C.skyRange)); }; // M13: how far up the view is
      if (!theme.skies.day) addLayer(gradientLayer(() => skyHigh(skyAt(theme.def.sky, night.def.sky, s.values.light), altitude(), s.T.camera.skyStretch), LAYER.SKY));
      const backdrop = createBackdrop(theme, { viewY });
      backdrop.layers.forEach(addLayer);
      backdrop.update(s.values.light, s.clock.t, s.T.backdrop);
      // M7: baked art (greybox if baking fails), Luke's sheet, sound
      const kit = await bakeKit(game, level, theme.def);
      hud.setKit(kit);
      const lukeView = kit?.luke ? createLukeView(kit.luke, s) : null, words = createWordFx(s, kit?.words);
      const sound = game.sfx ? createSound(s, game.sfx) : null;
      if (kit) {
        addLayer({ order: LAYER.TREES, parallax: 1, draw: (c, v) => { ART.drawDecorArt(c, kit, s.world, v, s); drawShed(c, kit, s.world, v); drawExpressBack(c, s, v, kit); } });
        addLayer({ order: LAYER.NEIGHBORHOOD + 0.5, parallax: 1, draw: (c, v) => ART.drawNeighborArt(c, kit, s.neighbor, v, s.values.anger) });
      } else addLayer({ order: LAYER.TREES, parallax: 1, draw: (c, v) => { drawStations(c, s.world, v, 'back', s); drawShed(c, null, s.world, v); drawNeighbor(c, s.neighbor, v); drawExpressBack(c, s, v); } });
      addLayer(createTileRenderer(level.map, { colors: TILE_COLOURS, order: LAYER.TILES, paint: kit?.paint ?? null, density: VIEW.density }));
      addLayer({ order: LAYER.ADDITIONS, parallax: 1, draw: kit
        ? (c, v, a) => { drawWorkshop(c, kit, s, v); ART.drawRampsArt(c, kit, level.ramps, v); drawExpressAdditions(c, s, v, kit); drawDrums(c, kit, s, v); drawMovieNight(c, kit, s, v, s.t); drawCabin(c, kit, s, v); drawFullHouse(c, kit, s, v, a); ART.drawBridgeArt(c, kit, s, v); ART.drawPulleyArt(c, kit, s, v); drawChainHoist(c, kit, s, v); drawTackleArt(c, kit, s, v); drawWinchArt(c, kit, s, v, ITEM_COLOURS); drawGatesArt(c, s, v, kit); drawFloodlightArt(c, s, v, kit); drawNestArt(c, kit, s, v, s.t); ART.drawRackArt(c, kit, s, v); ART.drawBucketArt(c, kit, s, v); ART.drawDebrisArt(c, kit, s, v); ART.drawBranchesArt(c, kit, s, v); drawPower(c, kit, s, v, s.t); drawStormFittings(c, kit, s, v, s.t); drawInspectionBack(c, kit, s, v, s.t); drawLyingSnow(c, s, v); drawStructure(c, s, v, s.t, true); drawSockets(c, s.world, v, s.t, s.player.carry); }
        : (c, v, a) => { drawWorkshop(c, null, s, v); drawRamps(c, level.ramps, v); drawExpressAdditions(c, s, v); drawDrums(c, null, s, v); drawMovieNight(c, null, s, v, s.t); drawCabin(c, null, s, v); drawFullHouse(c, null, s, v, a); drawBridge(c, s, v); drawPulley(c, s, v, ITEM_COLOURS); drawChainHoist(c, null, s, v); drawWinchArt(c, null, s, v, ITEM_COLOURS); drawGatesArt(c, s, v); drawFloodlightArt(c, s, v); drawNestArt(c, null, s, v, s.t); drawRacks(c, s, v, ITEM_COLOURS); drawBucket(c, s, v); drawBranches(c, s, v); drawPower(c, null, s, v, s.t); drawStormFittings(c, null, s, v, s.t); drawInspectionBack(c, null, s, v, s.t); drawLyingSnow(c, s, v); drawStructure(c, s, v, s.t); drawSockets(c, s.world, v, s.t, s.player.carry); } });
      addLayer({ order: LAYER.ENTITIES, parallax: 1, draw: kit
        ? (c, v, a) => { ART.drawStationsArt(c, kit, s.world, v, s.player.action?.type === 'saw' ? s.player.action.target : null); ART.drawPickupsArt(c, kit, s.world, v, s.t); drawYardNeighbor(c, kit, s, v); drawInspector(c, kit, s, v, s.t); ART.drawItemsArt(c, kit, s.world, v, ITEM_COLOURS); drawCartsArt(c, s, v, kit); ART.drawRaccoonsArt(c, kit, s, v, s.t); drawSquirrelsArt(c, kit, s, v, s.t); drawAcorns(c, s, v, kit.icons); drawLootArt(c, s, v, s.t); drawBirdsArt(c, kit, s, v, s.t); drawCoyotesArt(c, kit, s, v, s.t); if (lukeView) lukeView.draw(c, s.player, v, a, kit); else drawPlayer(c, s.player, v, a); drawElevatorGate(c, kit, s, v, a); ART.drawRaccoonsArt(c, kit, s, v, s.t, true); }
        : (c, v, a) => { drawStations(c, s.world, v, 'front'); drawPickups(c, s.world, v, s.t); drawYardNeighbor(c, null, s, v); drawInspector(c, null, s, v, s.t); drawItems(c, s.world, v); drawCartsArt(c, s, v); drawRaccoons(c, s.world, v); drawSquirrels(c, s, v); drawAcorns(c, s, v); drawBirds(c, s, v); drawCoyotes(c, s, v); drawPlayer(c, s.player, v, a); drawElevatorGate(c, null, s, v, a); } });
      addLayer(particles);
      addLayer({ order: LAYER.FOREGROUND, parallax: 1, draw: (c, v) => { drawForeground(c, s, v, VIEW, kit?.bushes); drawLeaves(c, s, VIEW, v, s.t); } });
      if (s.weather) { // M17: the flash behind the land, the rain and snow in front of everything but the dark
        addLayer({ order: LAYER.SKY + 0.7, parallax: 0, draw: (c) => drawFlash(c, VIEW, lighting.flashT, effects.nearBolt, s.weather.sky.bolts) });
        addLayer({ order: LAYER.FOREGROUND + 0.5, parallax: 1, draw: (c, v) => drawStormSky(c, s, v, VIEW, s.t) });
      }
      addLayer(lighting);
      addLayer({ order: LAYER.HUD - 0.5, parallax: 1, draw: (c, v) => { if (game.showSupports) drawSupportsDebug(c, s, v); } }); // M9 debug: key 5
      addLayer({ order: LAYER.UI_FROM, parallax: 1, draw: (c, v) => { drawThreats(c, s, v, kit?.words.alert); lukeView?.drawCallout(c, s.player, v, kit); } });
      addLayer({ order: LAYER.HUD, parallax: 0, draw: (c, v) => { s.prompts.draw(c, v); hud.draw(c, v); dm?.draw(c, font, VIEW); } });
      addLayer({ order: LAYER.HUD + 0.1, parallax: 1, draw: (c, v) => words.draw(c, v, VIEW) }); // over the bubbles, so a blow is never lost among them
      fx = { effects, backdrop, hud, particles, lighting, lukeView, sound, kit, words };
      demo = dm; sim = s;
    },
    exit() { for (const l of layers) game.renderer.removeLayer(l); layers = []; },
    update(dt) {
      if (!sim) return;
      if (demo && exitPressed(game.input)) return game.scenes.go('title');
      demo?.feed(dt);
      sim.step(dt);
      if (fx) {
        const v = game.camera.viewAt(1);
        fx.backdrop.update(sim.values.light, sim.clock.t, sim.T.backdrop, sim.weather?.outage);
        fx.effects.update(dt, v, fx.backdrop); fx.hud.update(dt); fx.words.update(dt);
        const steps = fx.lukeView ? fx.lukeView.update(sim.player, dt, sim.T) : [];
        fx.sound?.update(dt, steps);
      }
      if (game.overlay.visible) { debugMusic(game.music, game.overlay); debugSim(sim, game.overlay); demo?.debug(game.overlay); if (fx) { game.overlay.section('RENDER'); { const b = fx.backdrop.phase; game.overlay.value('backdrop', `${b.from} > ${b.to} ${b.k.toFixed(2)} windows ${fx.backdrop.windows.toFixed(2)}`); } game.overlay.value('anim', fx.lukeView ? `${fx.lukeView.anim.name} ${fx.lukeView.anim.index}` : 'greybox'); game.overlay.value('hands', `${glovesOn(sim.player) ?? 'bare'}${fx.lukeView ? ` red ${fx.lukeView.hands.red(sim.player).toFixed(2)}` : ''}`); game.overlay.value('words', fx.words.words.map((w) => w.word).join(' ') || '-'); game.overlay.value('sound', `${fx.sound?.last ?? 'off'} voices ${game.sfx?.voices ?? 0}${game.mixer?.unlocked ? '' : ' (locked)'}`); if (fx.kit) game.overlay.value('baked', `${fx.kit.stats().count} in ${Math.round(fx.kit.stats().ms)} ms`); game.overlay.value('particles', fx.particles.live()); game.overlay.value('lights', `${fx.lighting.count} ambient ${fx.lighting.ambient.toFixed(2)}`); } }
      if (game.input.pressed('pause') && !sim.over && !demo) game.scenes.push('pause', { level: levelId });
      // after the in-level banner has had its moment, the level-complete screen (M8)
      if (sim.complete && !shownComplete && (sim.completeT ?? 0) > T_COMPLETE) { shownComplete = true; sim.completeScreen = true; game.scenes.push('levelComplete', { sim, demo: !!demo }); }
    },
    get sim() { return sim; },
    get levelId() { return levelId; },
    get demo() { return demo; },
    get player() { return sim?.player; },
  };
}

/** M18: Level 9's builds, over the stairs and the cabin. */
function drawFullHouse(c, kit, s, v, a) { drawBunkRoom(c, kit, s, v); drawRailsAndPole(c, kit, s, v); drawElevator(c, kit, s, v, a); }

/** Bake the art kit and load Luke's sheet; null (greybox) when anything fails. */
async function bakeKit(game, level, themeDef) {
  try {
    const art = await loadArt(game.assets);
    if (!art) { console.warn('[art] a sheet or texture is missing, drawing greybox'); return null; }
    return createArtKit(level, themeDef, art);
  } catch (e) {
    console.warn('[art] bake failed, drawing greybox', e);
    return null;
  }
}

function debugSim(sim, overlay) {
  debugValues(sim.values, overlay);
  overlay.meter('gust', sim.wind.gust, { color: '#5aa8f0' });
  debugPlayer(sim.player, overlay);
  debugBridge(sim, overlay);
  debugPulley(sim, overlay);
  debugLoads(sim, overlay);
  debugBoard(sim, overlay);
  debugRaccoons(sim.world, overlay);
  debugSquirrels(sim, overlay);
  debugAcorns(sim, overlay);
  debugBirds(sim, overlay);
  debugCoyotes(sim, overlay);
  debugFoes(sim, overlay);
  debugNest(sim, overlay);
  debugTrack(sim, overlay); debugCarts(sim, overlay); debugDeliveries(sim, overlay); debugZip(sim, overlay); // M16
  debugWeather(sim, overlay); debugCabin(sim, overlay); // M17
  debugElevator(sim, overlay); debugPole(sim, overlay); debugRails(sim, overlay); debugFrame(sim, overlay); // M18
  debugNoise(sim, overlay); debugDrums(sim, overlay); debugWorkshop(sim, overlay); // M19
  debugMovie(sim, overlay); // M20
  debugHottub(sim, overlay); debugLeaves(sim, overlay); debugInspection(sim, overlay); // M21
  debugPower(sim, overlay);
  debugStructure(sim, overlay);
  debugBolts(sim, overlay);
  debugSupports(sim, overlay);
  debugLimbs(sim, overlay);
  debugGrip(sim, overlay);
  debugObjectives(sim, overlay);
  debugWorkday(sim, overlay);
  const { world } = sim;
  for (const id of world.query('socket')) { const s = world.get(id, 'socket'); overlay.box(s.x, s.y - 40, s.w, 40, s.filled ? '#888' : '#9fd0ff'); overlay.label(s.x, s.y - 50, `${s.id} ${s.have}/${s.need}`); }
  for (const id of world.query('item', 'body')) { const b = world.get(id, 'body'); overlay.box(b.x, b.y, b.w, b.h, '#ff0'); }
  for (const id of world.query('pile')) { const p = world.get(id, 'pile'); overlay.label(p.x, p.y - 60, `${p.kind} x${p.count}`); }
  for (const r of sim.level.ramps) if (r.kind === 'stair') { overlay.label(r.x0 - 10, r.y0 + 2, 'W'); overlay.label(r.x1 - 10, r.y1 - 12, 'S'); }
  overlay.section('LEVEL');
  overlay.value('checkpoint', `${Math.round(sim.checkpoint.x)},${Math.round(sim.checkpoint.y)}`);
  overlay.value('applied', sim.applied.length);
  overlay.value('entities', world.count());
  if (sim.camera) { overlay.value('look', `${Math.round(sim.camera.lookY)} px`); overlay.value('altitude', (sim.values.altitude ?? 0).toFixed(2)); } // M13
}

function drawRamps(ctx, ramps, v) {
  for (const r of ramps) {
    if (r.walkable || r.art) continue; // the bridge draws itself (entities/bridge.js); M16: the board track (art/draw-express.js)
    const x0 = Math.round(r.x0 - v.x), y0 = Math.round(r.y0 - v.y), x1 = Math.round(r.x1 - v.x), y1 = Math.round(r.y1 - v.y);
    const base = Math.max(y0, y1);
    if (r.kind === 'terrain') { // a wedge of ground under the slope
      ctx.fillStyle = TILE_COLOURS.solid;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, base); ctx.lineTo(x0, base); ctx.closePath(); ctx.fill();
      continue;
    }
    ctx.fillStyle = '#b08a5a'; // stair: a plank ramp on posts
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 + 6); ctx.lineTo(x0, y0 + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a5a3a';
    const n = Math.max(1, Math.round(Math.abs(x1 - x0) / 32));
    for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; ctx.fillRect(Math.round(x) - 1, Math.round(y) + 6, 3, Math.max(0, base - Math.round(y) - 6)); }
  }
}
