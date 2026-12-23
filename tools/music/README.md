# tools/music/

| File | Job | Needs |
| --- | --- | --- |
| [`index.html`](index.html) | Jukebox: play any song, see how loud each part is written, click a part to jump to it, watch who is playing. Same engine and scores as the game. Serve the repo ([serve.md](../serve.md)) and open `/tools/music/` | a browser |
| [`export-midi.mjs`](export-midi.mjs) | `node tools/music/export-midi.mjs [folder]` writes every score as a `.mid` file (General MIDI, one track per layer, section markers), to edit or re-record with real instruments | Node |

Songs are in [data/music/](../../data/README.md#music). Reload the jukebox after editing one.
