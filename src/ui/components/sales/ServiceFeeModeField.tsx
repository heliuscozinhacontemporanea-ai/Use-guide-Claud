import { useTranslation } from 'react-i18next';
import { usePlatformFees } from '../../../shared/hooks/usePlatformFees';
import { formatMoneyMinor } from '../../../shared/utils/money';
import type { FeeFamily, ServiceFeeMode } from '../../../shared/utils/platformFees';
import { RadioCardGroup } from '../RadioCardGroup';

/** Quem paga a taxa de serviço, o comprador ou o parceiro, com a tabela do dia (D57). */
export function ServiceFeeModeField({
  name,
  family,
  value,
  onChange,
}: {
  name: string;
  family: FeeFamily;
  value: ServiceFeeMode;
  onChange: (mode: ServiceFeeMode) => void;
}) {
  const { t, i18n } = useTranslation();
  const { data: fees } = usePlatformFees();
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const bps = fees && (family === 'tickets' ? fees.ticketsBps : fees.servicesBps);
  return (
    <div className="space-y-2">
      <RadioCardGroup<ServiceFeeMode>
        name={name}
        legend={t('salesPolicy.serviceFee.legend')}
        options={[
          {
            value: 'pass_to_buyer',
            title: t('salesPolicy.serviceFee.passToBuyer.title'),
            description: t('salesPolicy.serviceFee.passToBuyer.description'),
          },
          {
            value: 'absorb',
            title: t('salesPolicy.serviceFee.absorb.title'),
            description: t('salesPolicy.serviceFee.absorb.description'),
          },
        ]}
        value={value}
        onChange={onChange}
      />
      {fees && bps !== undefined && (
        <p className="px-1 text-meta text-ink-muted">
          {t(`salesPolicy.serviceFee.note.${family}`, {
            unit: money(fees.unitFeeMinor),
            upTo: money(fees.percentFromMinor - 1),
            percent: new Intl.NumberFormat(i18n.language, {
              style: 'percent',
              maximumFractionDigits: 2,
            }).format((bps ?? 0) / 10_000),
            from: money(fees.percentFromMinor),
          })}
        </p>
      )}
    </div>
  );
}
