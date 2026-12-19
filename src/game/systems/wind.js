// Wind for the level (engine/world/wind.js, seeded from the level JSON): sets values.wind and
// Luke's horizontal push. Exposure: open ground, more with precarity (height), most on the bridge;
// a shelter tile behind Luke blocks it; bracing on the railing cancels the push. Milestone: M5.

import { createWind, FLAG } from '../engine.js';
import { onBridge } from '../entities/bridge.js';

/** @param {object} def level JSON `wind` block (or undefined = still air) */
export function createLevelWind(def) {
  return createWind({ seed: def?.seed ?? 1, base: def?.base ?? 0, gusts: def?.gusts ?? [], dir: def?.dir ?? 1 });
}

/** 0 sheltered .. groundExposure on open ground .. more high up .. bridgeExposure on the bridge. */
export function exposureOf(sim) {
  const p = sim.player, W = sim.T.wind, map = sim.level.map;
  const tx = Math.floor((p.body.x + p.body.w / 2) / map.tileSize), ty = Math.floor((p.body.y + p.body.h / 2) / map.tileSize);
  if (map.flagsAt(tx, ty) & FLAG.SHELTER) return 0;
  if (onBridge(sim)) return W.bridgeExposure;
  return W.groundExposure * (1 + sim.T.precarity.windGain * (p.precarity ?? 0) * 2);
}

export const windSystem = {
  name: 'wind',
  update(sim, dt) {
    const p = sim.player, W = sim.T.wind;
    sim.wind.update(dt);
    sim.values.wind = sim.wind.value;
    const climbing = p.fsm.state === 'climb' || p.locked;
    p.exposure = climbing ? 0 : exposureOf(sim);
    p.windPush = sim.wind.force(p.exposure, W.baseForce, W.gustMax) * W.pushScale;
  },
};

/** HUD wind panel, only above "breezy" (design: shown near critical). Top left under the objectives. */
export function drawWindPanel(ctx, sim) {
  const v = sim.wind.value;
  if (v < 0.25) return;
  const x = 8, y = 64, n = Math.ceil(v * 5);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y, 70, 14);
  ctx.fillStyle = '#ffffff'; ctx.font = '8px monospace'; ctx.fillText('wind', x + 3, y + 10);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i < n ? (sim.wind.gust > 0.4 ? '#ffb45a' : '#cfe6f4') : 'rgba(255,255,255,0.2)'; ctx.fillRect(x + 30 + i * 7, y + 3, 5, 8); }
}
