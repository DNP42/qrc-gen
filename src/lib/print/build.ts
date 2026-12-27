import qrcode from 'qrcode-generator';
import {
  CAP, X_HEIGHT, circle, inkHeight, outline, points, rect, setText,
  type Circle, type Cmd, type Shape, type Weight,
} from './shapes';
import {
  FABRICS, INKS, LIMITS, LOOKS, resolve, template,
  type FieldId, type InkId, type Look, type PrintSettings,
} from './templates';

export type RuleId =
  | 'edge' | 'size' | 'fit' | 'contrast' | 'glyph' | 'link'
  | 'module' | 'qrSide' | 'quiet' | 'bleed' | 'transparent' | 'inks';
export interface Check {
  id: RuleId;
  status: 'pass' | 'fail' | 'info';
  value?: number;
  min?: number;
  field?: FieldId;
  /** Characters the font does not have. */
  chars?: string;
}

interface TextItem {
  field: FieldId;
  text: string;
  size: number;
  ink: InkId;
  /** Colour behind the text. */
  on: string;
  cmds: Cmd[];
  missing: string[];
  tooLong: boolean;
}
type Minimum = { cap: number; xHeight: number; module: number; qrSide: number };

export interface Artwork {
  shapes: Shape[];
  w: number;
  h: number;
  round: boolean;
  wear: boolean;
  checks: Check[];
}
interface Draft extends Artwork {
  s: PrintSettings;
  look: Look;
  min: Minimum;
  texts: TextItem[];
  qr: { module: number; side: number } | 'too-long' | null;
}

/* ---------- colour ---------- */

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}
/** Claw marks must show on what is behind them. */
const clawOn = (look: Look, ground: InkId): InkId =>
  contrast(INKS[look.claw].hex, INKS[ground].hex) < 1.5 ? 'violet' : look.claw;

/* ---------- text ---------- */

/** Smallest font size that keeps the letters above the limit. */
const minSize = (text: string, min: Minimum) =>
  /\p{Ll}/u.test(text) ? min.xHeight / X_HEIGHT : min.cap / CAP;

interface Line {
  field: FieldId | null;
  text: string;
  weight: Weight;
  x: number;
  /** Baseline. */
  y: number;
  max: number;
  size: number;
  ink: InkId;
  on: string;
  align?: 'middle' | 'left';
}
/** One straight line. It shrinks to fit `max`, but not below the readable minimum. */
function line(d: Draft, { field, text, weight, x, y, max, size, ink, on, align = 'middle' }: Line) {
  if (!field || !text.trim()) return;
  let run = setText(text, weight, size);
  if (run.width > max) {
    size = Math.max(minSize(text, d.min), (size * max) / run.width);
    run = setText(text, weight, size);
  }
  const left = align === 'middle' ? x - run.width / 2 : x;
  const cmds = run.letters.flatMap((l) => outline(l, (a, b) => [left + l.x + a, y - b]));
  d.shapes.push({ cmds, fill: ink });
  d.texts.push({ field, text, size, ink, on, cmds, missing: run.missing, tooLong: run.width > max + 0.01 });
}

/** Text on a circle. Returns the angle it takes, in degrees. */
function ring(d: Draft, field: FieldId | null, text: string, [cx, cy, rOut]: Circle, rIn: number, size: number, top: boolean) {
  if (!field || !text.trim()) return 0;
  const { look, min } = d;
  const floor = minSize(text, min);
  size = Math.max(size, floor);
  const body = /\p{Lu}/u.test(text) ? CAP : X_HEIGHT;
  const limit = rOut - LIMITS.safeRound * Math.max(1, rOut / 45) - 0.1;
  const middle = (rIn + rOut) / 2;
  let run = setText(text, '900', size, size * 0.16);
  let base = 0;
  let span = 0;
  for (;;) {
    const [up, down] = inkHeight(run);
    // Centre the letters in the ring, but keep accents and tails clear of the cut.
    base = top
      ? Math.min(middle - (body * size) / 2, limit - up)
      : Math.min(middle + (body * size) / 2, limit - down);
    span = ((run.width / base) * 180) / Math.PI;
    if (span <= LIMITS.arc || size <= floor) break;
    size = Math.max(floor, size * 0.98);
    run = setText(text, '900', size, size * 0.16);
  }
  const cmds = run.letters.flatMap((l) => {
    const turn = (l.x + l.advance / 2 - run.width / 2) / base;
    const angle = top ? Math.PI / 2 - turn : -Math.PI / 2 + turn;
    const tilt = top ? angle - Math.PI / 2 : angle + Math.PI / 2;
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    return outline(l, (a, b) => {
      const u = a - l.advance / 2;
      return [cx + base * Math.cos(angle) + u * cos - b * sin, cy - (base * Math.sin(angle) + u * sin + b * cos)];
    });
  });
  d.shapes.push({ cmds, fill: look.text });
  d.texts.push({
    field, text, size, ink: look.text, on: INKS[look.ground].hex, cmds,
    missing: run.missing, tooLong: span > LIMITS.arc + 0.01,
  });
  return span;
}

