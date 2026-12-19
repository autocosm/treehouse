#!/usr/bin/env bash
# Build = check + copy. The game runs straight from the repo with no build step; this script
# produces dist/, the exact folder to deploy (GitHub Pages or any static host).
#   tools/build.sh            run checks, then assemble dist/
#   tools/build.sh --art      also regenerate art from tools/art/ (needs python3 + Pillow; dev machines only)
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "${1:-}" == "--art" ]]; then tools/art/build-art.sh; fi

node tools/check.mjs

rm -rf dist && mkdir -p dist
cp index.html styles.css dist/
cp -R src data assets dist/
# Debug code ships too (it is gated by ?debug), so dist/ is a plain copy: what you test is what you deploy.
echo "dist/ ready: $(find dist -type f | wc -l | tr -d ' ') files, $(du -sh dist | cut -f1)"
