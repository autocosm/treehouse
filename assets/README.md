# assets/

Static files shipped as-is. Nothing here is generated at runtime; see [docs/ASSETS.md](../docs/ASSETS.md) for the pipeline.

| Folder | Contents |
| --- | --- |
| `plates/<theme>/` | AI background plates (sky, far, town, near) for dusk, overcast, afternoon, with `plates.json` positions |
| `sprites/` | `luke.png` + `luke.json` (sheet v3, 44 frames, 64x64; run and carry_run frames carry `"event": "step"` for footstep sounds, written by tools/art/luke_v3.py) |
| `tiles/` | Tilesets (M7) |
| `fonts/` | Pixel fonts as glyph-row JSON |
