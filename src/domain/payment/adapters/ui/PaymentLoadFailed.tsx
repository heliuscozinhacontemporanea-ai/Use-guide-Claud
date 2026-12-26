import { Clock, RotateCw, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';

/** Aviso do print d21: o Stripe.js não carregou; nada foi cobrado e a pessoa pode tentar de novo. */
export function PaymentLoadFailed({
  holdKept = false,
  onRetry,
}: {
  /** Compra com vaga guardada enquanto o tempo corre: o aviso lembra disso. */
  holdKept?: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-4">
      <div
        role="alert"
        className="flex items-start gap-3 p-4 rounded-card bg-warn-soft border border-warn-line"
      >
        <WifiOff size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-warn" />
        <div className="min-w-0">
          <p className="text-control font-semibold text-ink">
            {t('payment.element.loadFailedTitle')}
          </p>
          <p className="mt-1 text-meta text-ink-muted">{t('payment.element.loadFailedBody')}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className={cn(BUTTON_SECONDARY, 'w-full min-h-12 flex justify-center items-center gap-2')}
      >
        <RotateCw size={16} aria-hidden="true" />
        {t('payment.element.retry')}
      </button>
      {holdKept && (
        <p className="flex items-center gap-2 text-meta text-ink-muted">
          <Clock size={16} aria-hidden="true" className="shrink-0" />
          {t('payment.element.holdKept')}
        </p>
      )}
    </div>
  );
}
