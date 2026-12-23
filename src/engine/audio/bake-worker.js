// Web Worker: bakes instrument sounds off the main thread, so a song can load during play without
// dropping a frame. Gets { key, piece } or { key, inst, notes, mute, dur } plus sr, answers { key, dur, chans }. Milestone: music.

import { bakeSound } from './instruments.js';

self.onmessage = ({ data }) => {
  const chans = bakeSound(data, data.dur, data.sr);
  self.postMessage({ key: data.key, dur: data.dur, chans }, chans.map((c) => c.buffer));
};
