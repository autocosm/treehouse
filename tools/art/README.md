# Art tools (dev time only)

Python 3 + Pillow. The game never runs these; they write files into `assets/`. Run all of them with `tools/build.sh --art`.

| Script | Output |
| --- | --- |
| `luke_v3.py OUT_DIR` | Luke sheet v3: 44 frames in 13 states at 64x64, `luke.png` + `luke.json` (imports `luke_sprites.py` for pose data) |
| `luke_sprites.py`, `luke64.py` | Earlier sheets (v1, v2), kept because v3 reuses their pose data |
| `plates/process.py THEME RAW OUT HAZE` | Game-ready parallax plates from raw Figma images: crop, scale to the ground line, crisp alpha, haze tint, palette reduction |
| `plates/meta_*.json` | The plate positions process.py produced for each theme |
