import { isCurrentBuyerTermsVersion } from '../../../shared/kernel/legalTerms';
import type { Locale } from '../../../shared/kernel/locale';
import type { PurchasePaymentMethod } from '../../../shared/kernel/purchasePaymentMethod';
import { placeTimeOf } from '../../../shared/kernel/timeZones';
import {
  createEventAuditLogUseCase,
  getEventListingByIdUseCase,
  getEventOccurrenceByIdUseCase,
} from '../../events';
import { OrderNotFoundError, TicketingDomainError } from '../errors/ticketingDomainError';
import type { TicketingPort } from '../ports/ticketingPort';
import {
  CHECKOUT_RESERVATION_MINUTES,
  type Ticket,
  type TicketOrder,
  type TicketOrderItem,
  type WalletTicket,
} from '../types/ticketingTypes';
import { generateOpaqueTicketQrToken } from '../utils/qrToken';
import { assertPaymentBelongsToOrder } from './orders/orderPayment';
import { releaseOrderPromo, restoreOrderPromo, withPromoUse } from './orders/orderPromo';
import { assertBuyerWithinTicketLimit, loadOccurrenceOnSale } from './orders/orderSaleGuards';
import { priceTicketOrder } from './orders/priceTicketOrder';
import type { OrderItemRequest } from './orders/prepareOrderItems';
import { isActorAdmin, type TicketingActorContext } from './ticketingAccess';
import { transferDeadline } from './transferEligibility';

/** Preço de uma escolha de ingressos, antes da compra. */
export interface TicketOrderQuote {
  subtotalMinor: number;
  discountMinor: number;
  serviceFeeMinor: number;
  /** Sem a taxa de transação, que depende da forma de pagar. */
  totalMinor: number;
  /** Cupom que deu desconto nesta escolha; `percentage` nulo é valor fixo. */
  promo: { code: string; percentage: number | null } | null;
}

/** Pedidos de ingresso: criação com reserva de estoque, pagamento e expiração. */
export type PromoterResolver = (
  eventListingId: string,
  rawParam: string | undefined,
  buyerUid: string
) => Promise<string | null>;

export class TicketOrderService {
  constructor(
    private readonly port: TicketingPort,
    /** Divulgador do link (D27); sem ele a compra fica sem atribuição. */
    private readonly resolvePromoter: PromoterResolver = async () => null
  ) {}

  async createTicketOrder(
    actor: TicketingActorContext,
    input: {
      occurrenceId: string;
      items: Array<{
        ticketTypeId: string;
        quantity: number;
        holders?: Array<{ name: string }>;
      }>;
      buyer: { name: string };
      promoCode?: string;
      promoterCode?: string;
      idempotencyKey: string;
      acceptedTermsVersion: string;
      locale: Locale;
    }
  ): Promise<{
    order: TicketOrder;
    items: TicketOrderItem[];
    issuedTickets: Array<{ ticket: Ticket; rawQrToken?: string }>;
    isIdempotentReplay: boolean;
    serverNow: string;
  }> {
    // D15: sem o aceite da versão atual dos termos não há compra.
    if (!isCurrentBuyerTermsVersion(input.acceptedTermsVersion)) {
      throw new TicketingDomainError(
        'TERMS_NOT_ACCEPTED',
        'Aceite os termos de compra para continuar.'
      );
    }
    // Repetição da mesma tentativa: devolve o pedido já criado antes de olhar estoque e limites, que
    // já contam este pedido.
    const existing = await this.port.getOrderByIdempotencyKey(actor.uid, input.idempotencyKey);
    if (existing) {
      const [items, tickets] = await Promise.all([
        this.port.listOrderItemsByOrderId(existing.id),
        this.port.listTicketsByOrderId(existing.id),
      ]);
      return {
        order: existing,
        items,
        issuedTickets: tickets.map((ticket) => ({ ticket })),
        isIdempotentReplay: true,
        serverNow: new Date().toISOString(),
      };
    }

    const nowMs = Date.now();
    const { occurrence, listing } = await loadOccurrenceOnSale(input.occurrenceId, nowMs);
    await assertBuyerWithinTicketLimit(this.port, {
      buyerUid: actor.uid,
      occurrenceId: occurrence.id,
      requested: input.items.reduce((sum, item) => sum + item.quantity, 0),
      max: listing.maxTicketsPerUserPerOccurrence ?? 5,
      nowMs,
    });

    const {
      subtotalMinor,
      discountMinor,
      platformFeeMinor,
      serviceFeeMinor,
      totalMinor,
      preparedItems,
      promo,
    } = await priceTicketOrder(this.port, {
      onSale: { occurrence, listing },
      items: input.items,
      promoCode: input.promoCode,
      buyer: { uid: actor.uid, name: input.buyer.name },
      nowMs,
    });

    // Código inválido, de divulgador encerrado ou a própria compra do divulgador: sem atribuição.
    const promoterId = await this.resolvePromoter(listing.id, input.promoterCode, actor.uid).catch(
      () => null
    );
    const expiresAt = new Date(nowMs + CHECKOUT_RESERVATION_MINUTES * 60 * 1000).toISOString();
    const issueImmediately = totalMinor === 0;
    const promoId = promo && discountMinor > 0 ? promo.id : null;

    const result = await withPromoUse({ promoId, buyerUid: actor.uid }, (promoUse) =>
      this.port.reserveInventoryAndCreateOrderAtomic({
        occurrenceId: occurrence.id,
        occurrenceCapacity: occurrence.capacity,
        eventListingId: listing.id,
        buyerId: actor.uid,
        idempotencyKey: input.idempotencyKey,
        currency: 'BRL',
        subtotalMinor,
        discountMinor,
        platformFeeMinor,
        serviceFeeMinor,
        totalMinor,
        ...promoUse,
        promoterId: promoterId ?? undefined,
        buyerSnapshot: { name: input.buyer.name.trim() },
        eventSnapshot: {
          title: listing.title,
          startsAt: occurrence.startsAt,
          endsAt: occurrence.endsAt,
          locationName: occurrence.locationOverride?.name || listing.location.name,
          ...placeTimeOf(listing),
        },
        salesPolicySnapshot: { ...listing.salesPolicy },
        termsAcceptance: {
          version: input.acceptedTermsVersion,
          acceptedAt: new Date(nowMs).toISOString(),
        },
        locale: input.locale,
        expiresAt,
        items: preparedItems,
        issueImmediately,
      })
    );

    if (!result.isIdempotentReplay) {
      await createEventAuditLogUseCase({
        actorId: actor.uid,
        actorType: 'user',
        resourceType: 'order',
        resourceId: result.order.id,
        action: issueImmediately
          ? 'order.created_and_issued_free'
          : 'order.created_pending_payment',
        after: {
          orderId: result.order.id,
          totalMinor: result.order.totalMinor,
          status: result.order.status,
        },
      });
    }

    return {
      order: result.order,
      items: result.items,
      issuedTickets: result.issuedTickets,
      isIdempotentReplay: result.isIdempotentReplay,
      serverNow: new Date().toISOString(),
    };
  }

