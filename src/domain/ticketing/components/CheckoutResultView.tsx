import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { GlassCard } from '../../../ui/components/GlassCard';
import { KeyValueList } from '../../../ui/components/KeyValueList';
import { ListLoading } from '../../../ui/components/ListState';
import { MessagePage } from '../../../ui/components/MessagePage';
import { confirmTicketOrderPaymentReturnUseCase } from '../application/usecases/confirmTicketOrderPaymentReturnUseCase';
import { getTicketOrderUseCase } from '../application/usecases/getTicketOrderUseCase';
import type { TicketOrder } from '../types/ticketing';
import { ticketErrorText } from '../utils/ticketErrorText';

interface CheckoutResultViewProps {
  orderId: string;
  paymentIntentId?: string;
  onNavigateToWallet: () => void;
  onBackHome: () => void;
}

/** Retorno do Stripe para ingressos: só mostra o status; quem confirma é o webhook (AGENTS.md §8.4). */
export function CheckoutResultView({
  orderId,
  paymentIntentId,
  onNavigateToWallet,
  onBackHome,
}: CheckoutResultViewProps) {
  const { t, i18n } = useTranslation();
  const [order, setOrder] = useState<TicketOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setOrder(null);
      setError(null);
      try {
        if (paymentIntentId) {
          await confirmTicketOrderPaymentReturnUseCase(orderId, { paymentIntentId }).catch(
            () => undefined
          );
        }
        const loaded = await getTicketOrderUseCase(orderId);
        if (active) setOrder(loaded.order);
      } catch (err: unknown) {
        if (active) {
          setError(
            ticketErrorText(err, t('ticketCheckout.errors.orderStatusFailed'), i18n.language)
          );
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [i18n.language, orderId, paymentIntentId, t]);

  const backHome = { label: t('pages.backHome'), onAction: onBackHome };

  if (error) {
    return (
      <MessagePage
        icon={AlertTriangle}
        tone="danger"
        title={t('ticketCheckout.result.errorTitle')}
        description={error}
        actionLabel={backHome.label}
        onAction={onBackHome}
      />
    );
  }

  if (!order) {
    return (
      <div className="px-4 py-16 max-w-lg mx-auto">
        <GlassCard className="p-6 sm:p-8 space-y-4 text-center">
          <h1 className="text-heading font-display font-bold text-ink">
            {t('ticketCheckout.result.loadingTitle')}
          </h1>
          <ListLoading label={t('ticketCheckout.result.loadingTitle')} />
        </GlassCard>
      </div>
    );
  }

  if (order.status === 'paid') {
    return (
      <MessagePage
        icon={CheckCircle2}
        tone="success"
        title={t('ticketCheckout.result.paidTitle')}
        description={t('ticketCheckout.result.paidText')}
        actionLabel={t('ticketCheckout.result.viewTickets')}
        onAction={onNavigateToWallet}
        secondary={backHome}
      >
        <KeyValueList
          items={[
            ...(order.eventSnapshot?.title
              ? [
                  {
                    key: 'event',
                    label: t('ticketCheckout.result.event'),
                    value: order.eventSnapshot.title,
                  },
                ]
              : []),
            {
              key: 'order',
              label: t('ticketCheckout.result.order'),
              value: `#${order.id.slice(0, 8)}`,
            },
            {
              key: 'total',
              label: t('ticketCheckout.payment.finalTotal'),
              value: formatMoneyMinor(order.totalMinor, i18n.language),
            },
          ]}
        />
      </MessagePage>
    );
  }

  if (order.status === 'payment_failed' || order.status === 'expired') {
    const state = order.status === 'expired' ? 'expired' : 'failed';
    return (
      <MessagePage
        icon={AlertTriangle}
        tone="danger"
        title={t(`ticketCheckout.result.${state}Title`)}
        description={t(`ticketCheckout.result.${state}Text`)}
        actionLabel={backHome.label}
        onAction={onBackHome}
      />
    );
  }

  return (
    <MessagePage
      icon={Clock}
      tone="warn"
      title={t('payment.checkout.processingTitle')}
      description={t('ticketCheckout.result.processingText')}
      actionLabel={t('ticketCheckout.result.viewTickets')}
      onAction={onNavigateToWallet}
      secondary={backHome}
    />
  );
}
