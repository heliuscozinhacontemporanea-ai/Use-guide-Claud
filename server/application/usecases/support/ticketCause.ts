import type { CaseCause } from '../../../domain/casework';
import type { Ticket, TransferWindow } from '../../../domain/ticketing';

export interface TicketCauseContext {
  buyerUid: string;
  window: TransferWindow;
  /** @ de quem está com cada ingresso transferido, por uid. */
  usernames: ReadonlyMap<string, string | null>;
  now: Date;
}

/** Por que este ingresso não aparece para a outra pessoa: o primeiro fato que explica (D54, seção 2). */
export function causeOfTicket(ticket: Ticket, context: TicketCauseContext): CaseCause {
  const position = ticket.position;
  const at = context.now.toISOString();
  if (ticket.status === 'checked_in') {
    return cause('ticket_used', { position, date: ticket.checkedInAt });
  }
  if (ticket.status !== 'issued') return cause('purchase_canceled', { position });
  if (ticket.ownerUserId !== context.buyerUid) {
    return cause('ticket_with_other', {
      position,
      username: context.usernames.get(ticket.ownerUserId) ?? undefined,
      date: ticket.issuedAt,
    });
  }
  const link = ticket.transferLinkExpiresAt;
  if (link && link > at) return cause('ticket_link_pending', { position, date: link });
  if (!context.window.allowed) return cause('ticket_transfer_not_allowed', { position });
  if (!context.window.until || context.window.until <= at) {
    return cause('ticket_transfer_closed', { position, date: context.window.until ?? undefined });
  }
  if (link) return cause('ticket_link_expired', { position, date: link });
  return cause('ticket_with_you', { position, date: context.window.until });
}

/** Só entram os fatos que existem: a tela escolhe o texto pelo que veio. */
export function cause(
  code: CaseCause['code'],
  facts: Record<string, string | number | undefined> = {}
): CaseCause {
  return {
    code,
    facts: Object.fromEntries(
      Object.entries(facts).filter(
        (entry): entry is [string, string | number] => entry[1] !== undefined
      )
    ),
  };
}

const sameName = (a: string, b: string) =>
  a.trim().localeCompare(b.trim(), 'pt-BR', { sensitivity: 'base' }) === 0;

/**
 * O ingresso de que a pessoa fala, quando só um pode ser: ainda com quem comprou e no nome de outra
 * pessoa, ou o único da compra. Com mais de um, a tela pergunta.
 */
export function likelyTicket(
  tickets: readonly Ticket[],
  buyer: { uid: string; name: string }
): Ticket | null {
  if (tickets.length === 1) return tickets[0] ?? null;
  const waiting = tickets.filter(
    (ticket) =>
      ticket.status === 'issued' &&
      ticket.ownerUserId === buyer.uid &&
      ticket.holderName !== '' &&
      !sameName(ticket.holderName, buyer.name)
  );
  return waiting.length === 1 ? (waiting[0] ?? null) : null;
}
