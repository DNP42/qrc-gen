import type { Artwork } from './build';
import { svgBody } from './output';
import { FABRICS, LIMITS, resolve, type PrintSettings } from './templates';

/** Preview drawings. Garments are simple flat shapes in mm; x = 0 is the middle. Never exported. */

interface Garment {
  box: [x: number, y: number, w: number, h: number];
  /** Filled with the fabric colour. */
  body: string;
  /** Seams and folds. */
  seams: string;
}

const TEE = 'C-60 26 60 26 85 0 L200 34 Q236 46 254 78 L372 262 L282 312 L252 262 L254 716 Q0 736 -254 716 L-252 262 L-282 312 L-372 262 L-254 78 Q-236 46 -200 34Z';
const HOODIE = 'L206 40 Q246 54 262 96 L372 604 L292 624 L262 330 L264 690 Q0 706 -264 690 L-262 330 L-292 624 L-372 604 L-262 96 Q-246 54 -206 40Z';

function garment({ template, place }: PrintSettings): Garment {
  const back = place === 'back';
  switch (template) {
    case 'hoodie':
      return {
        box: [-390, -150, 780, 870],
        body: back
          ? `M-100 4 Q0 -20 100 4 ${HOODIE} M-104 8 Q-150 -120 0 -136 Q150 -120 104 8 Q80 126 0 132 Q-80 126 -104 8Z`
          : `M-100 4 Q0 60 100 4 ${HOODIE} M-104 10 Q-146 -120 0 -136 Q146 -120 104 10 Q60 70 0 84 Q-60 70 -104 10Z`,
        seams:
          (back
            ? 'M-104 8 Q-80 126 0 132 Q80 126 104 8 M0 -136 V132'
            : 'M-104 10 Q-60 70 0 84 Q60 70 104 10 M-70 -8 Q-60 -92 0 -98 Q60 -92 70 -8 Q40 44 0 56 Q-40 44 -70 -8 M-24 76 V108 M24 76 V104 M-120 412 H120 L172 530 V600 H-172 V530 Z') +
          ' M-262 330 L-236 110 M262 330 L236 110 M-264 660 Q0 676 264 660 M-366 578 L-288 597 M366 578 L288 597',
      };
    case 'tote':
      return {
        box: [-230, -230, 460, 660],
        body: 'M-190 0 H190 L196 400 Q0 410 -196 400Z M-104 10 V-90 Q-104 -210 0 -210 Q104 -210 104 -90 V10 H80 V-90 Q80 -186 0 -186 Q-80 -186 -80 -90 V10Z',
        seams: 'M-190 26 H190 M-104 0 V40 H-80 V0 M104 0 V40 H80 V0',
      };
    case 'cap':
      return {
        box: [-125, -14, 250, 172],
        body: 'M-92 108 Q-98 6 0 2 Q98 6 92 108 Q0 88 -92 108Z M-94 108 Q0 84 94 108 Q124 126 112 142 Q0 104 -112 142 Q-124 126 -94 108Z',
        seams: 'M-92 108 Q0 88 92 108 M0 2 V26 M-34 6 Q-66 40 -66 100 M34 6 Q66 40 66 100 M-6 2 Q0 -4 6 2 M-108 134 Q0 98 108 134',
      };
    default:
      return {
        box: [-390, -14, 780, 756],
        body: `M-85 0 ${back ? TEE.replace('26 60 26', '14 60 14') : TEE.replace('C-60 26 60 26', 'C-62 74 62 74')}`,
        seams:
          (back ? 'M-98 5 C-66 30 66 30 98 5' : 'M-98 5 C-72 92 72 92 98 5') +
          ' M-252 262 L-232 70 M252 262 L232 70 M-360 252 L-280 297 M360 252 L280 297 M-254 698 Q0 718 254 698',
      };
  }
}

const isLight = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5), 16) > 420;

export type View = 'result' | 'guides';

/** One SVG string. Like svgBody(), it holds no user text. */
export function preview(a: Artwork, s: PrintSettings, view: View): string {
  const svg = (box: number[], body: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" aria-hidden="true">${body}</svg>`;
  const thin = Math.max(a.w, a.h) / 420;
  const dashes = `stroke-dasharray="${thin * 5} ${thin * 4}"`;

  if (a.wear) {
    const cloth = FABRICS[s.fabric];
    const line = isLight(cloth) ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.3)';
    const guide = isLight(cloth) ? '#0b6b2c' : '#39ff7a';
    const area = `<rect width="${a.w}" height="${a.h}" fill="none" stroke="${guide}" stroke-width="${thin * 1.4}" ${dashes}/>`;
    if (view === 'guides') {
      const m = a.w * 0.06;
      return svg([-m, -m, a.w + 2 * m, a.h + 2 * m], `<rect x="${-m}" y="${-m}" width="${a.w + 2 * m}" height="${a.h + 2 * m}" fill="${cloth}"/>${svgBody(a, 'w')}${area}`);
    }
    const g = garment(s);
    const { spot } = resolve(s.template, s.place, s.art);
    const seam = g.box[2] / 260;
    return svg(
      g.box,
      `<path d="${g.body}" fill="${cloth}" stroke="${line}" stroke-width="${seam}" stroke-linejoin="round"/>` +
        `<path d="${g.seams}" fill="none" stroke="${line}" stroke-width="${seam * 0.7}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<g transform="translate(${(spot?.x ?? 0) - a.w / 2} ${spot?.y ?? 0})">${svgBody(a, 'm')}</g>`,
    );
  }

  const b = LIMITS.bleed;
  const trim = (inset: number, attrs: string) =>
    a.round
      ? `<circle cx="${a.w / 2}" cy="${a.h / 2}" r="${a.w / 2 - inset}" ${attrs}/>`
      : `<rect x="${inset}" y="${inset}" width="${a.w - 2 * inset}" height="${a.h - 2 * inset}" ${attrs}/>`;
  const pad = b + 4;
  const box = [-pad, -pad, a.w + 2 * pad, a.h + 2 * pad];
  if (view === 'result') {
    return svg(box, `<clipPath id="trim">${trim(0, '')}</clipPath><g clip-path="url(#trim)">${svgBody(a, 'r')}</g>`);
  }
  const marks = [[0, 0], [a.w, 0], [0, a.h], [a.w, a.h]]
    .map(([x, y]) => {
      const [dx, dy] = [x ? 1 : -1, y ? 1 : -1];
      return `M${x} ${y + dy * (b + 0.8)}v${dy * 3}M${x + dx * (b + 0.8)} ${y}h${dx * 3}`;
    })
    .join('');
  return svg(
    box,
    svgBody(a, 'g') +
      trim(0, `fill="none" stroke="#ff2fa0" stroke-width="${thin * 1.4}"`) +
      trim(a.round ? LIMITS.safeRound : LIMITS.safeRect, `fill="none" stroke="#39ff7a" stroke-width="${thin}" ${dashes}`) +
      `<path d="${marks}" stroke="#f2f2f2" stroke-width="${thin}" fill="none"/>`,
  );
}
