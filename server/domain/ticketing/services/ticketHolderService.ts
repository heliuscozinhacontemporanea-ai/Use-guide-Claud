import { createEventAuditLogUseCase, getEventOccurrenceByIdUseCase } from '../../events';
import { TicketingDomainError } from '../errors/ticketingDomainError';
import type { TicketingPort } from '../ports/ticketingPort';
import type {
  EventWaitlistEntry,
  Ticket,
  TicketOrder,
  TicketTransfer,
} from '../types/ticketingTypes';
import { generateOpaqueTicketQrToken } from '../utils/qrToken';
import {
  assertCanManageOccurrence,
  getAuditActorType,
  type TicketingActorContext,
} from './ticketingAccess';
import { loadTransferContext } from './transferEligibility';

/** Titularidade do ingresso: transferência, troca de sessão e lista de espera. */
export class TicketHolderService {
  constructor(private readonly port: TicketingPort) {}

  /** Ingressos válidos cujo evento começa no intervalo (lembretes, D25). */
  listIssuedTicketsStartingBetween(fromIso: string, toIso: string, limit = 500): Promise<Ticket[]> {
    return this.port.listTicketsByEventTime({
      status: 'issued',
      field: 'startsAt',
      fromIso,
      toIso,
      limit,
    });
  }

  /** Ingressos usados na portaria cujo evento terminou no intervalo (convite para avaliar, D25). */
  listCheckedInTicketsEndedBetween(fromIso: string, toIso: string, limit = 500): Promise<Ticket[]> {
    return this.port.listTicketsByEventTime({
      status: 'checked_in',
      field: 'endsAt',
      fromIso,
      toIso,
      limit,
    });
  }

  /** Exclusão de conta (§7.5): quantos registros perderam o dado pessoal. */
  async anonymizeUser(uid: string): Promise<number> {
    const result = await this.port.anonymizeUser(uid);
    return result.orders + result.tickets + result.transfers + result.waitlist;
  }

  async transferTicket(
    actor: TicketingActorContext,
    params: {
      ticketId: string;
      recipientName?: string;
      toUserId?: string;
      /** De quem o destinatário recebeu, para ele saber a quem devolver (D21). */
      receivedFrom?: Ticket['receivedFrom'];
      /** Devolução: o ingresso recebido volta para quem comprou (D21). */
      returnToBuyer?: boolean;
    }
  ): Promise<{
    oldTicket: Ticket;
    newTicket: Ticket;
    transfer: TicketTransfer;
    newRawQrToken: string;
  }> {
    const ticket = await this.port.getTicketById(params.ticketId);
    if (!ticket) {
      throw new TicketingDomainError('NOT_FOUND', 'Ingresso não encontrado.');
    }

    const { order } = await loadTransferContext(this.port, ticket);
    const recipient = this.resolveRecipient(ticket, order, params);
    const { rawQrToken, qrTokenHash } = generateOpaqueTicketQrToken();
    const res = await this.port.transferTicketAtomic({
      ticketId: params.ticketId,
      fromUserId: actor.uid,
      toUserId: recipient.toUserId,
      recipientName: recipient.name,
      newQrTokenHash: qrTokenHash,
      ...(recipient.receivedFrom ? { receivedFrom: recipient.receivedFrom } : {}),
    });

    await createEventAuditLogUseCase({
      actorId: actor.uid,
      actorType: 'user',
      resourceType: 'ticket',
      resourceId: res.newTicket.id,
      action: 'ticket.transferred',
      before: { oldTicketId: res.oldTicket.id, fromUserId: actor.uid },
      after: {
        newTicketId: res.newTicket.id,
        toUserId: recipient.toUserId,
      },
    });

    return {
      ...res,
      newRawQrToken: rawQrToken,
    };
  }

