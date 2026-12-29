import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TopPicks } from '@/components/TopPicks';
import { hasLocale, locales } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/top'>): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return {
    title: `${dict.top.title} — qrc-gen`,
    description: dict.top.intro,
    alternates: {
      canonical: `/${lang}/top`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}/top`])),
    },
  };
}

export default async function Page({ params }: PageProps<'/[lang]/top'>) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return <TopPicks lang={lang} />;
}
