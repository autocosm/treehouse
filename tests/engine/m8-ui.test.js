import { test, eq, ok } from '../harness.js';
import { createMenu } from '../../src/engine/ui/menu.js';
import { createInput, DEFAULT_BINDINGS } from '../../src/engine/input/index.js';

const press = (...names) => ({ pressed: (n) => names.includes(n) });
const none = press();

test('menu: up/down wrap and skip disabled items; ok runs, back reports', () => {
  let ran = '';
  const m = createMenu([
    { label: 'Continue', disabled: () => true, run: () => (ran = 'c') },
    { label: 'New game', run: () => (ran = 'n') },
    { label: 'Settings', run: () => (ran = 's') },
  ]);
  m.select(0); eq(m.index, 1, 'select skips a disabled item');
  eq(m.update(press('down')), 'move'); eq(m.index, 2);
  m.update(press('down')); eq(m.index, 1, 'wraps past the disabled first item');
  m.update(press('up')); eq(m.index, 2, 'wraps upward too');
  eq(m.update(press('confirm')), 'ok'); eq(ran, 's');
  eq(m.update(press('pause')), 'back');
  eq(m.update(none), null);
});
test('menu: left/right adjust a value item', () => {
  let v = 5;
  const m = createMenu([{ label: 'Volume', value: () => String(v), adjust: (d) => (v += d) }]);
  eq(m.update(press('right')), 'adjust'); m.update(press('left')); m.update(press('left'));
  eq(v, 4);
});
test('input: rebind moves a key between actions; reset and apply restore and replay overrides', () => {
  const inp = createInput();
  inp.rebind('jump', ['KeyL']);
  eq(inp.bindings().jump, ['KeyL']);
  ok(!inp.bindings().interact.includes('KeyL'), 'L was taken off interact');
  inp.resetBindings();
  eq(inp.bindings().jump, DEFAULT_BINDINGS.jump);
  inp.applyBindings({ tool: ['KeyQ'], nonsense: ['KeyZ'] });
  eq(inp.bindings().tool, ['KeyQ']);
  ok(!('nonsense' in inp.bindings()), 'unknown actions are ignored');
});
test('debug pause and level jump are digit keys (no fn on a Mac) and debug-only', () => {
  eq(DEFAULT_BINDINGS.debugPause, ['Digit0']); eq(DEFAULT_BINDINGS.debugLevel, ['Digit9']);
  ok(DEFAULT_BINDINGS.pause.includes('Escape'), 'Esc is the game pause menu');
});
