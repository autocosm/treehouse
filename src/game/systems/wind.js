// Wind for the level (engine/world/wind.js, seeded from the level JSON): sets values.wind and
// Luke's horizontal push. Exposure: open ground, more with precarity (height), most on the bridge;
// a shelter tile behind Luke blocks it; bracing on the railing cancels the push. Standing still on
// solid footing, wind under wind.footing can't slide him (as in the sandbox). Milestone: M5, QA after M7.
// M17: driving rain pushes along with it, and a roofing panel in Luke's arms is a sail unless he holds it flat (S).

import { createWind, FLAG } from '../engine.js';
import { onBridge } from '../entities/bridge.js';
import { outdoors } from './weather.js';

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
  return W.groundExposure * (1 + sim.T.precarity.windGain * (p.precarity ?? 0) * 2 + sim.T.precarity.altitudeWind * (p.altitude ?? 0) * 2); // M13: altitude
}

export const windSystem = {
  name: 'wind',
  update(sim, dt) {
    const p = sim.player, W = sim.T.wind;
    sim.wind.update(dt);
    sim.values.wind = sim.wind.value;
    const climbing = p.fsm.state === 'climb' || p.locked;
    p.exposure = climbing ? 0 : exposureOf(sim);
    p.windForce = sim.wind.force(p.exposure, W.baseForce, W.gustMax);
    if (sim.weather && !climbing && outdoors(sim)) p.windForce += sim.weather.sky.force(sim.wind.dir, 1, sim.T.storm.rainForce);
    const panel = p.carry?.kind === 'panel' && !climbing;
    p.sail = panel ? (sim.input.held('down') && p.onGround ? sim.T.panel.flat : sim.T.panel.sail) : 1;
    p.windForce *= p.sail;
    p.windPush = p.windForce * W.pushScale;
  },
};