  /** Preço da escolha, com o cupom conferido, antes de comprar (D56). Não reserva ingresso nem gasta cupom. */
  async quoteTicketOrder(
    actor: TicketingActorContext,
    input: { occurrenceId: string; items: OrderItemRequest[]; promoCode?: string }
  ): Promise<TicketOrderQuote> {
    const nowMs = Date.now();
    const priced = await priceTicketOrder(this.port, {
      onSale: await loadOccurrenceOnSale(input.occurrenceId, nowMs),
      items: input.items,
      promoCode: input.promoCode,
      buyer: { uid: actor.uid, name: '' },
      nowMs,
    });
    return {
      subtotalMinor: priced.subtotalMinor,
      discountMinor: priced.discountMinor,
      serviceFeeMinor: priced.serviceFeeMinor,
      totalMinor: priced.totalMinor,
      promo:
        priced.promo && priced.discountMinor > 0
          ? { code: priced.promo.code, percentage: priced.promo.percentage }
          : null,
    };
  }

  /** Guarda no pedido o pagamento criado para ele: só esse pagamento o confirma (D52). */
  async registerOrderPayment(orderId: string, paymentIntentId: string): Promise<void> {
    await this.port.setOrderPaymentIntent(orderId, paymentIntentId);
  }

  async confirmTicketOrderPayment(params: {
    orderId: string;
    paymentId?: string;
    paymentIntentId?: string;
    amountMinor?: number;
    paymentMethod?: PurchasePaymentMethod;
  }): Promise<{
    order: TicketOrder;
    tickets: Ticket[];
    alreadyPaid: boolean;
  }> {
    const order = await this.port.getOrderById(params.orderId);
    if (!order) {
      throw new OrderNotFoundError();
    }
    assertPaymentBelongsToOrder(order, params);

    const [items, occurrence] = await Promise.all([
      this.port.listOrderItemsByOrderId(order.id),
      getEventOccurrenceByIdUseCase(order.occurrenceId),
    ]);
    const ticketsToIssue = items.flatMap((item) =>
      Array.from({ length: item.quantity }, (_, index) => ({
        orderItemId: item.id,
        ticketTypeId: item.ticketTypeId,
        holderName: item.holders[index]?.name || order.buyerSnapshot.name,
        qrTokenHash: generateOpaqueTicketQrToken().qrTokenHash,
        ticketTypeSnapshot: {
          ...item.ticketTypeSnapshot,
          unitPriceMinor: item.unitPriceMinor,
          effectivePaidMinor: Math.floor(item.totalMinor / item.quantity),
        },
      }))
    );

    const confirmed = await this.port.confirmOrderPaymentAndIssueTicketsAtomic({
      orderId: order.id,
      paymentId: params.paymentId,
      paymentIntentId: params.paymentIntentId,
      amountMinor: params.amountMinor,
      paymentMethod: params.paymentMethod,
      occurrenceCapacity:
        occurrence?.status === 'scheduled' && new Date(occurrence.endsAt).getTime() > Date.now()
          ? occurrence.capacity
          : null,
      ticketsToIssue,
    });

    if (!confirmed.alreadyPaid) {
      await restoreOrderPromo(confirmed.order);
      await createEventAuditLogUseCase({
        actorId: order.buyerId,
        actorType: 'system',
        resourceType: 'order',
        resourceId: order.id,
        action: 'order.paid_and_tickets_issued',
        after: {
          orderId: order.id,
          paymentId: params.paymentId,
          ticketsCount: confirmed.tickets.length,
        },
      });
    }

    return confirmed;
  }

