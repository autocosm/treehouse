// Node entry: node tests/run.js. Imports every *.test.js listed in tests/index.html.
import { readFileSync } from 'node:fs';
import { run } from './harness.js';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
for (const [, path] of html.matchAll(/import '(\.\/[^']+\.test\.js)'/g)) await import(new URL(path, import.meta.url));
process.exitCode = (await run()) ? 1 : 0;
