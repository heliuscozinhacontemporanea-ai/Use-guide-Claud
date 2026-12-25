import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../styles/controls';
import { Skeleton } from '../Skeleton';
import { StatusText } from '../StatusText';
import type { PurchaseEntry, PurchaseResume } from './purchaseEntry';

/** Compra que ficou pela metade (D56): fica em Pendentes por 24 h e reabre com a mesma escolha. */
export function ResumePurchaseCard({
  entry,
  resume,
  onOpen,
}: {
  entry: PurchaseEntry;
  resume: PurchaseResume;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const own = `purchases.resume.${resume.copy}`;
  const gone = resume.state === 'soldOut' || resume.state === 'tooFew';
  return (
    <li className="rounded-card border border-line bg-surface p-3.5">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-11 w-full items-start gap-3 rounded-control text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50"
      >
        <span className="min-w-0 grow">
          <span className="block break-words text-title font-semibold text-ink">{entry.title}</span>
          <span className="block text-meta text-ink-muted">{resume.when}</span>
        </span>
        <ChevronRight size={20} className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
      </button>
      <div className="mt-2">
        <StatusText tone={entry.status.tone}>{entry.status.text}</StatusText>
      </div>
      <p className="mt-1 text-meta text-ink-muted" aria-live="polite">
        {gone ? t(`${own}.${resume.state}`) : t('purchases.resume.expired')}
      </p>
      <div className="mt-3">
        {resume.state === 'checking' ? (
          <div role="status">
            <Skeleton className="h-12 w-full" />
            <span className="sr-only">{t('purchases.resume.checking')}</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={resume.onContinue}
            className={`${gone ? BUTTON_SECONDARY : BUTTON_PRIMARY} w-full`}
          >
            {gone ? t(`${own}.others`) : t('purchases.resume.continue')}
          </button>
        )}
      </div>
    </li>
  );
}