/* ---------- the mark: one or two rows of heavy letters ---------- */

const MARK_GAP = 0.09;
/** Rows scaled to one width. A short row ("4") stops growing at 62% of the width. */
function markRows(mark: readonly string[], width: number) {
  return mark.filter((t) => t.trim()).flatMap((t) => {
    const run = setText(t.trim(), '1000', 1);
    const cmds = run.letters.flatMap((l) => outline(l, (a, b) => [l.x + a, -b]));
    if (!cmds.length) return [];
    const xs = points(cmds).map((p) => p[0]);
    const ys = points(cmds).map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = Math.min(width / (x1 - x0), (width * 0.62) / (y1 - y0));
    return [{ cmds, k, mid: (x0 + x1) / 2, top: y0, h: (y1 - y0) * k }];
  });
}
const markHeight = (mark: readonly string[], width: number) => {
  const rows = markRows(mark, width);
  return rows.reduce((sum, r) => sum + r.h, 0) + Math.max(0, rows.length - 1) * width * MARK_GAP;
};
/** `edge` puts a line of that ink around the letters; 'knock' leaves a gap instead. */
function mark(d: Draft, cx: number, cy: number, width: number, ink: InkId, edge?: InkId | 'knock') {
  const rows = markRows(d.s.mark, width);
  let y = cy - markHeight(d.s.mark, width) / 2;
  const cmds: Cmd[] = [];
  for (const r of rows) {
    for (const c of r.cmds) {
      const moved = c.map((v, i) =>
        i === 0 ? v : i % 2 ? cx + ((v as number) - r.mid) * r.k : y + ((v as number) - r.top) * r.k,
      );
      cmds.push(moved as unknown as Cmd);
    }
    y += r.h + width * MARK_GAP;
  }
  if (!cmds.length) return;
  if (edge) d.shapes.push({ cmds, fill: edge === 'knock' ? ink : edge, stroke: width * 0.07, knock: edge === 'knock' });
  d.shapes.push({ cmds, fill: ink });
}

/* ---------- claw marks ---------- */

const CLAWS = [
  { y: -0.36, start: 0.16, fat: 0.7 },
  { y: -0.12, start: 0, fat: 1 },
  { y: 0.13, start: 0.05, fat: 0.95 },
  { y: 0.36, start: 0.2, fat: 0.65 },
];
/** Four torn strokes. The seed is fixed: the same design always prints the same. */
function claws(d: Draft, x0: number, x1: number, cy: number, h: number, fill: InkId, clip?: Circle) {
  let seed = 42;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (const c of CLAWS) {
    const from = x0 + c.start * (x1 - x0);
    const upper: [number, number][] = [];
    const lower: [number, number][] = [];
    for (let t = 0; t < 1; t += 0.008 + random() * 0.024) {
      const x = from + (x1 - from) * t;
      const y = cy + c.y * h + h * 0.16 - h * (0.24 * t + 0.08 * t * t);
      const half = h * 0.036 * c.fat * Math.min(1, (t * 2.6) ** 0.7);
      const tear = h * 0.012 * Math.min(1, t * 6);
      upper.push([x, y - half - random() * tear]);
      lower.push([x, y + half + random() * tear]);
    }
    const cmds: Cmd[] = [...upper, ...lower.reverse()].map(([x, y], i) => [i ? 'L' : 'M', x, y]);
    d.shapes.push({ cmds: [...cmds, ['Z']], fill, clip });
  }
}

/* ---------- QR code ---------- */

