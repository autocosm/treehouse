#!/usr/bin/env bash
# Regenerate shipped art from the raw images. Dev-time only (python3, Pillow, numpy); the game never runs these.
#   SPRITES_RAW: raw sprite and texture images -> assets/sprites/, assets/textures/
#   PLATES_RAW:  raw background plates         -> assets/plates/<theme>/
# The raws are in the project files, not in the repo; see tools/art/README.md.
set -euo pipefail
cd "$(dirname "$0")"
if [[ -n "${SPRITES_RAW:-}" ]]; then
  OUT=$(mktemp -d)
  python3 -B sprites/process.py "$SPRITES_RAW" "$OUT"
  cp "$OUT"/sprites/* ../../assets/sprites/
  cp "$OUT"/textures/* ../../assets/textures/
else
  echo "sprites: skipped (set SPRITES_RAW to the folder of raw sprite PNGs)"
fi
if [[ -n "${PLATES_RAW:-}" ]]; then
  for t in dusk:#e8a070 overcast:#a8b0b8 afternoon:#c8dcec; do
    theme=${t%%:*}; haze=${t#*:}; P=$(mktemp -d)
    python3 plates/process.py "$theme" "$PLATES_RAW" "$P" "$haze" > "../../assets/plates/$theme/plates.json"
    for l in sky far town near; do cp "$P/${l}_${theme}.png" "../../assets/plates/$theme/$l.png"; done
    echo "plates: $theme"
  done
else
  echo "plates: skipped (set PLATES_RAW to the folder of raw Figma PNGs)"
fi
