import { useTranslation } from 'react-i18next';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { DelayedFallback } from '../../../../ui/lazy/DelayedFallback';

function CardSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="rounded-card bg-surface border border-line p-4 space-y-3">
      <Skeleton className="h-3.5 w-2/5" />
      {tall ? (
        <>
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </>
      ) : (
        <>
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-3 w-3/5" />
        </>
      )}
    </div>
  );
}

/**
 * Início do painel carregando, no formato dele (DESIGN.md P15): o bloco de cima e os cartões em
 * grade. Aparece só depois de ~150 ms, para o que chega antes não piscar.
 */
export function PartnerHomeSkeleton() {
  const { t } = useTranslation();
  return (
    <div role="status" className="space-y-7">
      <span className="sr-only">{t('common.loading')}</span>
      <DelayedFallback>
        <div aria-hidden="true" className="space-y-7">
          <div className="space-y-2">
            <Skeleton className="h-5 w-1/3" />
            <CardSkeleton tall />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </div>
      </DelayedFallback>
    </div>
  );
}