/**
 * Square modules, dark on white, quiet zone inside `box`. Separate from the
 * styled generator on purpose: print needs plain modules in mm. UTF-8, like
 * buildOptions() in lib/qr.ts. A mark in the middle raises M to H.
 */
function qrCode(d: Draft, cx: number, cy: number, box: number) {
  const { s, look } = d;
  const withMark = s.qrMark && s.mark.some((t) => t.trim());
  const qr = qrcode(0, withMark ? 'H' : 'M');
  try {
    // The library keeps 8 bits per character, so give it one character per UTF-8 byte.
    qr.addData(String.fromCharCode(...new TextEncoder().encode(s.url.trim() || ' ')));
    qr.make();
  } catch {
    d.qr = 'too-long';
    return;
  }
  const n = qr.getModuleCount();
  const u = box / (n + 2 * LIMITS.quiet);
  const side = n * u;
  const [x0, y0] = [cx - side / 2, cy - side / 2];
  const cmds: Cmd[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      let end = c;
      while (end + 1 < n && qr.isDark(r, end + 1)) end++;
      // A hair of overlap, so no light line shows between rows.
      cmds.push(...rect(x0 + c * u, y0 + r * u, (end - c + 1) * u, u * (r + 1 < n ? 1.01 : 1), 'ink').cmds);
      c = end;
    }
  }
  d.shapes.push({ cmds, fill: 'ink' });
  if (withMark) {
    const r = side * 0.115;
    d.shapes.push(circle(cx, cy, r + u * 0.6, 'white'), circle(cx, cy, r, look.badge));
    const tall = markHeight(s.mark, 1);
    mark(d, cx, cy, Math.min(r * 1.22, (r * 1.45) / tall), 'white');
  }
  d.qr = { module: u, side };
}

/* ---------- layouts ---------- */

const hex = (id: InkId) => INKS[id].hex;

/** The round badge: a ring with text around a disc with the mark or a QR code. */
function badge(d: Draft, cx: number, cy: number, r: number, withQr: boolean) {
  const { s, look, shapes } = d;
  const { fields } = resolve(s.template, s.place, s.art).layout;
  const k = r / 25;
  const inner = withQr ? r - Math.max(6.6, 6.8 * k) : 17.7 * k;
  const [top, bottom, small] = s.text;
  shapes.push(circle(cx, cy, inner, withQr ? 'white' : look.inner));
  if (withQr) qrCode(d, cx, cy, inner * Math.SQRT2);
  else {
    const line3 = small.trim();
    if (s.claws) claws(d, cx - inner, cx + inner * 1.02, cy, inner * 2, look.claw, [cx, cy, inner]);
    const width = (line3 ? 19.5 : 22.5) * k;
    const tall = markHeight(s.mark, width);
    mark(d, cx, line3 ? cy - 2.6 * k : cy, tall > 24 * k ? (width * 24 * k) / tall : width, look.logo, s.claws ? look.inner : undefined);
    if (line3) {
      const y = cy + 13.1 * k;
      const half = Math.sqrt(Math.max(0, inner ** 2 - (y - cy + 0.4 * k) ** 2)) - 1.2 * k;
      if (s.claws) {
        const w = Math.min(2 * half, setText(line3, '900', 2.75 * k).width) + 1.6 * k;
        shapes.push(rect(cx - w / 2, y - 2.5 * k, w, 3.4 * k, look.inner, 1.2 * k));
      }
      line(d, { field: fields[2], text: line3, weight: '900', x: cx, y, max: 2 * half, size: 2.75 * k, ink: look.logo, on: hex(look.inner) });
    }
  }
  const a = ring(d, fields[0], top, [cx, cy, r], inner, 3.3 * k, true);
  const b = ring(d, fields[1], bottom, [cx, cy, r], inner, 3.3 * k, false);
  if (a && b) {
    // Dots sit halfway between the ends of the two texts.
    const tilt = (((a - b) / 4) * Math.PI) / 180;
    const mid = (inner + r) / 2;
    for (const side of [-1, 1]) {
      shapes.push(circle(cx + side * mid * Math.cos(tilt), cy + mid * Math.sin(tilt), 1.1 * k, look.dot));
    }
  }
}

