'use client';

import { useState } from 'react';
import { useDict } from '@/i18n/I18nProvider';
import { interpolate } from '@/i18n/format';
import { saveBlob } from '@/lib/caption';
import type { Artwork } from '@/lib/print/build';
import { dpiOf, toPdf, toPng, toSvg } from '@/lib/print/output';
import type { PrintSettings } from '@/lib/print/templates';

type FileKind = 'pdf' | 'cut' | 'png' | 'svg';

/** Downloads. They stay off while a rule fails, so a bad file never reaches the shop. */
export function PrintFiles({ art, settings: s }: { art: Artwork; settings: PrintSettings }) {
  const t = useDict().print.files;
  const [error, setError] = useState(false);
  const blocked = art.checks.some((c) => c.status === 'fail');

  const part = art.wear ? `${s.template}-${s.place}-${s.art}` : s.template;
  const name = `print-${part}-${art.w}x${art.h}mm-${s.lang}`;
  const save = async (kind: FileKind) => {
    setError(false);
    try {
      if (kind === 'png') saveBlob(await toPng(art), `${name}.png`);
      else if (kind === 'svg') saveBlob(toSvg(art), `${name}.svg`);
      else saveBlob(toPdf(art, kind === 'cut'), `${name}${kind === 'cut' ? '-cutline' : ''}.pdf`);
    } catch {
      setError(true);
    }
  };
  const kinds: FileKind[] = art.wear ? ['png', 'svg'] : ['pdf', 'cut', 'png', 'svg'];

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        {kinds.map((kind, i) => (
          <button
            key={kind}
            type="button"
            disabled={blocked}
            onClick={() => save(kind)}
            className={`btn min-h-11 ${i === 0 ? 'btn-primary' : 'btn-ghost'}`}
          >
            {t[kind]}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">
        {blocked ? t.blocked : interpolate(art.wear ? t.wearNote : t.paperNote, { dpi: dpiOf(art) })}
      </p>
      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{t.error}</p>}
    </div>
  );
}
