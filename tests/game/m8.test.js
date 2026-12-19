import { test, eq, ok } from '../harness.js';
import { migrate, freshSave, hasProgress, newGame, recordLevel, loadSave, writeSave, SAVE_VERSION } from '../../src/game/save.js';
import { completeSummary } from '../../src/game/scenes/levelComplete.js';
import { loadDefs, makeSim, readJson } from './helpers.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('save: a v1 save migrates to v2 with settings and the level to continue from', () => {
  const s = migrate({ version: 1, unlocked: ['level-01', 'level-02'], additions: { 'level-01': ['l1-platform-1'] } });
  eq(s.version, SAVE_VERSION); eq(s.current, 'level-02'); eq(s.settings.master, 0.8);
  eq(s.additions['level-01'], ['l1-platform-1'], 'progress is kept');
  ok(hasProgress(s)); ok(!hasProgress(freshSave()));
});
test('save: new game forgets progress but keeps settings; round trip through storage', () => {
  const st = memStore();
  const s = recordLevel(freshSave(), 'level-01', ['l1-platform-1'], 'level-02');
  s.settings.muted = true; s.settings.bindings = { jump: ['KeyL'] };
  writeSave(s, st);
  const back = loadSave(st);
  eq(back.current, 'level-02'); eq(back.settings.bindings.jump, ['KeyL']);
  const fresh = newGame(back);
  ok(!hasProgress(fresh)); eq(fresh.settings.muted, true);
});
test('level complete summary lists only what this level built, the beat and the L3 teaser', async () => {
  const sim = makeSim(await loadDefs('level-02'));
  const inherited = sim.applied.length;
  ok(inherited > 0, 'Level 2 starts on the Level 1 build');
  sim.applyAddition('l2-bridge-anchor');
  sim.player.tokens = 3;
  sim.beatLine = 'You getting a permit for that, Luke?';
  const info = completeSummary(sim);
  eq(info.built, ['bridge anchor ropes']);
  eq(info.rewards, ['3 tokens']);
  eq(info.teaser, 'Next: Electrification'); eq(info.next, 'level-03');
  eq(info.title, 'Bridge and platform done!');
});
test('Level 1 summary points on to Level 2; the intermission has its cards', async () => {
  const info = completeSummary(makeSim(await loadDefs('level-01')));
  eq(info.next, 'level-02'); eq(info.teaser, null);
  const table = await readJson('data/strings/en.json');
  eq(table['intermission.level-01'].length, 3);
});
