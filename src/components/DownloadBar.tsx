'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDict } from '@/i18n/I18nProvider';
import { captionedPng, captionedSvg, isCaptionActive, saveBlob, type CaptionConfig } from '@/lib/caption';
import type { QRConfig } from '@/lib/qr';
import type { QRPreviewHandle } from './QRPreview';

interface Props {
  previewRef: React.RefObject<QRPreviewHandle | null>;
  defaultName: string;
  config: QRConfig;
  caption: CaptionConfig;
}

export function DownloadBar({ previewRef, defaultName, config, caption }: Props) {
  const t = useDict().download;
  const fallbackName = t.defaultNames.url;
  const [name, setName] = useState(defaultName);
  const [failed, setFailed] = useState(false);
  const [layout, setLayout] = useState<'single' | 'sheet'>('single');
  const [sizeMm, setSizeMm] = useState(40);
  const [copies, setCopies] = useState(12);
  const [printUrl, setPrintUrl] = useState<string | null>(null);

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v) || min));
  const size = clamp(sizeMm, 10, 180);
  const count = layout === 'sheet' ? clamp(copies, 1, 200) : 1;

  // Print once the image sits in the print root; drop it again after the dialog.
  useEffect(() => {
    if (!printUrl) return;
    const done = () => setPrintUrl(null);
    window.addEventListener('afterprint', done, { once: true });
    const id = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('afterprint', done);
      URL.revokeObjectURL(printUrl);
    };
  }, [printUrl]);

  const print = async () => {
    setFailed(false);
    try {
      const blob = await captionedPng(config, caption);
      setPrintUrl(URL.createObjectURL(blob));
    } catch {
      setFailed(true);
    }
  };

  // Drop combining marks first so č/š/ž become c/s/z ("račun" -> "racun")
  // instead of "-" ("ra-un"); anything still outside ASCII becomes "-".
  const safe =
    name
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_\-]/g, '-') || fallbackName;

  // Plain SVG: the original download path, untouched. PNG always goes through
  // the composite so it is exported larger and on an opaque backdrop.
  const download = async (ext: 'png' | 'svg') => {
    setFailed(false);
    if (ext === 'svg' && !isCaptionActive(caption)) {
      previewRef.current?.download(ext, safe);
      return;
    }
    try {
      const blob = ext === 'png' ? await captionedPng(config, caption) : await captionedSvg(config, caption);
      saveBlob(blob, `${safe}.${ext}`);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
      <div className="flex-1">
        <label className="label">{t.filename}</label>
        <input
          className="field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={fallbackName}
        />
      </div>
      <button
        type="button"
        className="btn btn-primary"
        aria-label={t.png}
        onClick={() => download('png')}
      >
        ↓ PNG
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        aria-label={t.svg}
        onClick={() => download('svg')}
      >
        ↓ SVG
      </button>
      <button type="button" className="btn btn-ghost" aria-label={t.printButton} onClick={print}>
        {t.printButton}
      </button>
      <fieldset className="sm:basis-full flex flex-wrap items-end gap-3">
        <legend className="label">{t.printLayout}</legend>
        <select
          className="field w-auto"
          aria-label={t.printLayout}
          value={layout}
          onChange={(e) => setLayout(e.target.value as 'single' | 'sheet')}
        >
          <option value="single">{t.printSingle}</option>
          <option value="sheet">{t.printSheet}</option>
        </select>
        <label className="font-mono text-xs">
          {t.printSize}
          <input
            className="field mt-1 w-24"
            type="number"
            min={10}
            max={180}
            value={sizeMm}
            onChange={(e) => setSizeMm(Number(e.target.value))}
          />
        </label>
        {layout === 'sheet' && (
          <label className="font-mono text-xs">
            {t.printCopies}
            <input
              className="field mt-1 w-24"
              type="number"
              min={1}
              max={200}
              value={copies}
              onChange={(e) => setCopies(Number(e.target.value))}
            />
          </label>
        )}
      </fieldset>
      {printUrl &&
        createPortal(
          <div id="print-root" style={{ background: '#fff' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(auto-fill, ${size}mm)`,
                gap: '4mm',
                justifyContent: layout === 'sheet' ? 'start' : 'center',
                padding: '10mm',
              }}
            >
              {Array.from({ length: count }, (_, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={printUrl} alt="" style={{ width: `${size}mm`, breakInside: 'avoid' }} />
              ))}
            </div>
          </div>,
          document.body,
        )}
      {failed && (
        <p role="alert" className="font-mono text-xs text-[var(--danger)] sm:basis-full">
          {t.captionError}
        </p>
      )}
    </div>
  );
}
