'use client';

import Link from 'next/link';
import { useDict, useLocale } from '@/i18n/I18nProvider';
import { LanguageSwitch } from './LanguageSwitch';

const TOOLS = [
  { id: 'qr', path: '' },
  { id: 'print', path: '/print' },
] as const;

/** Wordmark, language links and the tool tabs. Each tab is its own page. */
export function SiteHeader({ current }: { current: (typeof TOOLS)[number]['id'] }) {
  const t = useDict();
  const locale = useLocale();
  const path = TOOLS.find((tool) => tool.id === current)?.path;

  return (
    <header className="border-b border-[var(--border)]">
      <div className="max-w-6xl mx-auto px-6 pt-5 flex items-center justify-between">
        <div>
          <h1 className="font-mono text-lg text-[var(--hawk)] hawk-glow scanline">
            qrc-gen
          </h1>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--muted)] mt-1">
            {t.header.tagline}
          </p>
        </div>
        <div className="flex items-center gap-5">
          <LanguageSwitch path={path} />
          <a
            href="https://github.com/hrco/qrc-gen"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-[var(--muted)] hover:text-[var(--hawk)] transition-colors"
          >
            {t.header.github}
          </a>
        </div>
      </div>
      <nav aria-label={t.header.tools} className="max-w-6xl mx-auto px-6 mt-3 flex gap-1">
        {TOOLS.map((tool) => (
          <Link
            key={tool.id}
            href={`/${locale}${tool.path}`}
            aria-current={tool.id === current ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center border-b-2 px-3 font-mono text-xs uppercase tracking-wider transition-colors ${
              tool.id === current
                ? 'border-[var(--hawk)] text-[var(--hawk)]'
                : 'border-transparent text-[var(--muted)] hover:text-white'
            }`}
          >
            {t.header.tabs[tool.id]}
          </Link>
        ))}
      </nav>
    </header>
  );
}
