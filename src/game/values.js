// Value model: every state is a number (usually 0..1) with named bands for HUD labels, audio and
// simple rules, plus the couplings between values (light -> raccoon boldness, night noise ->
// neighbor anger, wind -> sway -> integrity in M5). The debug overlay reads the chain from here.
// Milestone: M4.

import { band } from './engine.js';

export const BANDS = Object.freeze({
  light: [{ name: 'night', from: 0 }, { name: 'dusk', from: 0.2 }, { name: 'dim', from: 0.45 }, { name: 'day', from: 0.7 }],
  wind: [{ name: 'calm', from: 0 }, { name: 'breezy', from: 0.25 }, { name: 'gusty', from: 0.55 }, { name: 'gale', from: 0.8 }],
  integrity: [{ name: 'failing', from: 0 }, { name: 'weak', from: 0.35 }, { name: 'worn', from: 0.7 }, { name: 'sound', from: 0.9 }],
  stamina: [{ name: 'spent', from: 0 }, { name: 'tired', from: 0.35 }, { name: 'ok', from: 0.6 }],
  haste: [{ name: 'calm', from: 0 }, { name: 'hurried', from: 0.4 }, { name: 'frantic', from: 0.7 }],
  anger: [{ name: 'fine', from: 0 }, { name: 'annoyed', from: 0.3 }, { name: 'angry', from: 0.6 }],
  sway: [{ name: 'steady', from: 0 }, { name: 'swaying', from: 0.3 }, { name: 'wild', from: 0.55 }],
  load: [{ name: 'light', from: 0 }, { name: 'heavy', from: 0.7 }, { name: 'overload', from: 1 }], // Level 3: load / capacity
  fuel: [{ name: 'empty', from: 0 }, { name: 'low', from: 0.01 }, { name: 'half', from: 0.35 }, { name: 'full', from: 0.75 }],
});

export const bandOf = (kind, v) => band(v, BANDS[kind]);

/** @returns {{light: number, boldness: number, anger: number, wind: number, sway: number, precarity: number}} */
export function createValues() {
  return { light: 1, boldness: 0, anger: 0, wind: 0, gust: 0, sway: 0, precarity: 0, load: 0, fuel: 0 };
}

/** Couplings that don't belong to one system. Called once per step after clock and before AI. */
export function couple(v, T, dt) {
  v.boldness = 1 - v.light;
  v.anger = Math.max(0, v.anger - T.neighbor.decay * dt);
}

const METER_COLORS = { light: '#f2d24a', boldness: '#c8c4d4', anger: '#e07a4a', wind: '#5aa8f0', sway: '#e0a04a' };
/** World values as 0..1 meters with their bands (debug panel, WORLD section). */
export function debugValues(v, overlay) {
  overlay.section('WORLD');
  for (const k of ['light', 'boldness', 'anger', 'wind', 'sway']) {
    overlay.meter(k, v[k], { note: BANDS[k] ? bandOf(k, v[k]) : '', color: METER_COLORS[k] });
  }
}
