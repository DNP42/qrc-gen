'use client';

import { useState } from 'react';
import { useDict } from '@/i18n/I18nProvider';
import { parseSettings, type PrintSettings } from '@/lib/print/templates';

/** Copy a design as text, or load one. Nothing is stored in the browser. */
export function ReuseDesign({ settings, onLoad }: { settings: PrintSettings; onLoad: (s: PrintSettings) => void }) {
  const t = useDict().print.reuse;
  // `null` shows the live settings; a draft exists only while the user edits the box.
  const [draft, setDraft] = useState<string | null>(null);
  const [message, setMessage] = useState<'copied' | 'copyFailed' | 'loaded' | 'invalid' | null>(null);
  const text = draft ?? JSON.stringify(settings);

  const edit = (value: string) => {
    setDraft(value);
    setMessage(null);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('copied');
    } catch {
      setMessage('copyFailed');
    }
  };
  const load = () => {
    const next = parseSettings(text);
    if (!next) return setMessage('invalid');
    onLoad(next);
    setDraft(null);
    setMessage('loaded');
  };

  return (
    <div>
      <p className="mb-3 text-sm text-[var(--muted)]">{t.intro}</p>
      <label className="label" htmlFor="print-settings">{t.label}</label>
      <textarea id="print-settings" className="field" rows={6} spellCheck={false} value={text} onChange={(e) => edit(e.target.value)} />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-ghost min-h-11" onClick={copy}>{t.copy}</button>
        <button type="button" className="btn btn-ghost min-h-11" onClick={load}>{t.load}</button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-[var(--muted)]">{message && t[message]}</p>
    </div>
  );
}
