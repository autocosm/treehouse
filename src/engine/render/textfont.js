// Smooth text from a bundled outline font (assets/fonts/), drawn with fillText at whatever resolution
// the context is scaled to, so it stays sharp on the native-resolution UI pass (screen.js). All sizes
// are game px. Check marks and arrows are drawn as strokes, because text fonts rarely include them.
// measure() falls back to an estimate where there is no canvas, so layout works in tests.

/** Stroke marks: advance width and polylines in ems, y up from the baseline. */
const MARKS = {
  '✓': { w: 0.78, lines: [[[0.06, 0.34], [0.27, 0.1], [0.68, 0.64]]] },
  '→': { w: 0.86, lines: [[[0.06, 0.35], [0.74, 0.35]], [[0.49, 0.6], [0.74, 0.35], [0.49, 0.1]]] },
  '←': { w: 0.86, lines: [[[0.8, 0.35], [0.12, 0.35]], [[0.37, 0.6], [0.12, 0.35], [0.37, 0.1]]] },
  '↑': { w: 0.7, lines: [[[0.35, 0], [0.35, 0.68]], [[0.1, 0.43], [0.35, 0.68], [0.6, 0.43]]] },
  '↓': { w: 0.7, lines: [[[0.35, 0.7], [0.35, 0.02]], [[0.1, 0.27], [0.35, 0.02], [0.6, 0.27]]] },
};
const SPLIT = /([✓→←↑↓])/u, SPLIT_DIGITS = /([✓→←↑↓\d])/u;
const EST_ADVANCE = 0.52; // average letter width in ems, for tests without a canvas

let ruler = null;
const canMeasure = () => typeof document !== 'undefined';

/**
 * @param {{family: string, size: number, weight?: number, height: number, baseline: number, tabular?: boolean}} opts
 *   `height` is the line box and `baseline` the letters' foot below its top, all in game px;
 *   `tabular` gives every digit the same width, so a running clock does not jitter
 */
export function createTextFont({ family, size, weight = 400, height, baseline, tabular = false }) {
  const css = `${weight} ${size}px ${family}`;
  const stroke = (size * weight) / 5200; // matches the letters' stem weight

  const textWidth = (s) => {
    if (!s) return 0;
    if (!canMeasure()) return s.length * size * EST_ADVANCE;
    ruler ??= document.createElement('canvas').getContext('2d');
    setup(ruler);
    return ruler.measureText(s).width;
  };
  function setup(ctx) {
    ctx.font = css;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.textRendering = 'geometricPrecision'; // the same widths at every screen scale
  }
  const parts = (text) => text.split(tabular ? SPLIT_DIGITS : SPLIT);
  const isDigit = (part) => tabular && part.length === 1 && part >= '0' && part <= '9';
  const advance = (part) => (MARKS[part] ? MARKS[part].w * size : textWidth(isDigit(part) ? '8' : part));
  const width = (text) => parts(text).reduce((w, part) => w + advance(part), 0);

  function drawMark(ctx, mark, x, y) {
    ctx.beginPath();
    for (const line of mark.lines) line.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](x + px * size, y - py * size));
    ctx.stroke();
  }

  return {
    height,
    /** Width of `text` in whole px, rounded up. */
    measure: (text) => Math.ceil(width(String(text))),
    /** Draw with the line box's top at y and x at its left, centre or right. @returns the width drawn */
    draw(ctx, text, x, y, color = '#ffffff', align = 'left') {
      const str = String(text), w = width(str);
      let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      const base = Math.round(y) + baseline;
      ctx.save();
      setup(ctx);
      ctx.fillStyle = color; ctx.strokeStyle = color;
      ctx.lineWidth = stroke * 1.15; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const part of parts(str)) {
        const adv = advance(part);
        if (MARKS[part]) drawMark(ctx, MARKS[part], cx, base);
        else if (part) ctx.fillText(part, cx + (isDigit(part) ? (adv - textWidth(part)) / 2 : 0), base);
        cx += adv;
      }
      ctx.restore();
      return w;
    },
  };
}

/** Break `text` at spaces into as few lines as fit in `max` px, of even length (no lone last word). */
export function wrapText(font, text, max) {
  const lines = fill(font, text, max);
  for (let w = max - 10; w > 0; w -= 10) {
    const even = fill(font, text, w);
    if (even.length > lines.length || even.some((l) => font.measure(l) > w)) break;
    lines.splice(0, lines.length, ...even);
  }
  return lines;
}

function fill(font, text, max) {
  const lines = [];
  for (const word of String(text).split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && font.measure(`${last} ${word}`) <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
