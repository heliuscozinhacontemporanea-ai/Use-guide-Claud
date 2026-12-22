import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { GlassCard } from '../../../../ui/components/GlassCard';
import { TextButton } from '../../../../ui/components/TextButton';
import { StripePaymentElement } from '../../../payment';
import { confirmTicketOrderPaymentReturnUseCase } from '../../application/usecases/confirmTicketOrderPaymentReturnUseCase';
import type { ResumingOrder } from '../../hooks/useTicketWalletActions';

interface ResumePaymentCardProps {
  resuming: ResumingOrder;
  onClose: () => void;
  onError: (message: string) => void;
  onPaid: () => Promise<void>;
}

export function ResumePaymentCard({ resuming, onClose, onError, onPaid }: ResumePaymentCardProps) {
  const { t, i18n } = useTranslation();
  const amount = formatMoneyMinor(resuming.order.totalMinor, i18n.language);
  return (
    <GlassCard className="p-4 space-y-4 border-accent-line">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-body font-semibold text-ink">
            {t('ticketWallet.resume.title', { id: resuming.order.id.slice(0, 8) })}
          </h4>
          <p className="text-meta text-ink-muted tabular-nums">
            {t('ticketCheckout.payment.total', { amount })}
          </p>
        </div>
        <TextButton onClick={onClose}>{t('ticketWallet.resume.close')}</TextButton>
      </div>
      <StripePaymentElement
        clientSecret={resuming.clientSecret}
        orderId={resuming.order.id}
        holdKept
        submitLabel={t('ticketCheckout.payment.pay', { amount })}
        onError={onError}
        onSuccess={async (paymentIntentId) => {
          // O webhook é a fonte da verdade (AGENTS.md §8.4); a confirmação no retorno só adianta a tela.
          await confirmTicketOrderPaymentReturnUseCase(resuming.order.id, {
            paymentIntentId: paymentIntentId || resuming.paymentIntentId,
          }).catch(() => undefined);
          await onPaid();
        }}
      />
    </GlassCard>
  );
}