function tableCard(d: Draft) {
  const { s, look, w, shapes } = d;
  const { fields } = resolve(s.template, s.place, s.art).layout;
  const k = w / 105;
  const [cx, qy, box] = [w / 2, 86 * k, 72 * k];
  const text = { x: cx, max: w - 2 * LIMITS.safeRect - 4 * k, ink: look.text, on: hex(look.ground) };
  if (s.claws) claws(d, -LIMITS.bleed, w + LIMITS.bleed + 3, qy, 74 * k, clawOn(look, look.ground));
  line(d, { ...text, field: fields[0], text: s.text[0], weight: '1000', y: (s.text[1].trim() ? 24 : 29) * k, size: 13 * k });
  line(d, { ...text, field: fields[1], text: s.text[1], weight: '900', y: 36 * k, size: 7.2 * k });
  shapes.push(circle(cx + box / 2 - k, qy - box / 2 + k, 4.4 * k, look.dot), rect(cx - box / 2, qy - box / 2, box, box, 'white', 5 * k));
  qrCode(d, cx, qy, box);
  line(d, { ...text, field: fields[2], text: s.text[2], weight: '1000', y: 137 * k, size: 8 * k });
}

function cardSide(d: Draft) {
  const { s, look, w, h, shapes } = d;
  const { fields } = resolve(s.template, s.place, s.art).layout;
  const box = 41;
  const left = 5.5;
  const qx = w - 6 - box / 2;
  const text = { x: left, max: w - 10 - box - left, ink: look.text, on: hex(look.ground), align: 'left' as const };
  if (s.claws) claws(d, 30, w + LIMITS.bleed + 3, h / 2, 44, clawOn(look, look.ground));
  mark(d, left + 11, 17, 22, look.text, s.claws ? look.ground : undefined);
  shapes.push(rect(qx - box / 2, (h - box) / 2, box, box, 'white', 3));
  qrCode(d, qx, h / 2, box);
  line(d, { ...text, field: fields[0], text: s.text[0], weight: '900', y: 39.4, size: 2.8 });
  line(d, { ...text, field: fields[1], text: s.text[1], weight: '900', y: 43.3, size: 2.5 });
  line(d, { ...text, field: fields[2], text: s.text[2], weight: '1000', y: 49.3, size: 4 });
}

/** Loose art on fabric: no background, colours picked to show on the garment. */
function onFabric(d: Draft) {
  const { s, look, w, h, shapes } = d;
  const { layout, art } = resolve(s.template, s.place, s.art);
  const cloth = FABRICS[s.fabric];
  const main: InkId = contrast(hex('white'), cloth) >= contrast(hex('ink'), cloth) ? 'white' : 'ink';
  const accent = look.accents.find((i) => contrast(hex(i), cloth) >= 1.8) ?? main;
  const second = contrast(hex(accent), cloth) >= LIMITS.contrast ? accent : main;
  const [a, b, c] = s.text.map((t) => t.trim());
  const cx = w / 2;
  const base = { x: cx, max: w, on: cloth };
  const row = (i: 0 | 1 | 2, y: number, size: number, ink: InkId, weight: Weight = '1000') =>
    line(d, { ...base, field: layout.fields[i], text: s.text[i], weight, y, size, ink });

  if (art === 'badge') {
    const r = Math.min(w, h) / 2;
    shapes.push(circle(cx, r, r, look.ground));
    badge(d, cx, r, r, false);
    return;
  }
  if (art === 'line') {
    // One row, for the front of a cap.
    const word = s.mark.map((t) => t.trim()).join('');
    const one = { ...d, s: { ...s, mark: [word, ''] as [string, string] } };
    const room = a ? h * 0.66 : h;
    const tall = markHeight(one.s.mark, w) || 1;
    mark(one, cx, room / 2, Math.min(w, (w * room) / tall), main);
    row(0, h - 0.5, h * 0.2, second);
    return;
  }
  // Heights of the text rows, so the mark or the QR code takes what is left.
  const rows = [a ? 0.17 : 0, b ? 0.1 : 0, c ? 0.09 : 0].map((v) => v * w);
  const room = h - rows[0] - rows[1] - rows[2];
  if (art === 'qr') {
    const box = Math.min(w * 0.86, room);
    if (a) row(0, w * 0.115, w * 0.16, main);
    if (b) row(1, rows[0] + w * 0.065, w * 0.09, second, '900');
    const top = rows[0] + rows[1];
    if (s.claws) claws(d, 0, w, top + box / 2, box, accent);
    shapes.push(rect(cx - box / 2, top, box, box, 'white', box * 0.06));
    qrCode(d, cx, top + box / 2, box);
    row(2, top + box + w * 0.075, w * 0.066, main, '900');
    return;
  }
  const full = w * 0.64;
  const tall = markHeight(s.mark, full) || 1;
  const width = Math.min(full, (full * room * 0.98) / tall);
  const height = markHeight(s.mark, width);
  if (s.claws) claws(d, 0, w, height / 2, Math.max(height, w * 0.4), accent);
  mark(d, cx, height / 2, width, main, s.claws ? 'knock' : undefined);
  row(0, height + w * 0.155, w * 0.135, main);
  row(1, height + rows[0] + w * 0.08, w * 0.09, second, '900');
  row(2, height + rows[0] + rows[1] + w * 0.07, w * 0.06, main, '900');
}

