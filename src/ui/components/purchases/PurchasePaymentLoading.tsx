import { useTranslation } from 'react-i18next';
import { Skeleton } from '../Skeleton';

/** Lugar do resumo, das regras e do formulário enquanto a cobrança abre. */
export function PurchasePaymentLoading() {
  const { t } = useTranslation();
  return (
    <div role="status" data-loading="" className="space-y-3">
      <Skeleton className="h-44 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-40 w-full" />
      <span className="sr-only">{t('purchaseOutcome.payLoading')}</span>
    </div>
  );
}
