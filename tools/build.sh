#!/bin/sh
# Build = (optional) checks + copy. Needs only a POSIX shell, cp and rm: no Node, no package manager.
# The game runs straight from the repo; dist/ is the exact folder to deploy (GitHub Pages or any host).
#   tools/build.sh            checks if Node is installed (skipped with a note if not), then assemble dist/
#   tools/build.sh --no-check skip the checks
#   tools/build.sh --art      also regenerate art from tools/art/ (needs python3, Pillow and numpy; dev machines only)
# Without Node you can still run the tests in a browser at /tests/.
set -eu
cd "$(dirname "$0")/.."

check=1
for arg in "$@"; do
  case "$arg" in
    --art) tools/art/build-art.sh ;;
    --no-check) check=0 ;;
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done

if [ "$check" = 1 ]; then
  if command -v node >/dev/null 2>&1; then node tools/check.mjs
  else echo "note: node not found, skipping checks (open /tests/ in a browser to run the tests)"; fi
fi

rm -rf dist
mkdir dist
cp index.html styles.css dist/
cp -R src data assets dist/
echo "dist/ ready: $(find dist -type f | wc -l | tr -d ' ') files"
