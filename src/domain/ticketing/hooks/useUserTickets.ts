import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiErrorText } from '../../../shared/utils/apiErrorText';
import { getTicketQrTokenUseCase } from '../application/usecases/getTicketQrTokenUseCase';
import { listUserOrdersUseCase } from '../application/usecases/listUserOrdersUseCase';
import { listUserTicketsUseCase } from '../application/usecases/listUserTicketsUseCase';
import { returnTicketToBuyerUseCase } from '../application/usecases/returnTicketToBuyerUseCase';
import { requestTicketRefundUseCase } from '../application/usecases/requestTicketRefundUseCase';
import { swapTicketQrUseCase } from '../application/usecases/swapTicketQrUseCase';
import { transferTicketUseCase } from '../application/usecases/transferTicketUseCase';
import type { Ticket, TicketOrder } from '../types/ticketing';

export function useUserTicketsAndOrders(enabled = true) {
  const { t, i18n } = useTranslation();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [orders, setOrders] = useState<TicketOrder[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!enabled) {
      setTickets([]);
      setOrders([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [loadedTickets, loadedOrders] = await Promise.all([
        listUserTicketsUseCase(),
        listUserOrdersUseCase(),
      ]);
      setTickets(loadedTickets);
      setOrders(loadedOrders);
    } catch (err) {
      console.error('[useUserTicketsAndOrders]', err);
      setError(apiErrorText(err, t('ticketWallet.loadError'), i18n.language));
    } finally {
      setLoading(false);
    }
  }, [enabled, i18n.language, t]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const transferTicket = useCallback(
    async (ticketId: string, username: string) => {
      setError(null);
      const res = await transferTicketUseCase(ticketId, username);
      await reload();
      return res;
    },
    [reload]
  );

  const returnToBuyer = useCallback(
    async (ticketId: string) => {
      setError(null);
      const res = await returnTicketToBuyerUseCase(ticketId);
      await reload();
      return res;
    },
    [reload]
  );

  const requestRefund = useCallback(
    async (orderId: string, reason: string, ticketId?: string) => {
      setError(null);
      const idempotencyKey = `ref_${orderId}_${ticketId || 'all'}_${crypto.randomUUID()}`;
      const res = await requestTicketRefundUseCase(orderId, {
        ticketId,
        reason,
        idempotencyKey,
      });
      await reload();
      return res;
    },
    [reload]
  );

  const getSignedQrToken = useCallback(async (ticketId: string) => {
    return getTicketQrTokenUseCase(ticketId);
  }, []);

  const swapSignedQrToken = useCallback(
    async (ticketId: string) => {
      const res = await swapTicketQrUseCase(ticketId);
      await reload();
      return res;
    },
    [reload]
  );

  return {
    tickets,
    orders,
    loading,
    error,
    reload,
    transferTicket,
    returnToBuyer,
    requestRefund,
    getSignedQrToken,
    swapSignedQrToken,
  };
}