  /** Mudança que o status atual não permite (ex.: recusa que chega depois do pagamento) não faz nada. */
  updateOrderPaymentState(orderId: string, status: TicketOrder['status']): Promise<TicketOrder> {
    return this.port.transitionOrderStatus(orderId, status);
  }

  /** Contestação aberta: trava o pedido e os ingressos. Pedido que não está pago fica como está. */
  markOrderDisputed(orderId: string): Promise<TicketOrder> {
    return this.port.markOrderDisputed(orderId);
  }

  /** Contestação ganha: a compra volta a valer (B136). Repetir não muda nada. */
  restoreDisputedOrder(orderId: string): Promise<TicketOrder> {
    return this.port.restoreDisputedOrder(orderId);
  }

  /** Contestação perdida: a compra acabou, com o dinheiro devolvido pelo banco. Repetir não muda nada. */
  endDisputedOrder(orderId: string): Promise<TicketOrder> {
    return this.port.endDisputedOrder(orderId);
  }

  async expireTicketOrder(
    orderId: string,
    actor?: TicketingActorContext
  ): Promise<{
    order: TicketOrder | null;
    releasedQuantity: number;
    alreadyReleased: boolean;
  }> {
    if (actor) {
      const existing = await this.port.getOrderById(orderId);
      if (!existing) {
        throw new OrderNotFoundError();
      }
      if (!isActorAdmin(actor) && existing.buyerId !== actor.uid) {
        throw new TicketingDomainError('FORBIDDEN', 'Sem permissão para expirar este pedido.');
      }
      if (existing.status === 'expired') {
        return {
          order: existing,
          releasedQuantity: 0,
          alreadyReleased: true,
        };
      }
    }
    return this.expireAndReleasePromo(orderId);
  }

  private async expireAndReleasePromo(orderId: string) {
    const res = await this.port.expireOrderAndReleaseInventoryAtomic(orderId);
    if (!res.alreadyReleased) await releaseOrderPromo(res.order);
    return res;
  }

  /** Expira os pedidos não pagos no prazo e devolve os que expiraram agora (para avisar o comprador). */
  async expireAllOverdueOrders(nowIso = new Date().toISOString()): Promise<TicketOrder[]> {
    const expiredOrders = await this.port.listExpiredPendingOrders(nowIso);
    const expired: TicketOrder[] = [];
    for (const order of expiredOrders) {
      const res = await this.expireAndReleasePromo(order.id);
      if (!res.alreadyReleased) expired.push(order);
    }
    return expired;
  }

  async getOrderForUser(
    actor: TicketingActorContext,
    orderId: string
  ): Promise<{
    order: TicketOrder;
    items: TicketOrderItem[];
    tickets: Ticket[];
    serverNow: string;
  }> {
    const order = await this.port.getOrderById(orderId);
    if (!order) {
      throw new OrderNotFoundError();
    }

    const listing = await getEventListingByIdUseCase(order.eventListingId);
    const isOwnerPartner = listing && listing.ownerId === actor.uid;

    if (!isActorAdmin(actor) && !isOwnerPartner && order.buyerId !== actor.uid) {
      throw new TicketingDomainError('FORBIDDEN', 'Sem permissão para visualizar este pedido.');
    }

    const [items, tickets] = await Promise.all([
      this.port.listOrderItemsByOrderId(order.id),
      this.port.listTicketsByOrderId(order.id),
    ]);

    return {
      order,
      items,
      tickets,
      serverNow: new Date().toISOString(),
    };
  }

  async listUserOrders(actor: TicketingActorContext): Promise<TicketOrder[]> {
    return this.port.listOrdersByBuyerId(actor.uid);
  }

  /** Ingressos da pessoa; nos que ainda valem, até quando podem passar para outra (D54). */
  async listUserTickets(actor: TicketingActorContext): Promise<WalletTicket[]> {
    const tickets = await this.port.listTicketsByOwnerUserId(actor.uid);
    const nowMs = Date.now();
    const open = tickets.filter(
      (ticket) =>
        ticket.status === 'issued' && Date.parse(ticket.eventSnapshot?.startsAt ?? '') > nowMs
    );
    const occurrenceIds = [...new Set(open.map((ticket) => ticket.occurrenceId))];
    const deadlines = new Map(
      await Promise.all(
        occurrenceIds.map(async (id) => {
          const occurrence = await getEventOccurrenceByIdUseCase(id);
          return [id, occurrence ? transferDeadline(occurrence) : null] as const;
        })
      )
    );
    return tickets.map((ticket) => ({
      ...ticket,
      transferUntil:
        ticket.status === 'issued' ? (deadlines.get(ticket.occurrenceId) ?? null) : null,
    }));
  }
}
