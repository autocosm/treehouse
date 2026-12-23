# tools/

| File | Job | Needs |
| --- | --- | --- |
| [`build.sh`](build.sh) | Checks (if Node is present), then copy everything the game needs into `dist/` | POSIX sh |
| [`check.mjs`](check.mjs) | Syntax, layering, game words in engine, no global random in simulation, JSON, README in every folder, tests, file length | Node (optional) |
| [`serve.md`](serve.md) | How to run a local static server, and the URL flags | |
| [`art/`](art/README.md) | Dev-time art generators (Luke sheet, plate processing) | python3 + Pillow |
| [`music/`](music/README.md) | Jukebox page (jump to any part of a song), and score to `.mid` export | a browser; Node for the export |
| [`levels/`](levels/README.md) | Greybox level generators (test room, Level 2, Level 3) and their additions | python3 |
