import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TicketOrderSalesPolicySnapshot } from '../../types/ticketing';

interface SalesPolicyNoticeProps {
  policy: Pick<TicketOrderSalesPolicySnapshot, 'cancellationPolicy'>;
}

/**
 * Política deste evento numa linha, antes do pagamento (AGENTS.md §8.7). O texto completo, com o
 * arrependimento e as demais regras, fica nos termos (D15).
 */
export function SalesPolicyNotice({ policy }: SalesPolicyNoticeProps) {
  const { t } = useTranslation();
  const key = `salesPolicy.policies.event.${policy.cancellationPolicy}`;
  return (
    <p className="flex items-start gap-2 text-meta text-ink-muted">
      <ShieldCheck size={16} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
      <span>
        <span className="font-semibold">
          {t('ticketCheckout.policy.title', { name: t(`${key}.title`) })}:
        </span>{' '}
        {t(`${key}.description`)}
      </span>
    </p>
  );
}
