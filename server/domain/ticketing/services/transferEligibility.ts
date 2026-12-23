import { getEventListingByIdUseCase, getEventOccurrenceByIdUseCase } from '../../events';
import { TicketingDomainError } from '../errors/ticketingDomainError';
import type { TicketingPort } from '../ports/ticketingPort';
import type { Ticket, TicketOrder } from '../types/ticketingTypes';

const MIN_WINDOW_BEFORE_START_MS = 2 * 60 * 60 * 1000;

/**
 * Transferência e devolução valem até o fim das vendas da data (D54). Se o parceiro encerrou as vendas
 * antes, valem até 2 h antes do início: quem já comprou não perde o direito por uma escolha de venda.
 */
export function transferDeadline(occurrence: { startsAt: string; salesEndsAt?: string }): string {
  const startsAtMs = Date.parse(occurrence.startsAt);
  const salesEndMs = Date.parse(occurrence.salesEndsAt || occurrence.startsAt);
  return new Date(Math.max(salesEndMs, startsAtMs - MIN_WINDOW_BEFORE_START_MS)).toISOString();
}

export interface TransferWindow {
  allowed: boolean;
  /** Até quando; `null` quando a data não está mais agendada. */
  until: string | null;
}

/** A mesma regra de `loadTransferContext`, como informação: o atendimento mostra, não executa (D54). */
export async function readTransferWindow(order: TicketOrder): Promise<TransferWindow> {
  const occurrence = await getEventOccurrenceByIdUseCase(order.occurrenceId);
  return {
    allowed: order.salesPolicySnapshot.allowTicketTransfer,
    until: occurrence?.status === 'scheduled' ? transferDeadline(occurrence) : null,
  };
}

/**
 * Pedido e evento do ingresso, já conferindo se a transferência é permitida agora: política do evento,
 * data agendada e prazo. Usado pela transferência e pelo link (D21).
 */
export async function loadTransferContext(
  port: TicketingPort,
  ticket: Ticket,
  nowMs = Date.now()
): Promise<{ order: TicketOrder | null }> {
  // Cortesia é nominal (D27): não passa para outra pessoa, nem por @ nem por link.
  if (ticket.courtesyId) {
    throw new TicketingDomainError(
      'COURTESY_NOT_TRANSFERABLE',
      'Cortesia é pessoal e não pode ser transferida.'
    );
  }
  const [order, listing, occurrence] = await Promise.all([
    port.getOrderById(ticket.orderId),
    getEventListingByIdUseCase(ticket.eventListingId),
    getEventOccurrenceByIdUseCase(ticket.occurrenceId),
  ]);

  const allowTransfer =
    order?.salesPolicySnapshot.allowTicketTransfer ??
    listing?.salesPolicy.allowTicketTransfer ??
    true;
  if (!allowTransfer) {
    throw new TicketingDomainError(
      'TRANSFER_NOT_ALLOWED',
      'Este evento não permite transferir ingressos.'
    );
  }

  if (occurrence) {
    if (occurrence.status !== 'scheduled') {
      throw new TicketingDomainError(
        'TRANSFER_EVENT_CLOSED',
        'Não é possível transferir ingressos de uma data encerrada ou cancelada.'
      );
    }
    if (nowMs >= Date.parse(transferDeadline(occurrence))) {
      throw new TicketingDomainError(
        'TRANSFER_TOO_LATE',
        'O prazo para transferir este ingresso terminou.'
      );
    }
  }
  return { order: order ?? null };
}
