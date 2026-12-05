import { useTranslation } from 'react-i18next';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { DelayedFallback } from '../../../../ui/lazy/DelayedFallback';

function StatSkeleton() {
  return (
    <div className="rounded-card bg-surface border border-line p-5 flex flex-col items-center gap-3">
      <Skeleton className="h-11 w-11" />
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

/** Relatórios do admin carregando, no formato deles (D40, DESIGN.md P15): quatro números e um quadro. */
export function AdminStatsSkeleton() {
  const { t } = useTranslation();
  return (
    <div role="status">
      <span className="sr-only">{t('common.loading')}</span>
      <DelayedFallback>
        <div aria-hidden="true" className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
          </div>
          <div className="rounded-card bg-surface border border-line p-5 space-y-3">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      </DelayedFallback>
    </div>
  );
}
