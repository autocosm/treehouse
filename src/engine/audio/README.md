# engine/audio/ · Audio (engine 13)

**Status:** done (M7). Silent no-op without Web Audio (tests) or until the first key or click (browser rule).

| File | Job | Status |
| --- | --- | --- |
| [`mixer.js`](mixer.js) | `createMixer`: master, sfx and music buses with volume and mute, unlocked on the first key or pointer event, shared deterministic noise buffer | done (M7) |
| [`sfx.js`](sfx.js) | `createSfx`: oscillator or noise source, pitch sweep, filter, LFO, ADSR, pan, voice cap; `resolvePreset` turns a preset into numbers (tested) | done (M7) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
