// Render-side sound: plays procedural presets (data/sfx/presets.json) for what the simulation did.
// Listens to sim events (hurt, socket filled, swing, collapse, level complete, stumble) and watches
// the player for jumps, landings, pickups and the saw. Never changes the simulation. Footsteps come
// from Luke's animation frame events. Level 4: thwack, a spooked pest's yelp, zap (shock, short), breaker trip, the
// generator's engine thrum near it. Workday: the evening chime and the late bell. M17: rain,
// thunder after a flash, drips, the shovel. M18: the elevator's hum and bell, the fire pole. Pests: growl, howl, chitter, caw, the hawk's scream, rustle; clonk off the hard hat. M19: the drums (a beat while he plays), crashing cymbals, the neighbor's snore. M20: the TV's knocks and its hiss, the oven's chime. M21: the hose, the creak of an overloaded deck, the rake, the inspector's knock, pulse, tag and stamp. Milestone: M7, Level 4.

import { outdoors } from './weather.js';
import { signal } from '../entities/antenna.js';

// M19: the song at the drums, two bars of eighths: what sounds on each (layout of a tune, not feel)
const BEATS = 5.2, SONG = [['kick', 'tss'], ['tss'], ['snare', 'tss'], ['kick', 'tss'], ['kick', 'tss'], ['tss'], ['snare', 'tss'], ['tss'],
  ['kick', 'tss'], ['kick', 'tss'], ['snare', 'tss'], ['tss'], ['kick', 'tss'], ['tom'], ['snare', 'tom'], ['snare', 'crash']];

/**
 * @param {object} sim
 * @param {{play(name: string, opts?: object): boolean}} sfx
 * @returns {{update(dt: number, events?: string[]): void, readonly last: string}}
 */
