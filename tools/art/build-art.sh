#!/usr/bin/env bash
# Regenerate shipped art from source scripts. Dev-time only (python3 + Pillow); the game never runs these.
#   Luke sprite sheet v3 -> assets/sprites/luke.png + luke.json
#   AI plates: raw Figma output (not in the repo; see tools/art/README.md) -> assets/plates/<theme>/
set -euo pipefail
cd "$(dirname "$0")"
OUT=$(mktemp -d)
python3 luke_v3.py "$OUT" >/dev/null
cp "$OUT/luke.png" "$OUT/luke.json" ../../assets/sprites/
echo "sprites: assets/sprites/luke.png"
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
