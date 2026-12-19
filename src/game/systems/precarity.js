// Precarity: 0..1 from Luke's height above solid ground (precarity.start .. precarity.full px).
// Felt, never shown on the HUD: less acceleration (accelLoss), more wind exposure (windGain, read
// by systems/wind.js) and a slow camera sway (camSway px). Runs after carrying, which resets
// player.mods each step. Milestone: M5. M13: altitude (0..1, from `full` up to `ceiling`) keeps
// adding wind exposure and camera sway in tall levels.

import { FLAG } from '../engine.js';

/** px from the feet down to the first solid tile (or the map bottom). */
export function heightAboveGround(map, x, feetY) {
  const T = map.tileSize, tx = Math.floor(x / T);
  for (let ty = Math.max(0, Math.floor(feetY / T)); ty < map.height; ty++) if (map.flagsAt(tx, ty) & FLAG.SOLID) return ty * T - feetY;
  return map.pixelHeight - feetY;
}

export const precaritySystem = {
  name: 'precarity',
  update(sim) {
    const p = sim.player, P = sim.T.precarity;
    const h = heightAboveGround(sim.level.map, p.body.x + p.body.w / 2, p.body.y + p.body.h);
    p.heightUp = h;
    p.precarity = Math.max(0, Math.min(1, (h - P.start) / Math.max(1, P.full - P.start)));
    sim.values.precarity = p.precarity;
    p.altitude = Math.max(0, Math.min(1, (h - P.full) / Math.max(1, P.ceiling - P.full))); // M13: keeps rising in tall levels
    sim.values.altitude = p.altitude;
    p.mods.accel *= 1 - P.accelLoss * p.precarity;
    if (sim.camera) {
      const a = P.camSway * (p.precarity + P.altitudeSway * p.altitude) * (1 + (sim.values.wind ?? 0));
      sim.camera.sway.x = Math.sin(sim.t * 1.3) * a;
      sim.camera.sway.y = Math.sin(sim.t * 0.9 + 1) * a * 0.5;
    }
  },
};
