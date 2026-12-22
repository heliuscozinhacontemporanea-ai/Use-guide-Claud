import { CheckCircle2, QrCode } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmailText } from '../../../../ui/components/EmailText';
import { GlassCard } from '../../../../ui/components/GlassCard';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import type { IssuedTicketView } from '../../hooks/useTicketCheckout';
import type { TicketOrder } from '../../types/ticketing';

interface IssuedTicketsCardProps {
  order: TicketOrder;
  eventTitle: string;
  tickets: IssuedTicketView[];
  onBuyMore: () => void;
}

export function IssuedTicketsCard({
  order,
  eventTitle,
  tickets,
  onBuyMore,
}: IssuedTicketsCardProps) {
  const { t } = useTranslation();
  return (
    <GlassCard className="p-5 space-y-4 border-accent-line">
      <div className="flex items-center gap-3">
        <CheckCircle2 size={24} className="shrink-0 text-success" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-title font-semibold text-ink">
            {order.totalMinor === 0
              ? t('ticketCheckout.issued.freeTitle')
              : t('ticketCheckout.issued.paidTitle')}
          </h2>
          <p className="text-meta text-ink-muted break-words">
            {t('ticketCheckout.issued.order', { id: order.id.slice(0, 8), event: eventTitle })}
          </p>
        </div>
      </div>

      {tickets.length > 0 && (
        <ul className="space-y-3 pt-2">
          {tickets.map(({ ticket, qrDataUrl }) => (
            <li
              key={ticket.id}
              className="p-3.5 rounded-control bg-surface border border-line flex flex-col sm:flex-row items-center gap-4"
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  width={112}
                  height={112}
                  alt={t('ticketCheckout.issued.qrAlt', { id: ticket.id.slice(0, 8) })}
                  className="size-28 rounded-control bg-white p-1.5 shrink-0"
                />
              ) : (
                <div className="size-28 rounded-control bg-ink/[0.06] flex items-center justify-center text-accent">
                  <QrCode size={28} aria-hidden="true" />
                </div>
              )}
              <div className="flex-1 text-center sm:text-left space-y-1 min-w-0">
                <p className="text-meta font-semibold text-accent">
                  {ticket.ticketTypeSnapshot?.name || t('ticketCheckout.issued.defaultType')}
                </p>
                <p className="text-body font-semibold text-ink break-words">{ticket.holderName}</p>
                <p className="text-meta text-ink-muted break-words">
                  <EmailText email={ticket.holderEmail} />
                </p>
                <p className="text-meta text-ink-muted">
                  {t('ticketCheckout.issued.ticketId', {
                    id: ticket.id.slice(0, 12),
                    version: ticket.qrVersion,
                  })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={onBuyMore} className={`${BUTTON_SECONDARY} w-full min-h-12`}>
        {t('ticketCheckout.issued.buyMore')}
      </button>
    </GlassCard>
  );
}
