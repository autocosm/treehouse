# engine/audio/ · Audio (engine 13)

**Status:** done (M7). Silent no-op without Web Audio (tests) or until the first key or click (browser rule). Pauses with a hidden tab.

| File | Job | Status |
| --- | --- | --- |
| [`mixer.js`](mixer.js) | `createMixer`: master, sfx and music buses with volume and mute, unlocked on the first key or pointer event, shared deterministic noise buffer | done (M7) |
| [`sfx.js`](sfx.js) | `createSfx`: oscillator or noise source, pitch sweep, filter, LFO, ADSR, pan, voice cap; `resolvePreset` turns a preset into numbers (tested) | done (M7) |
| [`dsp.js`](dsp.js) | Seeded noise, biquad filters, a moving low-pass, plucked string, alias-free waves, pitch and fade helpers, on plain arrays | done (music) |
| [`instruments.js`](instruments.js) | `INSTRUMENTS`: distorted guitar (`heavy`, double-tracked), `clean` guitar, `bass`, `epiano`, `lead`, `bell`, `pad`, plus everything in orchestra.js and sweeps.js; `bakeSound` makes the sound one note needs | done (music) |
| [`orchestra.js`](orchestra.js) | `ORCHESTRA`: `strings`, `brass`, `choir`, `voice`, `piano`, `accordion`, `harp`, `pizz`, `koto`, `marimba`, `timpani`, `clarinet`, `tuba`, and the synths `synbass`, `sub`, `stab`, `square` | done (music) |
| [`sweeps.js`](sweeps.js) | `SWEEPS`: `swell`, `riser`, `washout`, `boom`, the effects that carry one part of a song into the next | done (music) |
| [`drums.js`](drums.js) | `DRUMS`: the kit, one letter per piece, with its loudness and place in the stereo picture | done (music) |
| [`score.js`](score.js) | Score JSON to a timed list of notes (`layOut`), with the dynamics of each part and the fills between them worked in. Format: [data/README.md](../../../data/README.md#music) | done (music) |
| [`music.js`](music.js) | `createMusic`: bakes a song's sounds, schedules its notes 1.5 s ahead on the audio clock, bends pitches (slides, scoops, falls), cross-fades between songs; `duck` turns it down, `seek` jumps to a part | done (music) |
| [`bake-worker.js`](bake-worker.js) | The same baking in a Web Worker, so loading a song never drops a frame (without module workers, one sound a frame) | done (music) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
