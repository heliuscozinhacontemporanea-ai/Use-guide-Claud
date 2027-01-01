import { ChevronRight } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate, formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import { cn } from '../../../shared/utils/cn';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { ListEmpty, ListError, ListLoading } from '../ListState';
import { SegmentedControl } from '../SegmentedControl';
import { StatusText } from '../StatusText';
import { TextButton } from '../TextButton';
import type { PurchaseEntry, PurchaseSection } from './purchaseEntry';
import { ResumePurchaseCard } from './ResumePurchaseCard';

interface PurchaseHistoryViewProps {
  entries: PurchaseEntry[];
  loading: boolean;
  error: string | null;
  notice?: string | null;
  onRetry: () => void;
  onOpen: (entry: PurchaseEntry) => void;
  /** Aba em que a lista abre, para quem chega por um aviso. */
  start?: PurchaseSection | null;
  /** Pagamento em andamento e folhas de detalhe, montados pela composição; ficam no topo. */
  children?: ReactNode;
  /** Fim da lista, como "carregar mais". */
  footer?: ReactNode;
}

function monthOf(iso: string, locale: string) {
  const label = formatBusinessDate(iso, locale, { month: 'long', year: 'numeric' });
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

/**
 * Histórico de compras (D17): Finalizadas, Pendentes e Canceladas, agrupadas pelo mês da compra. O
 * `<` e o título ficam na barra fixa da folha do perfil (D33).
 */
export function PurchaseHistoryView({
  entries,
  loading,
  error,
  notice,
  onRetry,
  onOpen,
  start,
  children,
  footer,
}: PurchaseHistoryViewProps) {
  const { t, i18n } = useTranslation();
  const [chosen, setChosen] = useState<PurchaseSection | null>(null);
  // Quem chega pelo aviso encontra a compra que espera por ele, até escolher outra aba.
  const section =
    chosen ?? start ?? (entries.some((entry) => entry.needsAction) ? 'pending' : 'done');
  const pendingCount = entries.filter((entry) => entry.section === 'pending').length;
  const inSection = entries
    .filter((entry) => entry.section === section)
    .sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt));
  const resumable = section === 'pending' ? inSection.filter((entry) => entry.resume) : [];
  // O dinheiro que espera uma resposta da pessoa vem antes das compras que ela pode terminar.
  const waiting = inSection.filter((entry) => entry.needsAction);
  const shown = inSection.filter((entry) => !resumable.includes(entry) && !waiting.includes(entry));
  const months = [...new Set(shown.map((entry) => monthOf(entry.purchasedAt, i18n.language)))];

  return (
    <section className="w-full space-y-5">
      <SegmentedControl
        label={t('purchases.tabsLabel')}
        value={section}
        onChange={setChosen}
        options={[
          { value: 'done', label: t('purchases.tabs.done') },
          {
            value: 'pending',
            label:
              pendingCount > 0
                ? t('purchases.tabs.pendingCount', { count: pendingCount })
                : t('purchases.tabs.pending'),
          },
          { value: 'canceled', label: t('purchases.tabs.canceled') },
        ]}
      />
      {notice && (
        <p role="status" className="text-control text-accent">
          {notice}
        </p>
      )}
      {children}
      {error && <ListError message={error} onRetry={onRetry} />}
      {loading && entries.length === 0 && <ListLoading label={t('purchases.loading')} />}
      {!error && !loading && inSection.length === 0 && (
        <ListEmpty message={t(`purchases.empty.${section}`)} />
      )}
      {waiting.length > 0 && <PurchaseRows entries={waiting} onOpen={onOpen} />}
      {resumable.length > 0 && (
        <ul className="space-y-2.5">
          {resumable.map(
            (entry) =>
              entry.resume && (
                <ResumePurchaseCard
                  key={entry.key}
                  entry={entry}
                  resume={entry.resume}
                  onOpen={() => onOpen(entry)}
                />
              )
          )}
        </ul>
      )}
      {months.map((month) => (
        <section key={month} className="space-y-2">
          <h3 className="text-meta font-semibold text-ink-muted px-1">{month}</h3>
          <PurchaseRows
            entries={shown.filter((entry) => monthOf(entry.purchasedAt, i18n.language) === month)}
            onOpen={onOpen}
          />
        </section>
      ))}
      {footer}
    </section>
  );
}

function PurchaseRows({ entries, onOpen }: Pick<PurchaseHistoryViewProps, 'entries' | 'onOpen'>) {
  return (
    <ul className="rounded-card bg-surface border border-line divide-y divide-line overflow-hidden">
      {entries.map((entry) => (
        <PurchaseRow key={entry.key} entry={entry} onOpen={() => onOpen(entry)} />
      ))}
    </ul>
  );
}

function PurchaseRow({ entry, onOpen }: { entry: PurchaseEntry; onOpen: () => void }) {
  const { i18n } = useTranslation();
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="w-full px-4 py-3.5 flex flex-wrap gap-3 text-left hover:bg-ink/[0.03] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <span className="mt-px shrink-0 text-accent">{entry.icon}</span>
        <span className="grow basis-40 min-w-0">
          <span className="flex flex-wrap items-start justify-between gap-x-3">
            <span className="grow basis-28 min-w-0 text-body font-semibold text-ink break-words">
              {entry.title}
            </span>
            <span
              className={cn(
                'text-control font-semibold tabular-nums shrink-0',
                entry.struck ? 'text-ink-muted line-through' : 'text-ink'
              )}
            >
              {formatMoneyMinor(entry.amountMinor, i18n.language)}
            </span>
          </span>
          <span className="block text-meta text-ink-muted">{entry.code}</span>
          <span className="block text-meta text-ink-muted">
            {formatBusinessDateTime(entry.purchasedAt, i18n.language)}
          </span>
          <span className="block text-meta text-ink-muted">{entry.serviceLine}</span>
          <span className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <StatusText tone={entry.status.tone}>{entry.status.text}</StatusText>
            {!entry.quickAction && (
              <ChevronRight size={20} className="text-ink-subtle shrink-0" aria-hidden="true" />
            )}
          </span>
        </span>
      </button>
      {entry.quickAction && (
        <div className="px-4 pb-3 -mt-2 flex justify-end">
          <TextButton
            tone="accent"
            disabled={entry.quickAction.disabled}
            onClick={entry.quickAction.onClick}
          >
            {entry.quickAction.label}
          </TextButton>
        </div>
      )}
    </li>
  );
}
