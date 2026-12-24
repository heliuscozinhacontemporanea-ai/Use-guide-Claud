import { getEventListingByIdUseCase } from '../../domain/events';
import { assertListingCanSellUseCase, ListingVerificationError } from '../../domain/partners';
import { createPaymentForTicketOrderUseCase } from '../../domain/payment';
import {
  confirmTicketOrderPaymentUseCase,
  getTicketOrderUseCase,
  registerTicketOrderPaymentUseCase,
  TicketingDomainError,
  type TicketOrder,
} from '../../domain/ticketing';
import { isPartnerSuspended } from './isPartnerSuspended';
import { OrchestrationActor } from './orchestrationActor';
import { describePurchaseSeller } from './purchases/describePurchaseSeller';
import { firstPaymentOpened } from './purchases/firstPaymentOpened';
import { type PurchaseCheckout, ticketCheckoutOf } from './purchases/purchaseCheckout';

export async function createTicketOrderPaymentIntentApplicationUseCase(
  actor: OrchestrationActor,
  input: { orderId: string }
): Promise<{
  orderId: string;
  paymentIntentId: string;
  clientSecret: string;
  status: string;
  orderStatus: TicketOrder['status'];
  /** Resumo da tela de pagar; `null` quando já não há o que pagar. */
  checkout: PurchaseCheckout | null;
}> {
  const { order, items } = await getTicketOrderUseCase(actor, input.orderId);
  if (order.buyerId !== actor.uid && actor.admin !== true) {
    throw new TicketingDomainError('FORBIDDEN', 'Acesso negado a este pedido.');
  }

  if (order.status === 'paid') {
    return {
      orderId: order.id,
      paymentIntentId: order.paymentIntentId || order.paymentId || '',
      clientSecret: '',
      status: 'succeeded',
      orderStatus: 'paid',
      checkout: null,
    };
  }

  if (order.status === 'canceled') {
    throw new TicketingDomainError('ORDER_CANCELED', 'Este pedido foi cancelado.');
  }

  const reservationEnded = !!order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now();
  if (order.status === 'expired' || reservationEnded) {
    throw new TicketingDomainError(
      'ORDER_EXPIRED',
      'O tempo para pagar terminou. Escolha os ingressos de novo.'
    );
  }

  if (order.totalMinor <= 0) {
    const confirmed = await confirmTicketOrderPaymentUseCase({
      orderId: order.id,
      paymentId: 'free_order',
    });
    return {
      orderId: confirmed.order.id,
      paymentIntentId: 'free_order',
      clientSecret: '',
      status: 'succeeded',
      orderStatus: confirmed.order.status,
      checkout: null,
    };
  }

  const listing = await getEventListingByIdUseCase(order.eventListingId);
  if (!listing) {
    throw new TicketingDomainError('NOT_FOUND', 'Evento não encontrado.');
  }

  const partnerId = listing.partnerId || listing.ownerId;

  if (await isPartnerSuspended(partnerId)) {
    throw new TicketingDomainError(
      'ORGANIZER_NOT_SELLING',
      'Este organizador não está vendendo ingressos no momento.'
    );
  }

  // Ingresso pago só de evento cujo estabelecimento ou perfil de produtor foi verificado (D12).
  let sellerAccountKey: string;
  try {
    ({ accountKey: sellerAccountKey } = await assertListingCanSellUseCase(
      listing.establishmentId ?? ''
    ));
  } catch (error) {
    if (error instanceof ListingVerificationError) {
      throw new TicketingDomainError(
        'ORGANIZER_NOT_VERIFIED',
        'Este organizador ainda não está liberado para vender ingressos.'
      );
    }
    throw error;
  }

  const paymentResult = await createPaymentForTicketOrderUseCase({
    orderId: order.id,
    orderReference: order.code,
    buyerId: order.buyerId,
    sellerPartnerId: partnerId,
    sellerAccountKey,
    eventListingId: order.eventListingId,
    occurrenceId: order.occurrenceId,
    eventTitle: order.eventSnapshot?.title || listing.title,
    serviceStartsAt: order.eventSnapshot?.startsAt ?? new Date().toISOString(),
    totalMinor: order.totalMinor,
    // A taxa de serviço do comprador também fica com a plataforma (D14).
    platformFeeMinor: order.platformFeeMinor + order.serviceFeeMinor,
    payBy: order.expiresAt,
    // Uma cobrança por pedido: voltar ou tentar de novo reaproveita a mesma (D52).
    idempotencyKey: `pi_order_${order.id}`,
  });
  await registerTicketOrderPaymentUseCase(order.id, paymentResult.paymentIntentId);
  if (!order.paymentIntentId) {
    await firstPaymentOpened({
      type: 'ticket_order',
      id: order.id,
      listingId: order.eventListingId,
      buyerId: order.buyerId,
      expiresAt: order.expiresAt,
      title: order.eventSnapshot?.title ?? listing.title,
      tickets: items.reduce((sum, item) => sum + item.quantity, 0),
      timeZone: order.eventSnapshot?.timeZone,
      city: order.eventSnapshot?.city,
    });
  }
  const seller = await describePurchaseSeller(sellerAccountKey, listing.title);

  return {
    orderId: order.id,
    paymentIntentId: paymentResult.paymentIntentId,
    clientSecret: paymentResult.clientSecret,
    status: paymentResult.status,
    orderStatus: order.status,
    checkout: ticketCheckoutOf(order, items, seller),
  };
}
