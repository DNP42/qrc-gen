import Link from 'next/link';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { SiteFooter } from '@/components/SiteFooter';
import picks from '@/config/top-picks.json';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries/en';
import { getDictionary } from '@/i18n/get-dictionary';
import { I18nProvider } from '@/i18n/I18nProvider';

interface Pick {
  id: keyof Dictionary['top']['items'];
  url: string;
  image: string;
}

/** Ranked affiliate list. Edit src/config/top-picks.json; thumbnails are our own drawings. */
export async function TopPicks({ lang }: { lang: Locale }) {
  const dict = await getDictionary(lang);
  const t = dict.top;

  return (
    <I18nProvider locale={lang} dict={dict}>
      <div className="min-h-screen flex flex-col">
        <header className="border-b border-[var(--border)]">
          <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
            <Link
              href={`/${lang}`}
              className="font-mono text-xs text-[var(--hawk)] hover:underline min-h-10 inline-flex items-center"
            >
              {dict.legal.back}
            </Link>
            <LanguageSwitch path="/top" />
          </div>
        </header>

        <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-10">
          <h1 className="text-3xl font-semibold tracking-tight">{t.title}</h1>
          <p className="mt-4 text-[var(--muted)] leading-relaxed">{t.intro}</p>
          <p className="mt-3 font-mono text-xs text-[var(--muted)]">{dict.affiliates.disclosure}</p>

          <ol className="mt-8 flex flex-col gap-3">
            {(picks as Pick[]).map((pick, index) => (
              <li key={pick.id}>
                <a
                  href={pick.url}
                  target="_blank"
                  rel="sponsored noopener"
                  className="flex items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--hawk)] transition-colors"
                >
                  <img src={pick.image} alt="" width={80} height={80} className="w-20 h-20 shrink-0 rounded-lg" />
                  <span>
                    <span className="block font-semibold">
                      {index + 1}. {t.items[pick.id].name}
                    </span>
                    <span className="block text-sm text-[var(--muted)]">{t.items[pick.id].note}</span>
                    <span className="block mt-1 font-mono text-xs text-[var(--hawk)] underline">{t.cta}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </main>

        <SiteFooter />
      </div>
    </I18nProvider>
  );
}
