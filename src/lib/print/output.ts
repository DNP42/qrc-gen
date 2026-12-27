import type { Artwork } from './build';
import { circle, rect, type Cmd } from './shapes';
import { INKS, LIMITS } from './templates';

/** Artwork to SVG, PNG and PDF. Text is already outlines, so no file needs a font. */

const num = (v: number) => +v.toFixed(3);
const pathData = (cmds: Cmd[]) => cmds.map(([op, ...n]) => op + (n as number[]).map(num).join(' ')).join('');
/** Bleed for paper. Clothing has none. */
const bleedOf = (a: Artwork) => (a.wear ? 0 : LIMITS.bleed);

/**
 * The shapes as SVG markup. It holds only numbers and fixed colours, never
 * text from the user, so it is safe to insert as HTML. `id` keeps references
 * apart when one page shows the art more than once.
 */
export function svgBody(a: Artwork, id: string): string {
  let out = '';
  a.shapes.forEach((s, i) => {
    const key = `${id}${i}`;
    const d = pathData(s.cmds);
    if (s.knock) {
      out =
        `<mask id="${key}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="${a.w + 20}" height="${a.h + 20}">` +
        `<rect x="-10" y="-10" width="${a.w + 20}" height="${a.h + 20}" fill="#fff"/>` +
        `<path d="${d}" fill="#000" stroke="#000" stroke-width="${num(s.stroke ?? 0)}" stroke-linejoin="round"/></mask>` +
        `<g mask="url(#${key})">${out}</g>`;
      return;
    }
    const { hex } = INKS[s.fill];
    if (s.clip) {
      const [cx, cy, r] = s.clip.map(num);
      out += `<clipPath id="${key}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`;
    }
    out +=
      `<path d="${d}" fill="${hex}"` +
      (s.stroke ? ` stroke="${hex}" stroke-width="${num(s.stroke)}" stroke-linejoin="round"` : '') +
      (s.clip ? ` clip-path="url(#${key})"` : '') +
      '/>';
  });
  return out;
}

export function toSvg(a: Artwork): Blob {
  const b = bleedOf(a);
  const [w, h] = [a.w + 2 * b, a.h + 2 * b];
  return new Blob(
    [`<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="${-b} ${-b} ${w} ${h}">${svgBody(a, 'p')}</svg>`],
    { type: 'image/svg+xml' },
  );
}

/** 300 dpi is what garment printers ask for; small paper pieces get 600. */
export const dpiOf = (a: Artwork) => (a.wear ? 300 : 600);

export async function toPng(a: Artwork): Promise<Blob> {
  const b = bleedOf(a);
  const dpi = dpiOf(a);
  const k = dpi / 25.4;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((a.w + 2 * b) * k);
  canvas.height = Math.round((a.h + 2 * b) * k);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  ctx.scale(k, k);
  ctx.translate(b, b);
  ctx.lineJoin = 'round';
  for (const s of a.shapes) {
    const path = new Path2D(pathData(s.cmds));
    ctx.save();
    if (s.clip) {
      ctx.beginPath();
      ctx.arc(...s.clip, 0, 2 * Math.PI);
      ctx.clip();
    }
    if (s.knock) ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = ctx.strokeStyle = INKS[s.fill].hex;
    if (s.stroke) {
      ctx.lineWidth = s.stroke;
      ctx.stroke(path);
    }
    ctx.fill(path);
    ctx.restore();
  }
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('no image');
  return new Blob([withDpi(new Uint8Array(await blob.arrayBuffer()), dpi)], { type: 'image/png' });
}

/** Add the pHYs chunk after IHDR, so print software opens the file at its real size. */
export function withDpi(png: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  const AFTER_IHDR = 33;
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4);
  const perMetre = Math.round(dpi / 0.0254);
  view.setUint32(8, perMetre);
  view.setUint32(12, perMetre);
  chunk[16] = 1;
  let crc = ~0;
  for (const byte of chunk.subarray(4, 17)) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  view.setUint32(17, ~crc >>> 0);
  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, AFTER_IHDR));
  out.set(chunk, AFTER_IHDR);
  out.set(png.subarray(AFTER_IHDR), AFTER_IHDR + chunk.length);
  return out;
}

/**
 * CMYK vector PDF with TrimBox and BleedBox, for paper only. On fabric white
 * must be printed, and in CMYK white means "no ink", so clothing uses PNG or SVG.
 * `cutLine` adds the trim shape in the spot colour CutContour.
 */
export function pdfSource(a: Artwork, cutLine: boolean): string {
  if (a.wear) throw new Error('PDF is for paper only');
  const b = LIMITS.bleed;
  const K = 72 / 25.4;
  const [W, H] = [(a.w + 2 * b) * K, (a.h + 2 * b) * K];
  const ops = { M: 'm', L: 'l', C: 'c' };
  const path = (cmds: Cmd[]) =>
    cmds
      .map(([op, ...n]) =>
        op === 'Z'
          ? 'h'
          : `${(n as number[]).map((v, i) => num(i % 2 ? H - (v + b) * K : (v + b) * K)).join(' ')} ${ops[op]}`,
      )
      .join('\n');

  let body = '';
  for (const s of a.shapes) {
    const ink = INKS[s.fill].cmyk.map((v) => v / 100).join(' ');
    body += 'q\n';
    if (s.clip) body += `${path(circle(...s.clip, 'ink').cmds)}\nW n\n`;
    body += `${ink} k\n`;
    if (s.stroke) body += `${ink} K ${num(s.stroke * K)} w 1 j\n`;
    body += `${path(s.cmds)}\n${s.stroke ? 'B' : 'f'}\nQ\n`;
  }
  if (cutLine) {
    const trim = a.round ? circle(a.w / 2, a.h / 2, a.w / 2, 'ink') : rect(0, 0, a.w, a.h, 'ink');
    body += `q\n/Over gs /Cut CS 1 SCN 0.25 w\n${path(trim.cmds)}\nS\nQ\n`;
  }
  const resources = cutLine
    ? '<< /ColorSpace << /Cut [/Separation /CutContour /DeviceCMYK << /FunctionType 2 /Domain [0 1] /C0 [0 0 0 0] /C1 [0 1 0 0] /N 1 >>] >> /ExtGState << /Over << /Type /ExtGState /OP true /op true /OPM 1 >> >> >>'
    : '<< >>';
  const page = `[0 0 ${num(W)} ${num(H)}]`;
  const trimBox = `[${num(b * K)} ${num(b * K)} ${num(W - b * K)} ${num(H - b * K)}]`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox ${page} /BleedBox ${page} /TrimBox ${trimBox} /Resources ${resources} /Contents 4 0 R >>`,
    `<< /Length ${body.length} >>\nstream\n${body}endstream`,
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return `${String(at).padStart(10, '0')} 00000 n \n`;
  });
  const start = out.length;
  return `${out}xref\n0 5\n0000000000 65535 f \n${offsets.join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
}

/** The source is ASCII, so characters and bytes match the offsets. */
export const toPdf = (a: Artwork, cutLine: boolean) => new Blob([pdfSource(a, cutLine)], { type: 'application/pdf' });