/* ---------- rules ---------- */

function check(d: Draft): Check[] {
  const { texts, qr, min, w, h, round, wear } = d;
  const out: Check[] = [];
  const add = (id: RuleId, ok: boolean, more: Omit<Check, 'id' | 'status'> = {}) =>
    out.push({ id, status: ok ? 'pass' : 'fail', ...more });

  if (texts.length) {
    if (!wear) {
      const need = round ? LIMITS.safeRound : LIMITS.safeRect;
      let near = Infinity;
      let field = texts[0].field;
      for (const t of texts) {
        for (const [x, y] of points(t.cmds)) {
          const gap = round ? w / 2 - Math.hypot(x - w / 2, y - h / 2) : Math.min(x, y, w - x, h - y);
          if (gap < near) [near, field] = [gap, t.field];
        }
      }
      add('edge', near >= need - 1e-6, { value: near, min: need, field });
    }
    const small = texts
      .map((t) => {
        const lower = /\p{Ll}/u.test(t.text);
        return { field: t.field, value: t.size * (lower ? X_HEIGHT : CAP), min: lower ? min.xHeight : min.cap };
      })
      .sort((a, b) => a.value / a.min - b.value / b.min)[0];
    add('size', small.value >= small.min - 1e-3, small);
    const long = texts.find((t) => t.tooLong);
    add('fit', !long, { field: long?.field });
    const weak = texts.map((t) => ({ field: t.field, value: contrast(hex(t.ink), t.on) })).sort((a, b) => a.value - b.value)[0];
    add('contrast', weak.value >= LIMITS.contrast, { ...weak, min: LIMITS.contrast });
  }
  const chars = [...new Set([...texts.flatMap((t) => t.missing), ...d.s.mark.flatMap((t) => setText(t, '1000', 1).missing)])];
  if (chars.length) add('glyph', false, { chars: chars.join(' ') });
  if (qr === 'too-long') add('link', false);
  else if (qr) {
    add('module', qr.module >= min.module, { value: qr.module, min: min.module });
    add('qrSide', qr.side >= min.qrSide, { value: qr.side, min: min.qrSide });
    add('quiet', true, { value: LIMITS.quiet });
  }
  if (wear) {
    out.push({ id: 'transparent', status: 'pass' });
    out.push({ id: 'inks', status: 'info', value: new Set(d.shapes.filter((i) => !i.knock).map((i) => i.fill)).size });
  } else add('bleed', true, { value: LIMITS.bleed });
  return out;
}

/** Settings in, shapes and rule results out. No DOM, no state. */
export function build(s: PrintSettings): Artwork {
  const t = template(s.template);
  const [w, h] = s.size;
  const wear = t.kind === 'wear';
  const d: Draft = {
    s, w, h, wear, round: t.kind === 'paper' && t.round, look: LOOKS[s.look],
    min: LIMITS[t.kind === 'wear' ? t.limits : 'paper'], shapes: [], texts: [], qr: null, checks: [],
  };
  if (wear) onFabric(d);
  else {
    const b = LIMITS.bleed;
    d.shapes.push(rect(-b, -b, w + 2 * b, h + 2 * b, d.look.ground));
    if (d.round) badge(d, w / 2, h / 2, w / 2, s.template === 'round-qr');
    else if (s.template === 'table-card') tableCard(d);
    else cardSide(d);
  }
  return { shapes: d.shapes, w, h, round: d.round, wear, checks: check(d) };
}
