// On-screen debug toolbar (only with ?debug): buttons for the overlay, the tunables panel, pause,
// frame step and slow motion, so the tools work without function keys (Mac F1-F4 need fn). Buttons
// never keep focus, so Space / keys still go to the game. Without ?debug, a small corner link
// reloads the page with ?debug. Milestone: M6 (added after debug keys were hard to reach on a Mac).

/**
 * @param {HTMLElement} root
 * @param {{debug: boolean, actions: {label: string, key: string, run: () => void, active?: () => boolean}[]}} o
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
    b.innerHTML = `${act.label} <kbd>${act.key}</kbd>`;
    b.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus on the page
    b.addEventListener('click', () => { act.run(); b.blur(); refresh(); });
    bar.appendChild(b);
    return { b, act };
  });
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
.debug-link { font: 11px ui-monospace, Menlo, monospace; color: #e8e0d0; opacity: 0.35; text-decoration: none; }
.debug-link:hover { opacity: 0.9; }`;
  document.head.appendChild(s);
}
