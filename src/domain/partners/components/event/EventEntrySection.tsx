import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RadioCardGroup } from '../../../../ui/components/RadioCardGroup';
import type { PartnerContentEditorState } from '../../types/partnerContent';
import { type EventSectionProps, updateEventField } from './eventSectionProps';

interface EventEntrySectionProps extends EventSectionProps {
  renderEventTicketingManager?: (eventListingId: string) => ReactNode;
  /** Evento do Use Guide não vende pelo app (escolhas da F4): "Pago no local", sem lotes. */
  sellsTickets?: boolean;
}

export function EventEntrySection({
  item,
  onChange,
  renderEventTicketingManager,
  sellsTickets = true,
}: EventEntrySectionProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <RadioCardGroup<NonNullable<PartnerContentEditorState['entryType']>>
        name="event-entry-type"
        legend={t('partnerCatalog.fields.entryLabel')}
        options={[
          {
            value: 'pago',
            title: t(
              sellsTickets ? 'partnerCatalog.fields.paid' : 'partnerCatalog.fields.paidAtPlace'
            ),
          },
          { value: 'gratuito', title: t('partnerCatalog.fields.free') },
        ]}
        value={item.entryType === 'pago' ? 'pago' : 'gratuito'}
        onChange={(value) => updateEventField({ item, onChange }, 'entryType', value)}
      />
      {!sellsTickets && (
        <p className="px-1 text-meta text-ink-muted">{t('partnerCatalog.fields.noAppSales')}</p>
      )}
      {sellsTickets && item.id && renderEventTicketingManager?.(item.id)}
    </div>
  );
}
