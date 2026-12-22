import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';

/** Fim do pagamento do plano, na assinatura e no pagamento único. */
export function PlanActiveNotice({
  title,
  description,
  onClose,
}: {
  title: string;
  description: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="py-6 flex flex-col items-center text-center gap-3" role="status">
      <CheckCircle2 size={28} className="text-success" aria-hidden="true" />
      <p className="text-title font-semibold text-ink">{title}</p>
      <p className="text-body text-ink-muted">{description}</p>
      <button type="button" onClick={onClose} className={`${BUTTON_PRIMARY} min-h-12 px-6`}>
        {t('payment.checkout.close')}
      </button>
    </div>
  );
}
