'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/Card';
import { Pills, Section } from '@/components/controls';
import { useDict, useLocale } from '@/i18n/I18nProvider';
import { build } from '@/lib/print/build';
import { preview, type View } from '@/lib/print/mockup';
import {
  DEFAULT_SETTINGS, FABRICS, FABRIC_IDS, INKS, LANG_SETS, LOOKS, LOOK_IDS, MARK_MAX, TEMPLATE_IDS,
  TEXT_MAX, URL_MAX, change, isWear, resolve,
  type LangSet, type PrintSettings, type Texts,
} from '@/lib/print/templates';
import { PrintFiles } from './PrintFiles';
import { ReuseDesign } from './ReuseDesign';
import { RuleList } from './RuleList';

const PAPER = TEMPLATE_IDS.filter((id) => !isWear(id));
const WEAR = TEMPLATE_IDS.filter(isWear);
const VIEWS: View[] = ['result', 'guides'];
/** The page language picks the starting texts. */
const FIRST_SET: Record<string, LangSet> = { en: 'en', es: 'es-en', sl: 'sl-en' };

export function PrintKit() {
  const t = useDict().print;
  const locale = useLocale();
  const [settings, setSettings] = useState<PrintSettings>(() =>
    change(DEFAULT_SETTINGS, { lang: FIRST_SET[locale] ?? 'en' }),
  );
  const [view, setView] = useState<View>('result');
  const update = (patch: Partial<PrintSettings>) => setSettings((s) => change(s, patch));

  const art = useMemo(() => build(settings), [settings]);
  const picture = useMemo(() => preview(art, settings, view), [art, settings, view]);
  const { layout, sizes, places, arts } = resolve(settings.template, settings.place, settings.art);
  const wear = isWear(settings.template);

  const setText = (i: number, value: string) =>
    update({ text: settings.text.map((old, n) => (n === i ? value.replace(/'/g, '’') : old)) as Texts });
  const setMark = (i: number, value: string) =>
    update({ mark: settings.mark.map((old, n) => (n === i ? value : old)) as [string, string] });

  const sizeKey = (w: number, h: number) => `${w}x${h}`;
  const sizeLabels = Object.fromEntries(
    sizes.map(([w, h]) => [sizeKey(w, h), art.round ? `${w} mm` : `${w} × ${h} mm`]),
  );
  const hasClaws = settings.template !== 'round-qr' && !(wear && settings.art === 'line');

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-2">
      <div className="min-w-0 space-y-8">
        <Card title={t.cards.product}>
          <div className="space-y-5">
            <Section title={t.paper}>
              <Pills options={PAPER} labels={t.templates} value={settings.template} onChange={(template) => update({ template })} />
            </Section>
            <Section title={t.clothing}>
              <Pills options={WEAR} labels={t.templates} value={settings.template} onChange={(template) => update({ template })} />
            </Section>
            {places.length > 1 && (
              <Section title={t.place}>
                <Pills options={places} labels={t.places} value={settings.place} onChange={(place) => update({ place })} />
              </Section>
            )}
            {arts.length > 1 && (
              <Section title={t.art}>
                <Pills options={arts} labels={t.arts} value={settings.art} onChange={(a) => update({ art: a })} />
              </Section>
            )}
            <Section title={wear ? t.printSize : t.size}>
              <Pills
                options={sizes.map(([w, h]) => sizeKey(w, h))}
                labels={sizeLabels}
                value={sizeKey(settings.size[0], settings.size[1])}
                onChange={(key) => update({ size: sizes.find(([w, h]) => sizeKey(w, h) === key) })}
              />
            </Section>
          </div>
        </Card>

        <Card title={t.cards.words}>
          <div className="space-y-4">
            <Section title={t.language}>
              <Pills options={[...LANG_SETS]} labels={t.languages} value={settings.lang} onChange={(lang) => update({ lang })} />
            </Section>
            <div className="grid grid-cols-2 gap-3">
              {settings.mark.map((value, i) => (
                <div key={i}>
                  <label className="label" htmlFor={`print-mark-${i}`}>{t.mark[i]}</label>
                  <input id={`print-mark-${i}`} className="field" maxLength={MARK_MAX} value={value} onChange={(e) => setMark(i, e.target.value)} />
                </div>
              ))}
            </div>
            {layout.fields.map((field, i) =>
              field ? (
                <div key={i}>
                  <label className="label" htmlFor={`print-text-${i}`}>{t.fields[field]}</label>
                  <input id={`print-text-${i}`} className="field" maxLength={TEXT_MAX} value={settings.text[i]} onChange={(e) => setText(i, e.target.value)} />
                </div>
              ) : null,
            )}
            {layout.qr && (
              <div>
                <label className="label" htmlFor="print-url">{t.link}</label>
                <input id="print-url" className="field" inputMode="url" spellCheck={false} maxLength={URL_MAX} value={settings.url} onChange={(e) => update({ url: e.target.value })} />
              </div>
            )}
          </div>
        </Card>

        <Card title={t.cards.look}>
          <div className="space-y-5">
            <Swatches
              title={t.look}
              options={LOOK_IDS.map((id) => ({ id, name: t.looks[id], colors: [INKS[LOOKS[id].ground].hex, INKS[LOOKS[id].inner].hex] }))}
              value={settings.look}
              onChange={(look) => update({ look })}
            />
            {wear && (
              <Swatches
                title={t.fabric}
                options={FABRIC_IDS.map((id) => ({ id, name: t.fabrics[id], colors: [FABRICS[id]] }))}
                value={settings.fabric}
                onChange={(fabric) => update({ fabric })}
              />
            )}
            {(hasClaws || layout.qr) && (
              <div>
                {hasClaws && <Tick label={t.claws} checked={settings.claws} onChange={(claws) => update({ claws })} />}
                {layout.qr && <Tick label={t.qrMark} checked={settings.qrMark} onChange={(qrMark) => update({ qrMark })} />}
              </div>
            )}
          </div>
        </Card>

        <Card title={t.cards.reuse} collapsible defaultOpen={false}>
          <ReuseDesign settings={settings} onLoad={setSettings} />
        </Card>
      </div>

      {/* On a phone the order is preview, settings, then rules and files. */}
      <div className="max-lg:contents lg:min-w-0 lg:space-y-6 lg:sticky lg:top-6 lg:self-start">
        <div className="min-w-0 max-lg:order-first">
          <Card title={t.cards.preview}>
            <div
              role="img"
              aria-label={`${t.cards.preview}: ${t.templates[settings.template]}`}
              className="grid place-items-center rounded-lg bg-[#2a2c2b] p-4 [&>svg]:h-auto [&>svg]:max-h-[26rem] [&>svg]:w-full"
              // Built from numbers and fixed colours only; user text arrives as outlines. See svgBody().
              dangerouslySetInnerHTML={{ __html: picture }}
            />
            <div className="mt-4">
              <Pills options={VIEWS} labels={wear ? t.viewsWear : t.viewsPaper} value={view} onChange={setView} />
            </div>
          </Card>
        </div>
        <div className="min-w-0 space-y-6">
          <Card title={t.cards.rules}>
            <RuleList checks={art.checks} />
          </Card>
          <Card title={t.cards.files}>
            <PrintFiles art={art} settings={settings} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Swatches<T extends string>({ title, options, value, onChange }: {
  title: string;
  options: { id: T; name: string; colors: string[] }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <Section title={title}>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs transition ${
              value === o.id
                ? 'border-[var(--hawk)] bg-[rgba(57,255,122,0.06)] text-[var(--hawk)]'
                : 'border-[var(--control-border)] text-[var(--muted)] hover:border-[var(--hawk)] hover:text-white'
            }`}
          >
            <span aria-hidden="true" className="flex h-5 w-5 overflow-hidden rounded-full border border-[var(--control-border)]">
              {o.colors.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
            </span>
            {o.name}
          </button>
        ))}
      </div>
    </Section>
  );
}

function Tick({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
      <input type="checkbox" className="h-5 w-5 accent-[var(--hawk)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
