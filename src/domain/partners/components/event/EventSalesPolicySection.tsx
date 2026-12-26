import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useCancellationPolicyOptions } from '../../../../shared/hooks/useCancellationPolicyOptions';
import type { EventCancellationPolicy } from '../../../../shared/utils/cancellationPolicy';
import { RadioCardGroup } from '../../../../ui/components/RadioCardGroup';
import { ServiceFeeModeField } from '../../../../ui/components/sales/ServiceFeeModeField';
import { DEFAULT_EVENT_SALES_POLICY, type ServiceFeeMode } from '../../../events';
import type { EventSectionProps } from './eventSectionProps';

interface EventSalesPolicySectionProps extends EventSectionProps {
  /** Quanto o parceiro recebe em cada lote (ticketing), montado pela composição. */
  renderLotNets?: (eventListingId: string, mode: ServiceFeeMode) => ReactNode;
}

/** Política de cancelamento da plataforma e quem paga a taxa de serviço (D14, D57). */
export function EventSalesPolicySection({
  item,
  onChange,
  renderLotNets,
}: EventSalesPolicySectionProps) {
  const { t } = useTranslation();
  const policy = item.salesPolicy ?? DEFAULT_EVENT_SALES_POLICY;
  const policyOptions = useCancellationPolicyOptions('event', item.publishedCancellationPolicy);
  const update = (patch: Partial<typeof policy>) =>
    onChange({ ...item, salesPolicy: { ...policy, ...patch } });

  return (
    <div className="space-y-6">
      <RadioCardGroup<string>
        name="event-cancellation-policy"
        legend={t('salesPolicy.policyLegend')}
        hint={item.publishedCancellationPolicy ? t('salesPolicy.lockedHint') : undefined}
        options={policyOptions}
        value={policy.cancellationPolicy}
        onChange={(value) => update({ cancellationPolicy: value as EventCancellationPolicy })}
      />
      <p className="px-1 text-meta text-ink-muted">{t('salesPolicy.withdrawal')}</p>
      <ServiceFeeModeField
        name="event-service-fee-mode"
        family="tickets"
        value={policy.serviceFeeMode}
        onChange={(serviceFeeMode) => update({ serviceFeeMode })}
      />
      {item.id && renderLotNets?.(item.id, policy.serviceFeeMode)}
    </div>
  );
}
