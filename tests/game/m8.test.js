import { test, eq, ok } from '../harness.js';
import { migrate, freshSave, hasProgress, newGame, recordLevel, loadSave, writeSave, SAVE_VERSION } from '../../src/game/save.js';
import { completeSummary } from '../../src/game/scenes/levelComplete.js';
import { loadDefs, makeSim, readJson } from './helpers.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('save: a v1 save migrates with settings and the level to continue from (old ids, renumbered in v3)', () => {
  const s = migrate({ version: 1, unlocked: ['level-01', 'level-02'], additions: { 'level-01': ['l1-platform-1'] } });
  eq(s.version, SAVE_VERSION); eq(s.current, 'level-03'); eq(s.settings.master, 0.8);
  eq(s.additions['level-02'], ['l2-platform-1'], 'progress is kept, moved one level up');
  ok(hasProgress(s)); ok(!hasProgress(freshSave()));
});
test('save: a v2 save (before Breaking Ground) moves every level and addition one up; its stairs come by default', async () => {
  const s = migrate({ version: 2, unlocked: ['level-01', 'level-02', 'level-03'], current: 'level-03', settings: { master: 0.5 },
    additions: { 'level-01': ['l1-platform-1', 'l1-platform-2', 'l1-platform-3', 'l1-string-lights'], 'level-02': ['l2-bridge-anchor'] } });
  eq(s.version, 3); eq(s.current, 'level-04'); eq(s.unlocked, ['level-01', 'level-02', 'level-03', 'level-04']); eq(s.settings.master, 0.5);
  eq(s.additions['level-02'], ['l2-platform-1', 'l2-platform-2', 'l2-platform-3'], 'old lights dropped: they are a Breaking Ground build now');
  eq(s.additions['level-03'], ['l3-bridge-anchor']);
  ok(!s.additions['level-01'], 'no Level 1 record');
  const sim = makeSim(await loadDefs('level-03'), null, s);
  for (const id of ['l1-landing-1', 'l1-flight-c', 'l1-treads-c', 'l1-top-deck', 'l1-string-lights', 'l2-platform-3']) ok(sim.applied.includes(id), id);
});
test('save: new game forgets progress but keeps settings; round trip through storage', () => {
  const st = memStore();
  const s = recordLevel(freshSave(), 'level-02', ['l2-platform-1'], 'level-03');
  s.settings.muted = true; s.settings.bindings = { jump: ['KeyL'] };
  writeSave(s, st);
  const back = loadSave(st);
  eq(back.current, 'level-03'); eq(back.settings.bindings.jump, ['KeyL']);
  const fresh = newGame(back);
  ok(!hasProgress(fresh)); eq(fresh.settings.muted, true);
});
test('level complete summary lists only what this level built, the beat and the L4 teaser', async () => {
  const sim = makeSim(await loadDefs('level-03'));
  const inherited = sim.applied.length;
  ok(inherited > 0, 'Level 3 starts on the Level 2 build');
  sim.applyAddition('l3-bridge-anchor');
  sim.player.tokens = 3;
  sim.beatLine = 'You getting a permit for that, Luke?';
  const info = completeSummary(sim);
  eq(info.built, ['bridge anchor ropes']);
  eq(info.rewards, ['3 tokens']);
  eq(info.teaser, 'Next: Electrification'); eq(info.next, 'level-04');
  eq(info.title, 'Bridge and platform done!');
});
test('Level 2 summary points on to Level 3; the intermission has its cards', async () => {
  const info = completeSummary(makeSim(await loadDefs('level-02')));
  eq(info.next, 'level-03'); eq(info.teaser, null);
  const table = await readJson('data/strings/en.json');
  eq(table['intermission.level-02'].length, 3);
});
