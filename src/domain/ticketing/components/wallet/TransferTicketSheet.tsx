import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../../shared/utils/businessDateTime';
import { placeTimeSuffix } from '../../../../shared/utils/placeTime';
import { publicCodeWithPosition } from '../../../../shared/utils/publicCode';
import { Dialog } from '../../../../ui/components/Dialog';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import type { TicketWalletActions } from '../../hooks/useTicketWalletActions';
import type { Ticket } from '../../types/ticketing';
import { TransferTicketForm } from './TransferTicketForm';

/** Página de transferir ou devolver um ingresso; abre da carteira, do ingresso e do "Pedir ajuda". */
export function TransferTicketSheet({
  actions,
  onDone,
}: {
  actions: TicketWalletActions;
  /** Transferido ou devolvido; cancelar não passa por aqui. */
  onDone?: () => void;
}) {
  const { t } = useTranslation();
  const ticket = actions.transferTicket;
  const close = () => actions.setTransferTicket(null);
  return (
    <Dialog
      size="full"
      open={ticket !== null}
      onOpenChange={(open) => !open && close()}
      title={t(
        ticket?.receivedFrom ? 'ticketWallet.actions.return' : 'ticketWallet.actions.transfer'
      )}
    >
      {ticket && (
        <div className="space-y-4">
          <TransferHeader ticket={ticket} />
          <TransferTicketForm
            key={ticket.id}
            ticket={ticket}
            onSubmit={async (username) => {
              await actions.submitTransfer(username);
              onDone?.();
            }}
            onReturn={async () => {
              await actions.submitReturn();
              onDone?.();
            }}
            onLinkChanged={actions.reloadWallet}
            onCancel={close}
          />
        </div>
      )}
    </Dialog>
  );
}

function TransferHeader({ ticket }: { ticket: Ticket }) {
  const { t, i18n } = useTranslation();
  const event = ticket.eventSnapshot;
  const until = ticket.transferUntil;
  return (
    <header className="space-y-1">
      <h3 className="font-display text-heading font-bold text-ink break-words">
        {event?.title ?? ticket.holderName}
      </h3>
      <PurchaseNumber number={publicCodeWithPosition(ticket.purchaseCode, ticket.position)} />
      {until && (
        <p className="text-control text-ink-muted">
          {t('username.transfer.until', {
            date:
              formatBusinessDate(
                until,
                i18n.language,
                {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                },
                event?.timeZone
              ) + placeTimeSuffix(t, event, until),
          })}
        </p>
      )}
    </header>
  );
}
