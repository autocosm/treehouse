// Live tunables panel (F2, ?debug): a DOM panel with a slider per numeric value in any nested object.
// Edits write straight into the object, so the next simulation step uses them. Save / load a preset
// to localStorage, reset to the starting values, and copy the whole object as JSON to paste back into
// source. Milestone: M2.

/**
 * @param {HTMLElement} root
 * @param {object} tunables edited in place
 * @param {{storageKey?: string, ranges?: Record<string, [number, number, number]>}} [opts]
 */
export function createTunablesPanel(root, tunables, { storageKey = 'tunables', ranges = {} } = {}) {
  const defaults = structuredClone(tunables);
  const el = document.createElement('aside');
  el.className = 'tunables';
  el.hidden = true;
  root.appendChild(el);
  injectStyle();
  const inputs = new Map();

  function leaves(obj, prefix = '') {
    const out = [];
    for (const [k, v] of Object.entries(obj)) {
      const path = prefix ? `${prefix}.${k}` : k;
      if (typeof v === 'number') out.push(path);
      else if (v && typeof v === 'object') out.push(...leaves(v, path));
    }
    return out;
  }
  const get = (path) => path.split('.').reduce((o, k) => o[k], tunables);
  const set = (path, v) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], tunables)[last] = v; };
  function rangeFor(path, v) {
    if (ranges[path]) return ranges[path];
    if (Number.isInteger(v) && Math.abs(v) >= 2) return [0, Math.max(10, v * 3), 1];
    if (Math.abs(v) <= 1) return [0, 1, 0.01];
    return [0, Math.ceil(v * 3), Math.max(0.01, +(v / 100).toPrecision(1))];
  }

  function build() {
    el.innerHTML = '';
    const bar = document.createElement('div');
    bar.className = 'tunables-bar';
    for (const [label, fn] of [['Save', save], ['Load', load], ['Reset', reset], ['Copy JSON', copy]]) {
      const b = document.createElement('button'); b.textContent = label; b.onclick = fn; bar.appendChild(b);
    }
    el.appendChild(bar);
    let group = null;
    const all = leaves(tunables);
    const ordered = [...all.filter((p) => !p.includes('.')), ...all.filter((p) => p.includes('.'))]; // loose values first
    for (const path of ordered) {
      const top = path.includes('.') ? path.split('.')[0] : 'movement';
      if (top !== group) { group = top; const h = document.createElement('h4'); h.textContent = group; el.appendChild(h); }
      const v = get(path);
      const [min, max, step] = rangeFor(path, v);
      const row = document.createElement('label');
      const name = document.createElement('span'); name.textContent = path.includes('.') ? path.slice(top.length + 1) : path;
      const slider = Object.assign(document.createElement('input'), { type: 'range', min, max, step, value: v });
      const num = Object.assign(document.createElement('input'), { type: 'number', step, value: v });
      slider.oninput = () => { num.value = slider.value; set(path, +slider.value); };
      num.onchange = () => { slider.value = num.value; set(path, +num.value); };
      row.append(name, slider, num);
      el.appendChild(row);
      inputs.set(path, [slider, num]);
    }
  }
  function refresh() { for (const [path, [s, n]] of inputs) { s.value = n.value = get(path); } }
  function apply(src) { for (const path of leaves(defaults)) { const v = path.split('.').reduce((o, k) => o?.[k], src); if (typeof v === 'number') set(path, v); } refresh(); }
  function save() { localStorage.setItem(storageKey, JSON.stringify(tunables)); }
  function load() { const s = localStorage.getItem(storageKey); if (s) apply(JSON.parse(s)); }
  function reset() { apply(defaults); }
  function copy() { navigator.clipboard?.writeText(JSON.stringify(tunables, null, 2)); }

  build();
  return {
    get visible() { return !el.hidden; },
    toggle() { el.hidden = !el.hidden; if (!el.hidden) refresh(); },
    refresh,
    load,
  };
}

function injectStyle() {
  if (document.getElementById('tunables-style')) return;
  const s = document.createElement('style');
  s.id = 'tunables-style';
  s.textContent = `
.tunables { position: absolute; top: 0; right: 0; bottom: 0; width: 320px; overflow-y: auto; overflow-x: hidden; background: rgba(18,14,22,.92);
  color: #e8e0d0; font: 11px/1.3 ui-monospace, Menlo, Consolas, monospace; padding: 6px 8px; }
.tunables h4 { margin: 8px 0 2px; color: #9f9; font-size: 11px; text-transform: uppercase; }
.tunables label span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tunables input[type=range] { width: 100%; min-width: 0; }
.tunables label { display: grid; grid-template-columns: 104px minmax(0, 1fr) 56px; gap: 4px; align-items: center; }
.tunables input[type=number] { width: 56px; background: #221e2c; color: inherit; border: 1px solid #3a3446; font: inherit; }
.tunables-bar { position: sticky; top: -6px; background: #120e16; padding: 4px 0; display: flex; gap: 4px; }
.tunables button { background: #2a2236; color: inherit; border: 1px solid #4a4058; font: inherit; padding: 2px 6px; cursor: pointer; }`;
  document.head.appendChild(s);
}
