#!/usr/bin/env bash
# Regenerate shipped art from the raw images. Dev-time only (python3, Pillow, numpy); the game never runs these.
#   SPRITES_RAW: raw sprite and texture images -> assets/sprites/, assets/textures/
#   PLATES_RAW:  raw background plates         -> assets/plates/<season>/, assets/plates/skies/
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
  python3 -B plates/process.py "$PLATES_RAW" ../../assets/plates
else
  echo "plates: skipped (set PLATES_RAW to the folder of raw Figma PNGs)"
fi
