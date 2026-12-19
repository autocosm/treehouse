// Zero-dependency test harness that runs in Node (tools/check.mjs) and in the browser (tests/index.html).

const tests = [];
export function test(name, fn) { tests.push({ name, fn }); }
export function eq(a, b, msg = '') {
  const A = JSON.stringify(a), B = JSON.stringify(b);
  if (A !== B) throw new Error(`${msg} expected ${B}, got ${A}`);
}
export function ok(v, msg = 'expected truthy') { if (!v) throw new Error(msg); }
export function near(a, b, eps = 1e-6, msg = '') { if (Math.abs(a - b) > eps) throw new Error(`${msg} expected ~${b}, got ${a}`); }

/** @param {(line: string) => void} log @returns {Promise<number>} failures */
export async function run(log = console.log) {
  let failed = 0;
  for (const t of tests) {
    try { await t.fn(); log(`  ok   ${t.name}`); }
    catch (e) { failed++; log(`  FAIL ${t.name}: ${e.message}`); }
  }
  log(`${tests.length - failed}/${tests.length} passed`);
  return failed;
}