  /**
   * Devolução pedida pela equipe (D54, decisão 4): por quem recebeu ou, sem resposta no prazo, pela
   * equipe. Vale até o início do evento, porque o pedido pode chegar depois do prazo de transferência.
   */
  async returnRequestedTicket(params: {
    ticketId: string;
    actorUid: string;
    actorType: 'user' | 'admin';
  }): Promise<{ newTicket: Ticket; previousOwnerUid: string }> {
    const ticket = await this.port.getTicketById(params.ticketId);
    if (!ticket) throw new TicketingDomainError('NOT_FOUND', 'Ingresso não encontrado.');
    if (params.actorType === 'user' && ticket.ownerUserId !== params.actorUid) {
      throw new TicketingDomainError('NOT_FOUND', 'Ingresso não encontrado.');
    }
    const [order, occurrence] = await Promise.all([
      this.port.getOrderById(ticket.orderId),
      getEventOccurrenceByIdUseCase(ticket.occurrenceId),
    ]);
    if (occurrence?.status !== 'scheduled' || Date.now() >= Date.parse(occurrence.startsAt)) {
      throw new TicketingDomainError(
        'TRANSFER_EVENT_CLOSED',
        'O evento já começou ou foi cancelado: o ingresso não muda mais de conta.'
      );
    }
    const recipient = this.resolveRecipient(ticket, order, { returnToBuyer: true });
    const { qrTokenHash } = generateOpaqueTicketQrToken();
    const { oldTicket, newTicket } = await this.port.transferTicketAtomic({
      ticketId: ticket.id,
      fromUserId: ticket.ownerUserId,
      toUserId: recipient.toUserId,
      recipientName: recipient.name,
      newQrTokenHash: qrTokenHash,
    });
    await createEventAuditLogUseCase({
      actorId: params.actorUid,
      actorType: params.actorType,
      resourceType: 'ticket',
      resourceId: newTicket.id,
      action: 'ticket.returned_on_request',
      before: { oldTicketId: oldTicket.id, fromUserId: oldTicket.ownerUserId },
      after: { newTicketId: newTicket.id, toUserId: recipient.toUserId },
    });
    return { newTicket, previousOwnerUid: oldTicket.ownerUserId };
  }

  async moveOrdersAndTicketsToOccurrence(
    actor: TicketingActorContext,
    params: {
      fromOccurrenceId: string;
      toOccurrenceId: string;
    }
  ): Promise<{ movedOrdersCount: number; movedTicketsCount: number }> {
    const { listing } = await assertCanManageOccurrence(actor, params.fromOccurrenceId);
    const targetOccurrence = await getEventOccurrenceByIdUseCase(params.toOccurrenceId);
    if (!targetOccurrence || targetOccurrence.eventListingId !== listing.id) {
      throw new TicketingDomainError(
        'UNPROCESSABLE_ENTITY',
        'A nova data precisa ser do mesmo evento.'
      );
    }

    const moved = await this.port.moveOrdersAndTicketsToOccurrenceAtomic({
      fromOccurrenceId: params.fromOccurrenceId,
      toOccurrenceId: params.toOccurrenceId,
      newStartsAt: targetOccurrence.startsAt,
      newEndsAt: targetOccurrence.endsAt,
    });

    await createEventAuditLogUseCase({
      actorId: actor.uid,
      actorType: getAuditActorType(actor, listing.ownerId),
      resourceType: 'occurrence',
      resourceId: params.fromOccurrenceId,
      action: 'occurrence.orders_migrated',
      after: {
        toOccurrenceId: params.toOccurrenceId,
        ...moved,
      },
    });

    return moved;
  }

  async joinWaitlist(
    actor: TicketingActorContext,
    input: {
      occurrenceId: string;
      ticketTypeId?: string;
      quantity: number;
    }
  ): Promise<EventWaitlistEntry> {
    const occurrence = await getEventOccurrenceByIdUseCase(input.occurrenceId);
    if (!occurrence) {
      throw new TicketingDomainError('NOT_FOUND', 'Data do evento não encontrada.');
    }
    return this.port.createWaitlistEntry({
      occurrenceId: input.occurrenceId,
      userId: actor.uid,
      ticketTypeId: input.ticketTypeId,
      quantity: input.quantity,
    });
  }

  /**
   * Ingresso comprado vai para quem o comprador escolher; ingresso recebido só volta para quem
   * comprou (D21), com o nome do pedido e sem o "recebido de".
   */
  private resolveRecipient(
    ticket: Ticket,
    order: TicketOrder | null,
    params: {
      toUserId?: string;
      recipientName?: string;
      receivedFrom?: Ticket['receivedFrom'];
      returnToBuyer?: boolean;
    }
  ): { toUserId: string; name?: string; receivedFrom?: Ticket['receivedFrom'] } {
    const received = !!order && ticket.ownerUserId !== order.buyerId;
    if (params.returnToBuyer) {
      if (!received || !order) {
        throw new TicketingDomainError(
          'TRANSFER_NOT_RECEIVED',
          'Este ingresso não foi recebido por transferência.'
        );
      }
      return {
        toUserId: order.buyerId,
        name: order.buyerSnapshot.name || undefined,
      };
    }
    if (received) {
      throw new TicketingDomainError(
        'TRANSFER_ONLY_TO_BUYER',
        'Ingresso recebido só pode ser devolvido para quem comprou.'
      );
    }
    if (!params.toUserId) {
      throw new TicketingDomainError('INVALID_ARGUMENT', 'Destinatário obrigatório.');
    }
    return {
      toUserId: params.toUserId,
      name: params.recipientName?.trim(),
      receivedFrom: params.receivedFrom,
    };
  }
}
