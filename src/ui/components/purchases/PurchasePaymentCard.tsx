import { type ReactNode, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { PurchasePaymentStatus } from '../../../shared/hooks/usePaymentOutcome';
import { holdUntil } from '../../../shared/utils/holdUntil';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { GlassCard } from '../GlassCard';
import { StatusText } from '../StatusText';
import { TextButton } from '../TextButton';
import { PurchaseNumber } from './PurchaseNumber';
import type { PurchaseCopy } from './PurchaseOutcomeCard';

interface PurchasePaymentCardProps {
  copy: PurchaseCopy;
  status: PurchasePaymentStatus | null;
  form: ReactNode;
  error: string | null;
  onClose: () => void;
}

/** Pagar uma compra que já existe: valor, até quando a vaga fica guardada e o formulário. */
export function PurchasePaymentCard({
  copy,
  status,
  form,
  error,
  onClose,
}: PurchasePaymentCardProps) {
  const { t, i18n } = useTranslation();
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Abre por um toque que some da tela ("Tentar de novo", "Pagar" no meio da lista): o foco vem junto.
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <GlassCard className="p-4 space-y-4 border-accent-line">
      <div className="space-y-1">
        <h2
          ref={titleRef}
          tabIndex={-1}
          className="text-body font-semibold text-ink break-words focus:outline-none"
        >
          {t('purchaseOutcome.payTitle')}
        </h2>
        {status && <PurchaseNumber number={status.code} />}
        {status && (
          <p className="text-control text-ink-muted tabular-nums">
            {t('purchaseOutcome.payTotal', {
              amount: formatMoneyMinor(status.totalMinor, i18n.language),
            })}
          </p>
        )}
        {status?.expiresAt && (
          <p className="text-meta text-ink-muted">
            {t(`purchaseOutcome.${copy}.hold`, { time: holdUntil(t, status, i18n.language) })}
          </p>
        )}
      </div>
      {form}
      {error && (
        <p role="alert">
          <StatusText tone="danger">{error}</StatusText>
        </p>
      )}
      <div className="flex justify-center">
        <TextButton onClick={onClose}>{t('purchaseOutcome.close')}</TextButton>
      </div>
    </GlassCard>
  );
}
