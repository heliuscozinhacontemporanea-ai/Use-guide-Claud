import { AlertTriangle, CheckCircle2, Clock, LoaderCircle, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PurchasePaymentStatus } from '../../../shared/hooks/usePaymentOutcome';
import { holdUntil } from '../../../shared/utils/holdUntil';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { KeyValueList } from '../KeyValueList';
import { type MessageAction, MessageCard, type MessageCardProps } from '../MessageCard';

/** Quem vendeu: muda só as palavras (ingressos ou vaga, pedido ou reserva). */
export type PurchaseCopy = 'tickets' | 'booking';

export type PurchaseOutcomeStep =
  | 'confirming'
  | 'slow'
  | 'confirmed'
  | 'declined'
  | 'expired'
  | 'lateRefund'
  | 'loadError'
  | 'payError';

/** O que cada botão faz; o rótulo é da própria tela. */
export interface PurchaseOutcomeActions {
  viewPurchase: () => void;
  /** `leaving`: a tela sai sozinha, e o voltar não pode cair nela de novo. */
  viewPurchases: (options?: { leaving: boolean }) => void;
  openListing: (itemId: string) => void;
  chooseAgain: (itemId: string) => void;
  secondary?: MessageAction;
}

interface PurchaseOutcomeCardProps {
  step: PurchaseOutcomeStep;
  copy: PurchaseCopy;
  code: string;
  status: PurchasePaymentStatus | null;
  actions: PurchaseOutcomeActions;
  onRetryPayment: () => void;
  onReload: () => void;
  heading: 'h1' | 'h2';
  framed?: boolean;
}

/** As seis situações de um pagamento (D52), mais as duas falhas de rede. */
export function PurchaseOutcomeCard({
  step,
  copy,
  code,
  status,
  actions,
  onRetryPayment,
  onReload,
  heading,
  framed,
}: PurchaseOutcomeCardProps) {
  const { t, i18n } = useTranslation();
  const own = `purchaseOutcome.${copy}`;
  const amount = status ? formatMoneyMinor(status.totalMinor, i18n.language) : '';

  const cards: Record<
    PurchaseOutcomeStep,
    Omit<MessageCardProps, 'heading' | 'framed' | 'children'>
  > = {
    confirming: {
      icon: LoaderCircle,
      spinning: true,
      title: t('purchaseOutcome.confirming.title'),
      description: t('purchaseOutcome.confirming.text'),
    },
    slow: {
      icon: Clock,
      tone: 'warn',
      title: t('purchaseOutcome.slow.title'),
      description: t('purchaseOutcome.slow.text'),
      action: { label: t('purchaseOutcome.slow.action'), onAction: () => actions.viewPurchases() },
    },
    confirmed: {
      icon: CheckCircle2,
      tone: 'success',
      title: t('purchaseOutcome.confirmedTitle'),
      description: t(`${own}.confirmedText`),
      action: { label: t(`${own}.confirmedAction`), onAction: actions.viewPurchase },
    },
    declined: {
      icon: AlertTriangle,
      tone: 'danger',
      title: t('purchaseOutcome.declinedTitle'),
      description: t(`${own}.declinedText`, {
        time: status ? holdUntil(t, status, i18n.language) : '',
      }),
      action: { label: t('purchaseOutcome.declinedAction'), onAction: onRetryPayment },
    },
    expired: {
      icon: Clock,
      tone: 'warn',
      title: t('purchaseOutcome.expiredTitle'),
      description: t(`${own}.expiredText`),
      action: {
        label: t(`${own}.expiredAction`),
        onAction: () => actions.chooseAgain(status?.itemId ?? ''),
      },
    },
    lateRefund: {
      icon: RotateCcw,
      tone: 'warn',
      title: t('purchaseOutcome.lateRefundTitle'),
      description: t(`${own}.lateRefundText`, { amount }),
      action: {
        label: t(`${own}.lateRefundAction`),
        onAction: () => actions.openListing(status?.itemId ?? ''),
      },
    },
    loadError: {
      icon: AlertTriangle,
      tone: 'danger',
      title: t('purchaseOutcome.loadErrorTitle'),
      description: t('purchaseOutcome.loadErrorText'),
      action: { label: t('common.retry'), onAction: onReload },
    },
    payError: {
      icon: AlertTriangle,
      tone: 'danger',
      title: t('purchaseOutcome.payErrorTitle'),
      description: t('purchaseOutcome.payErrorText'),
      action: { label: t('common.retry'), onAction: onRetryPayment },
    },
  };

  const withFacts = status !== null && step !== 'expired' && step !== 'loadError';
  return (
    <MessageCard
      {...cards[step]}
      heading={heading}
      framed={framed}
      secondary={step === 'confirming' ? undefined : actions.secondary}
      live
    >
      {withFacts && (
        <KeyValueList
          items={[
            ...(status.title
              ? [{ key: 'item', label: t(`${own}.item`), value: status.title }]
              : []),
            {
              key: 'order',
              label: t(`${own}.order`),
              value: `#${code}`,
            },
            { key: 'total', label: t('purchaseOutcome.total'), value: amount },
          ]}
        />
      )}
    </MessageCard>
  );
}
