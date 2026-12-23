// Debug overlay (1 / backtick / F1, only with ?debug). Boxes and labels are drawn in world space on
// the game canvas; the readout is a side panel to the LEFT of the game (the tunables panel is on the
// right), so it never covers play. The panel uses the sandbox's look: sections, 0..1 meters with a
// value and a band, plain text rows. Milestone: M1 (readout), M2+ (boxes), QA after M7 (side panel,
// meters).

export const PANEL_W = 260; // CSS px

/** Meter colour by value, like the sandbox: red, orange, yellow, green. */
export const meterColor = (v) => (v < 0.25 ? '#e0504a' : v < 0.5 ? '#e0a04a' : v < 0.8 ? '#d8c25a' : '#6fbf6a');

/**
 * @param {{root?: HTMLElement|null, onShow?: (visible: boolean) => void}} [opts] root hosts the side
 *   panel (none in tests: the readout is skipped); onShow lets the page make room for it.
 */
export function createOverlay({ root = null, onShow = null } = {}) {
  const boxes = [], labels = [], rows = new Map(); // section -> Map(name -> row)
  let panel = null, pctx = null, section = 'VALUES', tick = 0;
  if (root && typeof document !== 'undefined') {
    panel = document.createElement('canvas');
    panel.className = 'debug-overlay';
    panel.hidden = true;
    Object.assign(panel.style, { position: 'absolute', left: '0', top: '0', bottom: '0', width: `${PANEL_W}px`, height: '100%', pointerEvents: 'none', background: '#14111b', borderRight: '1px solid #3a3446' });
    root.appendChild(panel);
    pctx = panel.getContext('2d');
  }
  const put = (sec, name, row) => { if (!rows.has(sec)) rows.set(sec, new Map()); rows.get(sec).set(name, { ...row, tick }); };

  const overlay = {
    visible: false,
    toggle() { overlay.visible = !overlay.visible; if (panel) panel.hidden = !overlay.visible; onShow?.(overlay.visible); },
    box(x, y, w, h, color = '#0f0') { boxes.push({ x, y, w, h, color }); },
    label(x, y, text) { labels.push({ x, y, text }); },
    /** Rows that follow go under this heading until the next call. */
    section(name) { section = name; },
    /** A text row. */
    value(name, v, sec = section) { put(sec, name, { text: typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : String(v) }); },
    /** A 0..1 meter row with its value, an optional note (band, units) and colour. */
    meter(name, v, { note = '', color = null, sec = section } = {}) { put(sec, name, { v: Math.max(0, Math.min(1, Number(v) || 0)), note, color }); },
    /** A small line graph row. @param {string} name @param {{color: string, values: number[]}[]} lines each 0..1, oldest first */
    graph(name, lines, sec = section) { put(sec, name, { text: '', lines }); },
    /** The rows as plain data (tests, and the panel). */
    /** Rows set in the last ~half second (stale ones, like the board after stepping off, drop out). */
    rows: () => [...rows].map(([sec, m]) => ({ section: sec, rows: [...m].filter(([, r]) => tick - r.tick < 30).map(([name, r]) => ({ name, ...r })) })).filter((s) => s.rows.length),
    /** @param {CanvasRenderingContext2D} ctx game canvas */
    draw(ctx, camera, profiler, renderStats) {
      if (!overlay.visible) { boxes.length = 0; labels.length = 0; return; }
      const cx = camera?.x ?? 0, cy = camera?.y ?? 0;
      ctx.save();
      ctx.lineWidth = 1;
      for (const b of boxes) { ctx.strokeStyle = b.color; ctx.strokeRect(Math.round(b.x - cx) + 0.5, Math.round(b.y - cy) + 0.5, b.w - 1, b.h - 1); }
      ctx.font = '8px monospace'; ctx.textBaseline = 'top';
      for (const l of labels) { ctx.fillStyle = '#fff'; ctx.fillText(l.text, Math.round(l.x - cx), Math.round(l.y - cy)); }
      ctx.restore();
      boxes.length = 0; labels.length = 0;
      put('FRAME', 'fps', { text: profiler.fps().toFixed(0) });
      put('FRAME', 'update', { text: `${profiler.avg('update').toFixed(2)} ms` });
      put('FRAME', 'render', { text: `${profiler.avg('render').toFixed(2)} ms · ${renderStats?.drawCalls ?? 0} draws` });
      if (pctx) drawPanel(panel, pctx, overlay.rows());
      tick++;
    },
  };
  return overlay;
}

function drawPanel(panel, g, sections) {
  const dpr = globalThis.devicePixelRatio || 1, H = panel.clientHeight || 600;
  if (panel.width !== Math.round(PANEL_W * dpr) || panel.height !== Math.round(H * dpr)) { panel.width = Math.round(PANEL_W * dpr); panel.height = Math.round(H * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#14111b'; g.fillRect(0, 0, PANEL_W, H);
  g.textBaseline = 'alphabetic';
  const x = 8, L = 13;
  let y = 16;
  g.font = 'bold 11px ui-monospace, Menlo, monospace'; g.fillStyle = '#ffe25a'; g.fillText('VALUES · debug view', x, y); y += L + 4;
  const order = ['FRAME', ...sections.map((s) => s.section).filter((s) => s !== 'FRAME')];
  for (const name of order) {
    const sec = sections.find((s) => s.section === name);
    if (!sec || y > H - L) continue;
    g.fillStyle = '#221e2c'; g.fillRect(x - 2, y - 10, PANEL_W - 12, 13);
    g.font = 'bold 10px ui-monospace, Menlo, monospace'; g.fillStyle = '#8f87a0'; g.fillText(name, x, y); y += L + 2;
    g.font = '10px ui-monospace, Menlo, monospace';
    for (const r of sec.rows) {
      if (y > H - 4) break;
      g.fillStyle = '#a8a2b4'; g.fillText(r.name.slice(0, 11), x, y);
      if (r.v != null) {
        g.fillStyle = '#2a2533'; g.fillRect(x + 78, y - 7, 64, 7);
        g.fillStyle = r.color ?? meterColor(r.v); g.fillRect(x + 78, y - 7, Math.round(64 * r.v), 7);
        g.fillStyle = '#f4ead2'; g.fillText(r.v.toFixed(2), x + 148, y);
        g.fillStyle = '#ffe25a'; g.fillText(String(r.note).slice(0, 10), x + 182, y);
      } else if (r.lines) { y = drawGraph(g, r.lines, x + 78, y);
      } else {
        g.fillStyle = '#f4ead2';
        g.fillText(r.text.slice(0, 28), x + 78, y);
      }
      y += L;
    }
    y += 4;
  }
}

/** Lines over time in a 160 x 32 box; returns the y the next row starts from. */
function drawGraph(g, lines, x, y) {
  const w = 160, h = 32, top = y - 7;
  g.fillStyle = '#2a2533'; g.fillRect(x, top, w, h);
  for (const l of lines) {
    g.strokeStyle = l.color; g.beginPath();
    l.values.forEach((v, i) => { const px = x + (i / Math.max(1, l.values.length - 1)) * w, py = top + h - Math.max(0, Math.min(1, v)) * h; if (i) g.lineTo(px, py); else g.moveTo(px, py); });
    g.stroke();
  }
  return y + h - 8;
}
