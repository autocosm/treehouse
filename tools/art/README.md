# Art tools (dev time only)

Python 3 + Pillow + numpy. The game never runs these; they write files into `assets/`. Run all of them with `tools/build.sh --art`.

| Script | Output |
| --- | --- |
| `sprites/process.py RAW OUT` | All of `assets/sprites/` and `assets/textures/` from the raw images: cut each pose, scale it down, harden the edge, reduce the palette, pack the sheets, write the atlases with their anchors |
| `sprites/characters.py` | Which raw pose becomes which frame: Luke, raccoon, coyote, squirrel, crow; frame times and sizes |
| `sprites/hands.py` | Gloves and sore hands painted over Luke's own, for every pose: where his hands are in each raw picture, three looks |
| `sprites/words.py` | The comic words, the impact star and the "!"; the hearts and acorns sheet |
| `sprites/props.py` | Items, stations, buildings and people (`props`), vehicles, yard and storm gear (`gear`): crop box and drawn width of each |
| `sprites/finale.py` | Levels 10 to 12: the neighbor, inspector, family and Luke's new poses (`luke_show`), the things of each level, and the hawk |
| `sprites/textures.py` | Wood, bark and leaf textures as even light levels |
| `plates/process.py RAW OUT [THEME ...]` | The backdrops from raw Figma images: crop, scale to the ground line, crisp alpha, haze, palette reduction, lit-window layers, `plates.json`, and the skies |
| `plates/frost.py` | The first-frost set, recoloured from the late autumn pictures |
| `plates/morning.py` | The dusk and late autumn land in morning light: the colours of a noon set, and daylight in the windows |
| `plates/windows.py` | Where the windows are in each raw picture, or that they are already lit |

The raw images (Figma AI output) are in the project files, not the repo. To rebuild: `SPRITES_RAW=/path/to/raw tools/build.sh --art` (and `PLATES_RAW` for the plates). Without them those steps are skipped.
