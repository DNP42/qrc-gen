import glyphData from './glyphs.json';
import type { InkId } from './templates';

/** Path commands in mm, y down. Only M, L, C and Z, so SVG, canvas and PDF share them. */
export type Cmd = ['M' | 'L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];
export type Circle = [cx: number, cy: number, r: number];

export interface Shape {
  cmds: Cmd[];
  fill: InkId;
  /** Outline in the same ink, mm. */
  stroke?: number;
  clip?: Circle;
  /** Erase what lies below instead of painting: a gap where the fabric shows. */
  knock?: boolean;
}

export type Weight = '900' | '1000';
interface Face {
  upm: number;
  glyphs: Record<string, [number, string]>;
  kern: Record<string, number>;
}
const FACES = glyphData as unknown as Record<Weight, Face>;

/** Nunito capital height and x-height, as a share of the font size. */
export const CAP = 0.705;
export const X_HEIGHT = 0.484;

type Point = [number, number];
type Move = (x: number, y: number) => Point;

export function points(cmds: Cmd[]): Point[] {
  const out: Point[] = [];
  for (const c of cmds) for (let i = 1; i < c.length; i += 2) out.push([c[i] as number, c[i + 1] as number]);
  return out;
}

const K = 0.5522848;
export function circle(x: number, y: number, r: number, fill: InkId, extra: Partial<Shape> = {}): Shape {
  const k = r * K;
  return {
    fill,
    cmds: [
      ['M', x + r, y],
      ['C', x + r, y + k, x + k, y + r, x, y + r],
      ['C', x - k, y + r, x - r, y + k, x - r, y],
      ['C', x - r, y - k, x - k, y - r, x, y - r],
      ['C', x + k, y - r, x + r, y - k, x + r, y],
      ['Z'],
    ],
    ...extra,
  };
}

export function rect(x: number, y: number, w: number, h: number, fill: InkId, r = 0): Shape {
  if (!r) return { fill, cmds: [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']] };
  const k = r * (1 - K);
  return {
    fill,
    cmds: [
      ['M', x + r, y], ['L', x + w - r, y],
      ['C', x + w - k, y, x + w, y + k, x + w, y + r], ['L', x + w, y + h - r],
      ['C', x + w, y + h - k, x + w - k, y + h, x + w - r, y + h], ['L', x + r, y + h],
      ['C', x + k, y + h, x, y + h - k, x, y + h - r], ['L', x, y + r],
      ['C', x, y + k, x + k, y, x + r, y], ['Z'],
    ],
  };
}

interface Letter {
  path: string;
  k: number;
  x: number;
  advance: number;
}
export interface Run {
  letters: Letter[];
  width: number;
  /** Characters the font does not have. */
  missing: string[];
}

/** Set one line of text. `size` and `track` are mm. */
export function setText(text: string, weight: Weight, size: number, track = 0): Run {
  const face = FACES[weight];
  const k = size / face.upm;
  const letters: Letter[] = [];
  const missing: string[] = [];
  let x = 0;
  let prev = '';
  for (const ch of text.normalize('NFC')) {
    const g = Object.hasOwn(face.glyphs, ch) ? face.glyphs[ch] : undefined;
    if (!g) {
      missing.push(ch);
      continue;
    }
    x += (Object.hasOwn(face.kern, prev + ch) ? face.kern[prev + ch] : 0) * k;
    letters.push({ path: g[1], k, x, advance: g[0] * k });
    x += g[0] * k + track;
    prev = ch;
  }
  return { letters, width: Math.max(0, x - track), missing };
}

/** Outline of one letter. `move` maps letter space (mm, y up) to the page. */
export function outline({ path, k }: Letter, move: Move): Cmd[] {
  const out: Cmd[] = [];
  const at = (x: number, y: number) => move(x * k, y * k);
  let cx = 0;
  let cy = 0;
  for (const [, op, args] of path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    if (op === 'Z') {
      out.push(['Z']);
      continue;
    }
    const n = args.split(' ').map(Number);
    const x = n[n.length - 2];
    const y = n[n.length - 1];
    if (op === 'M' || op === 'L') out.push([op, ...at(x, y)]);
    else if (op === 'C') out.push(['C', ...at(n[0], n[1]), ...at(n[2], n[3]), ...at(x, y)]);
    else {
      // Quadratic to cubic: PDF has no quadratic curve.
      out.push([
        'C',
        ...at(cx + (2 / 3) * (n[0] - cx), cy + (2 / 3) * (n[1] - cy)),
        ...at(x + (2 / 3) * (n[0] - x), y + (2 / 3) * (n[1] - y)),
        ...at(x, y),
      ]);
    }
    cx = x;
    cy = y;
  }
  return out;
}

/** Furthest ink above and below the baseline, mm. */
export function inkHeight(run: Run): [up: number, down: number] {
  let up = 0;
  let down = 0;
  for (const l of run.letters) {
    for (const [, y] of points(outline(l, (a, b) => [a, b]))) {
      up = Math.max(up, y);
      down = Math.max(down, -y);
    }
  }
  return [up, down];
}
