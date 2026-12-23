# tools/music/

| File | Job | Needs |
| --- | --- | --- |
| [`index.html`](index.html) | Jukebox: play any song, drag the intensity from idle to threat and watch the layers. Same engine and scores as the game. Serve the repo ([serve.md](../serve.md)) and open `/tools/music/` | a browser |
| [`export-midi.mjs`](export-midi.mjs) | `node tools/music/export-midi.mjs [folder]` writes every score as a `.mid` file (General MIDI, one track per layer, section markers), to edit or re-record with real instruments | Node |

Songs are in [data/music/](../../data/README.md#music). Reload the jukebox after editing one.
