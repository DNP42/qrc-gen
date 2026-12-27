import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PrintPage } from '@/components/print/PrintPage';
import { hasLocale, locales } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';
import { I18nProvider } from '@/i18n/I18nProvider';

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/print'>): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const { meta } = (await getDictionary(lang)).print;
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `/${lang}/print`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}/print`])),
    },
    openGraph: { title: meta.title, description: meta.description, type: 'website', url: `/${lang}/print` },
  };
}

export default async function Page({ params }: PageProps<'/[lang]/print'>) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <I18nProvider locale={lang} dict={dict}>
      <PrintPage />
    </I18nProvider>
  );
}
