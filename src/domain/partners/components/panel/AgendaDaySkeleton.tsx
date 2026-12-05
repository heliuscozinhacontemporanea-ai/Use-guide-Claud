import { useTranslation } from 'react-i18next';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { DelayedFallback } from '../../../../ui/lazy/DelayedFallback';

/**
 * Lista do dia da Agenda carregando, no formato dela (DESIGN.md P15): o título do dia e o cartão
 * com as linhas de horário. Aparece só depois de ~150 ms, para o que chega antes não piscar.
 */
export function AgendaDaySkeleton() {
  const { t } = useTranslation();
  return (
    <div role="status">
      <span className="sr-only">{t('common.loading')}</span>
      <DelayedFallback>
        <div aria-hidden="true">
          <Skeleton className="mx-1 mb-3 h-5 w-1/2" />
          <div className="rounded-card bg-surface border border-line divide-y divide-line">
            {[0, 1, 2].map((row) => (
              <div key={row} className="px-4 py-3.5 min-h-16 space-y-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-2/5" />
              </div>
            ))}
          </div>
        </div>
      </DelayedFallback>
    </div>
  );
}
