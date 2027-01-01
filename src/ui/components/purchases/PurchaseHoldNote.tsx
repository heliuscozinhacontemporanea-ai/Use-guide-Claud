import { useTranslation } from 'react-i18next';
import { useCountdown } from '../../../shared/hooks/useCountdown';
import { cn } from '../../../shared/utils/cn';
import { StatusText } from '../StatusText';
import type { PurchaseCopy } from './PurchaseOutcomeCard';

/** Em cima do botão de pagar: por quanto tempo a compra fica guardada e, se houver, o que deu errado. */
export function PurchaseHoldNote({
  copy,
  deadlineAt,
  error,
}: {
  copy: PurchaseCopy;
  deadlineAt: number | null;
  error: string | null;
}) {
  const { t } = useTranslation();
  const countdown = useCountdown(deadlineAt);
  return (
    <>
      {error && (
        <p role="alert" className="text-center">
          <StatusText tone="danger">{error}</StatusText>
        </p>
      )}
      <div className="text-center text-meta text-ink-muted">
        {countdown && (
          <p
            role="timer"
            className={cn('tabular-nums', countdown.ending && 'font-semibold text-warn')}
          >
            {t(`checkout.hold.${copy}`, { time: countdown.clock })}
          </p>
        )}
        <p>{t('checkout.hold.secure')}</p>
      </div>
    </>
  );
}
