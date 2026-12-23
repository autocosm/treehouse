// Engines 4-7 · Tilemap, Collision, Physics, Verlet (+ wind field, M13 flexing surfaces, M16 rides). Public API.
export { createTilemap, FLAG, TYPE_FLAGS } from './tilemap.js';
export { moveAndCollide, groundBelow, overlaps } from './collision.js';
export { normalizeRamp, rampHeightAt, rampUpDir, rampClimbSign, rampEndNear, rampFootNear, terrainUnder, snapToRamp, rampSurface } from './slopes.js';
export { createBody, snapshot, integrate, combineModifiers, lerpPos } from './physics.js';
export { createChain, stepChain, applyLoad, chainSway, heightAt as chainHeightAt, slopeAt as chainSlopeAt } from './verlet.js';
export { createWind } from './wind.js';
export { createWeather } from './weather.js'; // M17: rain, snow, lightning, wetness, ice
export { createFlex, stepFlex } from './flex.js';
export { createLine, lineY, lineSlope, stepAlong, surfaceY } from './ride.js'; // M16: zip lines, wheels on the ground
