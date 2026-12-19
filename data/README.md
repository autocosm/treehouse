# data/

Levels, additions and everything else that is content, as JSON. Code never hard-codes content.

| Folder | Contents | Format |
| --- | --- | --- |
| `levels/` | `test-room.json` (every movement case), `level-01.json` (Ground Work, greybox, completable), `level-02.json` (layout at M5) | `tileSize`, `width`, `height`, `spawn`, `tileTypes` (char -> type), `layers[].rows` (strings, one char per tile), `ramps` (line segments, `kind` stair or terrain), `objects` (house, oak, playhouse, lumberPile, item, saw, toolbox, socket, raccoonSpawn), `objectives`, `beat` |
| `additions/` | One file per treehouse addition | `id`, `level`, `load`, `capacity`, `requires`, `tiles` (tile rects to patch), `spawns` (ladder, ramp, decor), `art` |
| `themes/` | dusk, overcast, afternoon, night | sky stops, haze, plate folder, ambient darkness, grade |
| `sfx/` | Procedural sound presets | wave, frequency sweep, filter, envelope, volume |
| `strings/` | `en.json` | key -> text, or an array to pick a one-liner from |

Ramps: a `stair` is opt-in (hold W at the foot, S at the top) and can cross other stairs, so switchbacks work; a `terrain` slope is ground you always follow (hills and dips). Both are 15° in the shipped levels.