export function createSound(sim, sfx) {
  let prev = { state: 'ground', vy: 0, carry: null, bolts: 0, action: null, quarters: 0 }, sawT = 0, creakT = 2, last = '-';
  const play = (name, opts) => { if (sfx.play(name, opts)) last = name; };
  const ev = sim.events;
  ev.on('hurt', () => play('hurt'));
  ev.on('socketFilled', () => { play('hammer'); play('hammer', { pitch: 1.2, volume: 0.7 }); });
  ev.on('swing', ({ big }) => play('swing', { pitch: big ? 0.8 : 1.1 }));
  ev.on('collapsed', () => play('collapse'));
  ev.on('stumble', () => play('land', { pitch: 0.7 }));
  ev.on('levelComplete', () => play('complete'));
  ev.on('lifeLost', () => play('hurt', { pitch: 0.6 }));
  ev.on('neighbor:appear', () => play('grumble'));
  ev.on('thwack', ({ how }) => play('thwack', { pitch: how === 'hammer' ? 1.3 : 1 }));
  ev.on('spooked', ({ who }) => play('spook', { pitch: who === 'coyote' ? 0.6 : who === 'raccoon' ? 0.85 : 1.2 }));
  ev.on('hurt', ({ kind }) => { if (kind === 'shock') play('zap'); });
  // tougher pests: the tells first, then the hits
  ev.on('growl', () => play('growl'));
  ev.on('howl', () => play('howl', { volume: 0.7 }));
  ev.on('chitter', () => play('chitter'));
  ev.on('caw', () => play('caw'));
  ev.on('scream', () => play('scream'));
  ev.on('hawkDive', () => play('swing', { pitch: 0.7 }));
  ev.on('rustle', () => play('rustle'));
  ev.on('acornThrow', () => play('swing', { pitch: 1.7, volume: 0.6 }));
  ev.on('acornBat', () => play('hammer', { pitch: 1.5, volume: 0.7 }));
  ev.on('acorn', ({ hat }) => play(hat ? 'clonk' : 'drop'));
  ev.on('splat', () => { play('collapse', { volume: 0.6 }); play('thwack', { pitch: 0.6 }); });
  ev.on('heartContainer', () => play('complete', { pitch: 1.3 }));
  ev.on('power:short', () => play('zap', { pitch: 0.8 }));
  ev.on('power:trip', () => play('trip'));
  // Mike (2026-12-23): the hour strikes: two soft chimes when bed opens (8 PM), four harder bells at the warning hour (10 PM)
  const bells = []; // { t: s from now, name, opts }
  const strike = (name, n, gap, pitches) => { for (let i = 0; i < n; i++) bells.push({ t: i * gap, name, opts: { pitch: pitches[i % pitches.length] } }); };
  ev.on('evening', () => strike('chime', 2, 0.45, [1.25, 1]));
  ev.on('lateHour', () => strike('bell', 4, 0.4, [1.2, 1]));
  // M17: thunder follows the flash (close: at once), leaks, the shovel, the rain itself
  ev.on('lightning', ({ strength, near }) => { bells.push({ t: near ? 0.05 : 0.6 + (1 - strength) * 1.6, name: 'thunder', opts: { volume: near ? 1 : 0.35 + strength * 0.4, pitch: near ? 1.3 : 0.9 } }); bells.sort((a, b) => a.t - b.t); });
  ev.on('leak', () => play('drip'));
  ev.on('leak:patched', () => play('hammer', { pitch: 0.9 }));
  ev.on('shovel', () => play('shovel'));
  // M18: the elevator's bell and motor, the pole, boards fixed
  ev.on('elevatorStart', () => play('hum'));
  ev.on('elevatorStop', () => play('chime', { pitch: 1.6, volume: 0.6 }));
  ev.on('elevatorBrake', () => play('creak', { pitch: 0.7 }));
  ev.on('poleStart', () => play('slide'));
  // M19: the kit, the cymbals and drums that get dropped, the neighbor's snore and the switch
  ev.on('crash', () => { play('crash'); play('tss', { pitch: 0.8 }); });
  ev.on('thump', () => play('kick', { pitch: 0.8 }));
  ev.on('neighbor:stir', () => play('grumble', { pitch: 1.3, volume: 0.5 }));
  ev.on('neighbor:switch', () => play('trip', { pitch: 0.8 }));
  // M20: the TV's knocks and its end, the oven, the audience
  ev.on('tvKnock', () => { play('clonk', { pitch: 0.6 }); play('land', { pitch: 0.7 }); });
  ev.on('tvCrack', () => { play('crash', { pitch: 1.4 }); play('zap', { volume: 0.5 }); });
  ev.on('ovenIn', () => play('slide', { pitch: 1.3, volume: 0.6 }));
  ev.on('ovenReady', () => play('chime', { pitch: 1.5 }));
  ev.on('pizzaBurnt', () => play('grumble', { pitch: 0.7, volume: 0.6 }));
  ev.on('stamp', () => play('land', { pitch: 1.2, volume: 0.6 }));
  ev.on('pizzaServed', () => play('pickup', { pitch: 1.3 }));
  ev.on('pizzaStolen', () => play('chitter', { pitch: 0.8 }));
  ev.on('movieStart', () => strike('chime', 3, 0.3, [1, 1.25, 1.5]));
  ev.on('movieLost', () => strike('bell', 2, 0.5, [0.8, 0.6]));
  ev.on('antennaOff', () => play('creak', { pitch: 1.4 }));
  ev.on('antennaOn', () => play('hammer', { pitch: 1.5 }));
  // M21: the tub, the rake, the inspector's verdicts
  ev.on('creak', () => play('creak', { pitch: 0.8 }));
  ev.on('waterOff', () => play('drop', { pitch: 0.8 }));
  ev.on('tubFell', () => { play('thunder', { volume: 0.5, pitch: 1.4 }); play('rain', { pitch: 1.3 }); });
  ev.on('rake', () => play('rustle', { pitch: 1.2 }));
  ev.on('inspectorArrives', () => { for (let i = 0; i < 3; i++) bells.push({ t: i * 0.22, name: 'hammer', opts: { pitch: 0.7, volume: 0.7 } }); });
  ev.on('inspectorSlip', () => { play('rustle'); play('land', { pitch: 0.8 }); });
  ev.on('pulse', () => play('hum', { pitch: 1.6, volume: 0.6 }));
  ev.on('stopPassed', () => play('hammer', { pitch: 1.1 }));
  ev.on('redTag', () => play('trip', { pitch: 1.2 }));
  ev.on('allPassed', () => strike('chime', 4, 0.25, [1, 1.25, 1.5, 2]));
  ev.on('signed', () => play('hammer', { pitch: 0.8 }));
  let hoseT = 0;
  let snowT = 0;
  let beatAt = -1, snoreT = 0;
  let humT = 0;
  let rainT = 0, dripT = 0;
  let engineT = 0;

  return {
    get last() { return last; },
    /** Once per rendered step, after sim.step. `events` are Luke's animation frame events. */
    update(dt, events = []) {
      const p = sim.player, st = p.fsm.state;
      for (const b of bells) b.t -= dt;
      while (bells.length && bells[0].t <= 0) { const b = bells.shift(); play(b.name, b.opts); }
      if (st === 'air' && prev.state !== 'air' && p.body.vy < 0) play('jump');
      if ((prev.state === 'fall' || prev.state === 'air') && st !== 'fall' && st !== 'air' && st !== 'climb') play('land', { volume: Math.min(1, Math.max(0.3, prev.vy / 600)) });
      if (p.carry && !prev.carry) play('pickup');
      if (!p.carry && prev.carry && !p.action) play('drop');
      if ((sim.bolts?.got ?? 0) > prev.bolts || p.quarters > prev.quarters) play('pickup', { pitch: 1.5 });
      if (p.action?.type === 'saw') { sawT -= dt; if (sawT <= 0) { play('saw'); sawT = 0.38; } } else sawT = 0;
      if (p.action?.type === 'build' && prev.action?.type !== 'build') play('hammer', { volume: 0.6 });
      if (p.repairing?.bolt && !prev.bolting) play('hammer', { volume: 0.6 });
      for (const e of events) if (e === 'step' && (st === 'ground' || st === 'ramp')) play('step', { volume: p.running ? 0.9 : 0.6 });
      const g = sim.power?.gen; // the generator thrums when Luke is near it
      if (g?.running) { engineT -= dt; const d = Math.abs(g.x - (p.body.x + p.body.w / 2)); if (engineT <= 0 && d < 400) { play('engine', { volume: 1 - d / 400 }); engineT = 0.55; } }
      if (sim.elevator?.to != null && !sim.elevator.braking) { humT -= dt; if (humT <= 0) { const far = Math.abs(sim.elevator.x - (p.body.x + p.body.w / 2)); if (far < 400) play('hum', { volume: 1 - far / 500 }); humT = 0.5; } } else humT = 0.5; // M18
      const kit = sim.drums; // M19: the song, a beat pattern on the sim's own clock
      if (kit?.playing) { const b = Math.floor(kit.t * BEATS); if (b !== beatAt) { beatAt = b; for (const n of SONG[b % SONG.length]) play(n); } } else beatAt = -1;
      const tv = sim.telly?.hung; // M20: it hisses without a signal
      if (tv?.on && sim.power.live && !signal(sim)) { snowT -= dt; if (snowT <= 0) { const d = Math.abs(tv.x - (p.body.x + p.body.w / 2)); if (d < 500) play('rain', { volume: 0.5 * (1 - d / 500), pitch: 1.8 }); snowT = 0.45; } } else snowT = 0;
      if (sim.tub?.on) { hoseT -= dt; if (hoseT <= 0) { const d = Math.abs(sim.tub.x - (p.body.x + p.body.w / 2)); if (d < 500) play('rain', { volume: 0.6 * (1 - d / 500), pitch: 1.4 }); hoseT = 0.5; } } else hoseT = 0; // M21
      const yard = sim.neighbor?.yard;
      if (yard?.fsm.state === 'nap') { snoreT -= dt; const d = Math.abs(yard.x - (p.body.x + p.body.w / 2)); if (snoreT <= 0) { if (d < 420) play('snore', { volume: 1 - d / 420 }); snoreT = 2.4; } }
      const sky = sim.weather?.sky;
      if (sky?.rain > 0.05) { rainT -= dt; if (rainT <= 0) { play('rain', { volume: sky.rain, pitch: outdoors(sim) ? 1 : 0.6 }); rainT = 0.5; } } // softer, lower under the steel roof
      if (sim.weather?.leaks.some((l) => l.open)) { dripT -= dt; if (dripT <= 0) { play('drip', { volume: 0.5, pitch: 0.9 + ((sim.t * 7) % 1) * 0.3 }); dripT = 0.9; } }
      creakT -= dt; // weak additions creak now and then
      if (creakT <= 0) {
        creakT = 3;
        const weak = sim.structure?.nodes?.().some((n) => n.integrity < 0.35);
        if (weak) play('creak');
      }
      prev = { state: st, vy: p.body.vy, carry: p.carry, bolts: (sim.bolts?.got ?? 0), action: p.action, quarters: p.quarters, bolting: !!p.repairing?.bolt };
    },
  };
}
