// On-screen debug toolbar (only with ?debug): buttons for the overlay, the tunables panel, pause,
// frame step and slow motion, so the tools work without function keys (Mac F1-F4 need fn). Buttons
// never keep focus, so Space / keys still go to the game. Without ?debug, a small corner link
// reloads the page with ?debug. An action with `choices` opens a small pop-up list (the level jump).
// Milestone: M6 (added after debug keys were hard to reach on a Mac), M8 (choice lists).

/**
 * @param {HTMLElement} root
 * @param {{debug: boolean, actions: {label: string, key: string, run?: () => void, active?: () => boolean,
 *   choices?: () => {label: string, run: () => void, current?: boolean}[]}[]}} o
 * @returns {{refresh: () => void}}
 */
export function createDebugToolbar(root, { debug, actions }) {
  injectStyle();
  const bar = document.createElement('nav');
  bar.className = 'debug-toolbar';
  bar.setAttribute('aria-label', 'Debug tools');
  root.appendChild(bar);
  if (!debug) {
    const a = document.createElement('a');
    const url = new URL(location.href); url.searchParams.set('debug', '');
    a.href = url.toString().replace('debug=', 'debug');
    a.textContent = 'debug';
    a.className = 'debug-link';
    bar.appendChild(a);
    return { refresh() {} };
  }
  const buttons = actions.map((act) => {
    const b = document.createElement('button');
    b.type = 'button'; b.tabIndex = -1;
    b.innerHTML = act.key ? `${act.label} <kbd>${act.key}</kbd>` : act.label;
    b.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus on the page
    b.addEventListener('click', () => { if (act.choices) openList(b, act); else act.run(); b.blur(); refresh(); });
    bar.appendChild(b);
    return { b, act };
  });
  let list = null;
  function closeList() { list?.remove(); list = null; }
  function openList(anchor, act) {
    const wasOpen = list?.dataset.for === act.label;
    closeList();
    if (wasOpen) return;
    list = document.createElement('div');
    list.className = 'debug-choices'; list.dataset.for = act.label;
    for (const c of act.choices()) {
      const o = document.createElement('button');
      o.type = 'button'; o.tabIndex = -1; o.textContent = c.label;
      if (c.current) o.classList.add('on');
      o.addEventListener('mousedown', (e) => e.preventDefault());
      o.addEventListener('click', () => { closeList(); c.run(); refresh(); });
      list.appendChild(o);
    }
    bar.appendChild(list);
  }
  function refresh() { for (const { b, act } of buttons) b.classList.toggle('on', !!act.active?.()); }
  return { refresh };
}

function injectStyle() {
  if (document.getElementById('debug-toolbar-style')) return;
  const s = document.createElement('style');
  s.id = 'debug-toolbar-style';
  s.textContent = `
.debug-toolbar { position: absolute; right: 8px; bottom: 8px; justify-content: flex-end; display: flex; gap: 4px; flex-wrap: wrap; z-index: 20; }
.debug-toolbar button { font: 12px ui-monospace, Menlo, monospace; color: #e8e0d0; background: rgba(18,14,22,0.85);
  border: 1px solid #5a4a6a; border-radius: 4px; padding: 3px 8px; cursor: pointer; }
.debug-toolbar button.on { background: #3a5a3a; border-color: #8fe08a; }
.debug-toolbar kbd { font: inherit; opacity: 0.6; }
.debug-choices { position: absolute; right: 0; bottom: 28px; display: flex; flex-direction: column; gap: 2px; padding: 4px;
  background: rgba(18,14,22,0.95); border: 1px solid #5a4a6a; border-radius: 4px; }
.debug-choices button { text-align: left; }
.debug-link { font: 11px ui-monospace, Menlo, monospace; color: #e8e0d0; opacity: 0.35; text-decoration: none; }
.debug-link:hover { opacity: 0.9; }`;
  document.head.appendChild(s);
}
