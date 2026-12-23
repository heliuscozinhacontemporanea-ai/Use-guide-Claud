import { Lock, Send } from 'lucide-react';
import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../../shared/utils/businessDateTime';
import { cn } from '../../../../shared/utils/cn';
import { placeTimeSuffix } from '../../../../shared/utils/placeTime';
import { publicCodeWithPosition } from '../../../../shared/utils/publicCode';
import { PLATFORM_TIME_ZONE } from '../../../../shared/utils/timeZones';
import { Dialog } from '../../../../ui/components/Dialog';
import { KeyValueList } from '../../../../ui/components/KeyValueList';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { StatusText } from '../../../../ui/components/StatusText';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import type { TicketWalletActions } from '../../hooks/useTicketWalletActions';
import type { Ticket } from '../../types/ticketing';
import { TICKET_CODE_PREFIX } from '../../utils/ticketCode';

interface TicketPassSheetProps {
  ticket: Ticket | null;
  actions: TicketWalletActions;
  /** Dentro do prazo e das regras do evento; o backend confere de novo. */
  canTransfer: boolean;
  onClose: () => void;
}

/** Página de um ingresso (D54): número, QR Code, Código de segurança, nome, data e transferir. */
export function TicketPassSheet({ ticket, actions, canTransfer, onClose }: TicketPassSheetProps) {
  const { t } = useTranslation();
  return (
    <Dialog
      size="full"
      open={ticket !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('ticketWallet.pass.title')}
    >
      {ticket && (
        <TicketPass key={ticket.id} ticket={ticket} actions={actions} canTransfer={canTransfer} />
      )}
    </Dialog>
  );
}

function TicketPass({
  ticket,
  actions,
  canTransfer,
}: Omit<TicketPassSheetProps, 'ticket' | 'onClose'> & { ticket: Ticket }) {
  const { t, i18n } = useTranslation();
  const usable = ticket.status === 'issued';
  const loadQr = useEffectEvent(() => void actions.showQr(ticket));
  useEffect(() => {
    if (usable) loadQr();
  }, [usable]);

  const failure = actions.feedback?.type === 'error' ? actions.feedback.message : null;
  const qr = actions.qrPreview?.ticketId === ticket.id ? actions.qrPreview : null;
  const event = ticket.eventSnapshot;
  const number = publicCodeWithPosition(ticket.purchaseCode, ticket.position);
  // Data do evento e liberação do código na hora do lugar (D28).
  const date = (iso: string) =>
    formatBusinessDate(
      iso,
      i18n.language,
      { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
      event?.timeZone ?? PLATFORM_TIME_ZONE
    );

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h3 className="font-display text-heading font-bold text-ink break-words">
          {event?.title ?? ticket.holderName}
        </h3>
        <PurchaseNumber number={number} />
        <p className="text-control text-ink-muted">
          {ticket.courtesyId
            ? t('courtesy.wallet.label')
            : t('ticketWallet.pass.position', {
                number: ticket.position,
                total: ticket.purchaseSize,
              })}
        </p>
      </header>

      {!usable && (
        <p role="status">
          <StatusText tone={ticket.status === 'checked_in' ? 'success' : 'muted'}>
            {ticket.status === 'transferred' && actions.feedback?.type === 'success'
              ? actions.feedback.message
              : t(`ticketWallet.ticketStatus.${ticket.status}`)}
          </StatusText>
        </p>
      )}

      {usable && (
        <section className="rounded-card border border-line bg-surface p-4 space-y-3 text-center">
          {qr ? (
            <div className="mx-auto w-full max-w-60 aspect-square rounded-control bg-white p-3">
              <img
                src={qr.dataUrl}
                width={240}
                height={240}
                alt={t('ticketCheckout.issued.qrAlt', { number })}
                className="size-full"
              />
            </div>
          ) : failure ? (
            <p role="alert">
              <StatusText tone="danger">{failure}</StatusText>
            </p>
          ) : (
            <div role="status" data-loading="">
              <Skeleton className="mx-auto w-full max-w-60 aspect-square" />
              <span className="sr-only">{t('ticketWallet.pass.loading')}</span>
            </div>
          )}
          {qr?.code && (
            <div className="space-y-1">
              <p className="flex items-center justify-center gap-2 text-meta text-ink-muted">
                <Lock size={16} aria-hidden="true" />
                {t('ticketWallet.code.title')}
              </p>
              <p
                className="font-display text-heading font-bold tabular-nums text-ink select-all break-all"
                aria-label={t('ticketWallet.code.label', { code: qr.code.split('').join(' ') })}
              >
                {TICKET_CODE_PREFIX}:{qr.code}
              </p>
              <p className="text-meta text-ink-muted">{t('ticketWallet.code.warning')}</p>
            </div>
          )}
          {qr && !qr.code && qr.codeVisibleFrom && (
            <p className="text-meta text-ink-muted">
              {t('ticketWallet.code.notYet', { date: date(qr.codeVisibleFrom) })}
            </p>
          )}
        </section>
      )}

      <KeyValueList
        items={[
          { key: 'name', label: t('ticketWallet.pass.name'), value: ticket.holderName },
          ...(event
            ? [
                {
                  key: 'date',
                  label: t('ticketWallet.pass.date'),
                  value: date(event.startsAt) + placeTimeSuffix(t, event, event.startsAt),
                },
              ]
            : []),
        ]}
      />

      {canTransfer && (
        <button
          type="button"
          onClick={() => actions.setTransferTicket(ticket)}
          className={cn(
            BUTTON_SECONDARY,
            'w-full min-h-12 inline-flex items-center justify-center gap-2'
          )}
        >
          <Send size={18} aria-hidden="true" />
          {t(ticket.receivedFrom ? 'ticketWallet.actions.return' : 'ticketWallet.actions.transfer')}
        </button>
      )}
    </div>
  );
}
