// Keyboard-driven menus (title, pause, settings, key remap) drawn on canvas with a pixel font;
// navigates with actions, never keys. Items: {label, run?, value?, adjust?, disabled?}. Up/down
// moves (skipping disabled items, wrapping), left/right adjusts a value, ok runs, back reports.
// Milestone: M8.

const DEFAULT_ACTIONS = { up: ['up'], down: ['down'], left: ['left'], right: ['right'], ok: ['confirm', 'jump', 'interact'], back: ['pause'] };

/**
 * @param {{label: string|(() => string), run?: Function, value?: () => string, adjust?: (dir: number) => void, disabled?: () => boolean}[]} items
 * @param {{actions?: Partial<typeof DEFAULT_ACTIONS>, onMove?: () => void, onRun?: () => void}} [opts]
 * @returns {{items: object[], index: number, update(input: object): ('ok'|'back'|'move'|'adjust'|null), draw(ctx: CanvasRenderingContext2D, font: object, x: number, y: number, style?: object): void, select(i: number): void}}
 */
export function createMenu(items, { actions = {}, onMove = null, onRun = null } = {}) {
  const A = { ...DEFAULT_ACTIONS, ...actions };
  const any = (input, names) => names.some((n) => input.pressed(n));
  const enabled = (i) => !items[i]?.disabled?.();
  const menu = {
    items,
    index: 0,
    select(i) { menu.index = Math.max(0, Math.min(items.length - 1, i)); if (!enabled(menu.index)) step(1); },
    /** Read actions once per step. @returns what happened, or null */
    update(input) {
      if (!items.length) return null;
      if (any(input, A.up)) { step(-1); onMove?.(); return 'move'; }
      if (any(input, A.down)) { step(1); onMove?.(); return 'move'; }
      const it = items[menu.index];
      if (it.adjust && (any(input, A.left) || any(input, A.right))) { it.adjust(any(input, A.left) ? -1 : 1); onMove?.(); return 'adjust'; }
      if (any(input, A.ok) && enabled(menu.index)) { onRun?.(); it.run?.(); return 'ok'; }
      if (any(input, A.back)) return 'back';
      return null;
    },
    /** Draw centred on x from y down; the selected row gets a marker and a highlight. */
    draw(ctx, font, x, y, style = {}) {
      const s = { ink: '#e8e0d0', dim: '#6a6478', hi: '#ffe25a', value: '#9fd0ff', row: font.height + 6, bg: 'rgba(18,14,22,0.7)', ...style };
      const label = (it) => (typeof it.label === 'function' ? it.label() : it.label);
      const width = Math.max(...items.map((it) => font.measure(label(it) + (it.value ? `  ${it.value()}` : '')))) + 24;
      ctx.fillStyle = s.bg; ctx.fillRect(Math.round(x - width / 2), Math.round(y - 4), width, items.length * s.row + 6);
      items.forEach((it, i) => {
        const ry = Math.round(y + i * s.row), on = i === menu.index, text = label(it) + (it.value ? `  ${it.value()}` : '');
        const col = !enabled(i) ? s.dim : on ? s.hi : s.ink;
        font.draw(ctx, text, x, ry, col, 'center');
        if (on) { const w = font.measure(text); font.draw(ctx, '>', Math.round(x - w / 2 - 10), ry, s.hi); }
      });
    },
  };
  function step(d) {
    for (let k = 0; k < items.length; k++) { menu.index = (menu.index + d + items.length) % items.length; if (enabled(menu.index)) return; }
  }
  if (!enabled(0)) step(1);
  return menu;
}
