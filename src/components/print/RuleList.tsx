'use client';

import { useDict, useLocale } from '@/i18n/I18nProvider';
import { interpolate } from '@/i18n/format';
import type { Check } from '@/lib/print/build';

const COLOR = { pass: 'text-[var(--hawk)]', fail: 'text-[var(--danger)]', info: 'text-[var(--muted)]' };

/** Every rule with its measured value. A failed rule comes first and says what to change. */
export function RuleList({ checks }: { checks: Check[] }) {
  const t = useDict().print;
  const locale = useLocale();
  // Round down: 0.399 must not read as "0.4, needs 0.4" on a failed rule.
  const num = (v?: number) => (v === undefined ? '' : (Math.floor(v * 100 + 1e-6) / 100).toLocaleString(locale));
  const failed = checks.filter((c) => c.status === 'fail');
  const rows = [...failed, ...checks.filter((c) => c.status !== 'fail')];

  return (
    <div>
      <p role="status" className={`text-sm font-semibold ${failed.length ? COLOR.fail : COLOR.pass}`}>
        {failed.length ? interpolate(t.toFix, { n: failed.length }) : t.ready}
      </p>
      <ul className="mt-2 divide-y divide-[var(--border)]">
        {rows.map((c) => {
          const rule = t.rules[c.id];
          const values = { value: num(c.value), min: num(c.min), field: c.field ? t.fields[c.field] : '', chars: c.chars ?? '' };
          return (
            <li key={c.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-2 py-2.5 text-sm">
              <span className={`font-mono text-xs leading-5 uppercase ${COLOR[c.status]}`}>{t.status[c.status]}</span>
              <span>
                {rule.name}
                {rule.value && <span className="block font-mono text-xs text-[var(--muted)]">{interpolate(rule.value, values)}</span>}
                {c.status === 'fail' && <span className="mt-1 block">{interpolate(rule.fix, values)}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
