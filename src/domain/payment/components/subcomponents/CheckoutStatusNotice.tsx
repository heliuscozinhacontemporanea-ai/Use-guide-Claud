import { AlertCircle, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListLoading } from '../../../../ui/components/ListState';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';

export function CheckoutLoading() {
  const { t } = useTranslation();
  return <ListLoading label={t('payment.checkout.preparing')} />;
}

export function CheckoutPending({ title, description }: { title: string; description: string }) {
  return (
    <div
      className="p-4 rounded-control bg-warn-soft border border-warn-line flex items-start gap-3"
      role="status"
    >
      <Clock size={20} className="text-warn shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="text-control font-semibold text-ink">{title}</p>
        <p className="text-meta text-ink-muted">{description}</p>
      </div>
    </div>
  );
}

export function CheckoutError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div
      className="p-4 rounded-control bg-danger-soft border border-danger-line flex items-start gap-3"
      role="alert"
    >
      <AlertCircle size={20} className="text-danger shrink-0" aria-hidden="true" />
      <div className="flex-1 space-y-3">
        <p className="text-control text-ink">{message}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className={BUTTON_SECONDARY}>
            {t('payment.checkout.retry')}
          </button>
        )}
      </div>
    </div>
  );
}
