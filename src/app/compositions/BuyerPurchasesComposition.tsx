import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookingPurchaseDetails, useBookingPurchases } from '../../domain/bookings';
import {
  MyRefundRecoveriesProvider,
  MySaleClaimsProvider,
  PurchaseDisputeStatus,
  RefundRecoveryStatus,
  SaleClaimAction,
  useBuyerDisputes,
  useRefundRowStatus,
} from '../../domain/payment';
import { HelpRequestAction, MySupportCasesProvider } from '../../domain/support';
import { TicketPurchaseDetails, useTicketPurchases } from '../../domain/ticketing';
import { PurchaseHistoryView } from '../../ui/components/purchases/PurchaseHistoryView';
import type { PurchaseEntry } from '../../ui/components/purchases/purchaseEntry';
import { BUTTON_SECONDARY } from '../../ui/styles/controls';
import { renderBookingPayment } from './renderBookingPayment';

interface BuyerPurchasesCompositionProps {
  onOpenTickets: () => void;
  onOpenBookings: () => void;
  onOpenListing: (item: { id: string; category: string }) => void;
}

/**
 * Configurações › Compras: junta pedidos de ingresso e reservas num histórico só. Cada domínio
 * monta as próprias linhas e a folha de detalhes; o "Relatar problema" vem do payment
 * (D16, 2A), com o reembolso que não chegou e a contestação no banco (D56), e o "Pedir ajuda", do support (D54).
 */
export function BuyerPurchasesComposition(props: BuyerPurchasesCompositionProps) {
  return (
    <MySaleClaimsProvider>
      <MyRefundRecoveriesProvider>
        <MySupportCasesProvider>
          <BuyerPurchases {...props} />
        </MySupportCasesProvider>
      </MyRefundRecoveriesProvider>
    </MySaleClaimsProvider>
  );
}

function BuyerPurchases({
  onOpenTickets,
  onOpenBookings,
  onOpenListing,
}: BuyerPurchasesCompositionProps) {
  const { t } = useTranslation();
  const tickets = useTicketPurchases();
  const bookings = useBookingPurchases();
  const refundRow = useRefundRowStatus();
  const disputes = useBuyerDisputes();
  const [open, setOpen] = useState<PurchaseEntry | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const idOf = (prefix: string) =>
    open?.key.startsWith(prefix) ? open.key.slice(prefix.length) : null;
  const close = () => setOpen(null);

  /**
   * Reembolso que não chegou manda no status; se falta a chave Pix, a compra fica em Pendentes. Sem ele, vale
   * o que o banco devolveu por uma contestação (D56).
   */
  const withMoneyStatus = (entry: PurchaseEntry): PurchaseEntry => {
    const [prefix = '', referenceId = ''] = entry.key.split(':');
    const referenceType = prefix === 'ticket' ? 'ticket_order' : prefix;
    const refund = refundRow(referenceType, referenceId);
    if (!refund) {
      const status = disputes.rowStatusOf({ referenceType, referenceId });
      return status ? { ...entry, status } : entry;
    }
    return refund.needsAction
      ? { ...entry, status: refund.status, section: 'pending', needsAction: true }
      : { ...entry, status: refund.status };
  };

  const renderMoneyStatus = (sale: { referenceType: string; referenceId: string }) => (
    <>
      <PurchaseDisputeStatus dispute={disputes.disputeOf(sale)} />
      <RefundRecoveryStatus sale={sale} />
    </>
  );

  return (
    <PurchaseHistoryView
      entries={[...tickets.entries, ...bookings.entries].map(withMoneyStatus)}
      loading={tickets.loading || bookings.loading}
      error={tickets.error ?? bookings.error}
      notice={notice ?? tickets.actions.feedback?.message}
      onRetry={() => {
        void tickets.reload();
        void bookings.reload();
      }}
      onOpen={(entry) => {
        setNotice(null);
        tickets.actions.setFeedback(null);
        setOpen(entry);
      }}
      footer={
        !bookings.loading &&
        bookings.hasMore && (
          <button
            type="button"
            onClick={() => void bookings.loadMore()}
            className={BUTTON_SECONDARY}
          >
            {t('bookings.buyer.loadMore')}
          </button>
        )
      }
    >
      <TicketPurchaseDetails
        source={tickets}
        orderId={idOf('ticket:')}
        onClose={close}
        onViewTickets={onOpenTickets}
        onOpenEvent={(id) => onOpenListing({ id, category: 'event' })}
        renderClaimAction={(sale) => <SaleClaimAction sale={sale} />}
        renderMoneyStatus={renderMoneyStatus}
        renderHelpAction={(help) => <HelpRequestAction key={help.subject.id} {...help} />}
      />
      <BookingPurchaseDetails
        source={bookings}
        bookingId={idOf('booking:')}
        onClose={close}
        onViewBooking={onOpenBookings}
        onOpenListing={(id) => onOpenListing({ id, category: 'item' })}
        renderPaymentElement={renderBookingPayment}
        onNotice={setNotice}
        renderClaimAction={(sale) => <SaleClaimAction sale={sale} />}
        renderMoneyStatus={renderMoneyStatus}
        renderHelpAction={(subject) => <HelpRequestAction key={subject.id} subject={subject} />}
      />
    </PurchaseHistoryView>
  );
}
