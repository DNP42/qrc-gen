'use client';

import dynamic from 'next/dynamic';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { useDict } from '@/i18n/I18nProvider';

// The letter outlines are large, so they load only here and after the page shows.
const PrintKit = dynamic(() => import('./PrintKit').then((m) => m.PrintKit), {
  ssr: false,
  loading: () => <Loading />,
});

export function PrintPage() {
  const t = useDict().print;
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader current="print" />
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        <div className="mb-10">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            {t.hero.title} <span className="text-[var(--muted)]">{t.hero.titleMuted}</span>
          </h2>
          <p className="mt-3 font-mono text-sm text-[var(--muted)] max-w-2xl">{t.hero.intro}</p>
        </div>
        <PrintKit />
      </main>
      <SiteFooter />
    </div>
  );
}

function Loading() {
  const t = useDict().print;
  return <p className="font-mono text-sm text-[var(--muted)]">{t.loading}</p>;
}
