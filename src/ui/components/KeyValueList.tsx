import type { ReactNode } from 'react';
import { cn } from '../../shared/utils/cn';

export interface KeyValueItem {
  key: string;
  label: string;
  value: ReactNode;
  /** Valor com significado (ex.: situação "ativa" em verde). */
  tone?: 'success' | 'warn' | 'danger';
}

const TONE = { success: 'text-success', warn: 'text-warn', danger: 'text-danger' } as const;

/** Cartão de pares rótulo e valor, um por linha (fichas do console: pessoa, grupo, entrada). */
export function KeyValueList({ items, label }: { items: KeyValueItem[]; label?: string }) {
  return (
    <dl
      aria-label={label}
      className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
    >
      {items.map((item) => (
        <div
          key={item.key}
          className="flex flex-wrap items-start justify-between gap-x-3 px-3.5 py-2.5"
        >
          <dt className="max-w-full shrink-0 text-control text-ink-muted">{item.label}</dt>
          <dd
            className={cn(
              'min-w-0 grow basis-32 text-right text-balance text-control font-semibold text-ink break-words',
              item.tone && TONE[item.tone]
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
