// Project checks, Node only, no dependencies:  node tools/check.mjs
//  1. every .js under src/ and tests/ parses (node --check)
//  2. layering: engine/ never imports game/; game/ reaches engine/ only through engine public index.js files
//  3. engine/ stays game-agnostic (no treehouse words)
//  4. simulation code never calls Math.random (use engine/core/rng.js)
//  5. every .json under data/ and assets/ parses
//  6. files stay under ~300 lines (warning)
//  7. every folder under src/, and data/ assets/ tools/ tests/ docs/, has a README.md
//  8. tests pass (tests/run.js)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const rel = (p) => relative(ROOT, p);
const errors = [], warnings = [];

const js = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'tests')), join(ROOT, 'tools/check.mjs')].filter((p) => /\.m?js$/.test(p));
for (const f of js) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { errors.push(`${rel(f)}: syntax error\n${e.stderr}`); }
}

const GAME_WORDS = /\b(luke|raccoon|treehouse|neighbou?r|playhouse|beam|hoa)\b/i;
const IMPORT = /^\s*(?:import|export)[^'"]*from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm;
for (const f of js.filter((p) => rel(p).startsWith('src/'))) {
  const src = readFileSync(f, 'utf8');
  const r = rel(f);
  for (const m of src.matchAll(IMPORT)) {
    const spec = m[1] ?? m[2];
    if (!spec.startsWith('.')) { errors.push(`${r}: bare import "${spec}" (no dependencies allowed)`); continue; }
    const target = rel(resolve(dirname(f), spec));
    if (r.startsWith('src/engine/') && target.startsWith('src/game/')) errors.push(`${r}: engine imports game (${target})`);
    if (r.startsWith('src/game/') && target.startsWith('src/engine/') && !/^src\/engine\/[^/]+\/index\.js$/.test(target))
      errors.push(`${r}: reaches into engine internals (${target}); import from src/game/engine.js`);
  }
  if (r.startsWith('src/engine/')) {
    src.split('\n').forEach((line, i) => { if (GAME_WORDS.test(line)) errors.push(`${r}:${i + 1}: game-specific word in engine/: ${line.trim()}`); });
  }
  if (/src\/(engine\/(world|ecs|structure|core)|game\/(systems|entities))\//.test(r) && /Math\.random\(/.test(src))
    errors.push(`${r}: Math.random in simulation code; use createRng`);
  const lines = src.split('\n').length;
  if (lines > 300) warnings.push(`${r}: ${lines} lines (aim for under 300)`);
}

for (const f of [...walk(join(ROOT, 'data')), ...walk(join(ROOT, 'assets'))].filter((p) => p.endsWith('.json'))) {
  try { JSON.parse(readFileSync(f, 'utf8')); } catch (e) { errors.push(`${rel(f)}: invalid JSON (${e.message})`); }
}

const dirs = (d) => readdirSync(d).filter((f) => statSync(join(d, f)).isDirectory()).flatMap((f) => [join(d, f), ...dirs(join(d, f))]);
for (const d of [join(ROOT, 'src'), ...dirs(join(ROOT, 'src')), ...['data', 'assets', 'tools', 'tests', 'docs'].map((f) => join(ROOT, f))]) {
  try { statSync(join(d, 'README.md')); } catch { errors.push(`${rel(d) || '.'}/: missing README.md (document every folder)`); }
}

try { process.stdout.write(execFileSync(process.execPath, [join(ROOT, 'tests/run.js')], { encoding: 'utf8' })); }
catch (e) { errors.push(`tests failed\n${e.stdout}`); }

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`error ${e}`);
console.log(errors.length ? `check: ${errors.length} error(s)` : `check: ok (${js.length} js files)`);
process.exitCode = errors.length ? 1 : 0;
