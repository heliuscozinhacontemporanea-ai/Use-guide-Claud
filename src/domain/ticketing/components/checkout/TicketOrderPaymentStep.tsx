import { Clock, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { GlassCard } from '../../../../ui/components/GlassCard';
import type { PurchasePayingFrame } from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { StatusText } from '../../../../ui/components/StatusText';
import { useCheckoutCountdown } from '../../hooks/useCheckoutCountdown';
import type { TicketOrder } from '../../types/ticketing';
import { SalesPolicyNotice } from './SalesPolicyNotice';

interface TicketOrderPaymentStepProps extends PurchasePayingFrame {
  order: TicketOrder;
  serverNow: string;
}

/** Reserva criada: resumo com a taxa de serviço destacada, prazo e pagamento (AGENTS.md §8.7). */
export function TicketOrderPaymentStep({
  order,
  serverNow,
  form,
  error,
}: TicketOrderPaymentStepProps) {
  const { t, i18n } = useTranslation();
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const countdown = useCheckoutCountdown({ expiresAt: order.expiresAt ?? serverNow, serverNow });
  const clock = `${String(countdown.minutes).padStart(2, '0')}:${String(countdown.seconds).padStart(2, '0')}`;
  const serviceFeeMinor = order.serviceFeeMinor ?? 0;

  return (
    <GlassCard className="p-4 space-y-4 border-accent-line">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <p className="text-meta text-ink-muted">
            {t('ticketCheckout.payment.reservation', { id: order.id.slice(0, 8) })}
          </p>
          <p className="text-title font-bold text-ink tabular-nums">
            {t('purchaseOutcome.payTotal', { amount: money(order.totalMinor) })}
          </p>
        </div>
        <p
          role="timer"
          className={cn(
            'px-3 py-1.5 rounded-full border text-meta font-semibold tabular-nums flex items-center gap-1.5',
            countdown.isWarning || countdown.isExpired
              ? 'bg-warn-soft border-warn-line text-warn'
              : 'bg-accent-soft border-accent-line text-accent'
          )}
        >
          <Clock size={16} aria-hidden="true" />
          {t('ticketCheckout.payment.remaining', { time: clock })}
        </p>
      </div>

      <dl className="p-3 rounded-control bg-surface border border-line space-y-1.5 text-control tabular-nums">
        <div className="flex justify-between text-ink-muted">
          <dt>{t('ticketCheckout.payment.subtotal')}</dt>
          <dd>{money(order.subtotalMinor)}</dd>
        </div>
        {order.discountMinor > 0 && (
          <div className="flex justify-between text-success">
            <dt>{t('ticketCheckout.payment.discount')}</dt>
            <dd>- {money(order.discountMinor)}</dd>
          </div>
        )}
        {serviceFeeMinor > 0 && (
          <div className="flex justify-between text-ink-muted">
            <dt>{t('salesPolicy.serviceFee.line')}</dt>
            <dd>{money(serviceFeeMinor)}</dd>
          </div>
        )}
        <div className="flex justify-between font-bold text-ink pt-1 border-t border-line">
          <dt>{t('ticketCheckout.payment.finalTotal')}</dt>
          <dd>{money(order.totalMinor)}</dd>
        </div>
      </dl>

      {order.salesPolicySnapshot && (
        <SalesPolicyNotice policy={order.salesPolicySnapshot} applied />
      )}

      {form}

      {error && (
        <p role="alert">
          <StatusText tone="danger">{error}</StatusText>
        </p>
      )}

      <p className="flex items-center justify-center gap-1.5 text-meta text-ink-muted">
        <ShieldCheck size={16} className="text-accent" aria-hidden="true" />
        {t('ticketCheckout.payment.secure')}
      </p>
    </GlassCard>
  );
}
