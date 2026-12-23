import { listMyBookingsUseCase } from '../../../../domain/bookings';
import { getDeskCaseUseCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { listUserTicketOrdersUseCase } from '../../../../domain/ticketing';
import {
  findUserUidsByExactUseCase,
  getUserProfilesBatchUseCase,
  resolveUsernameOwnerUseCase,
  UsernameError,
} from '../../../../domain/users';
import type { PublicCodeIndexPort } from '../../../../shared/kernel/publicCodeIndex';
import { FirestorePublicCodeIndex } from '../../../../infrastructure/firebase/publicCodes';
import { recordConsoleAudit } from '../../console/consoleAudit';
import {
  loadSupportPurchase,
  type SupportPurchase,
  type SupportPurchaseRef,
} from '../supportPurchase';
import { caseAgentOf } from './caseAccess';
import { type DeskPerson, toDeskPerson } from './caseDeskView';
import { type ConsoleSearchQuery, readConsoleSearch } from './consoleSearchQuery';
import {
  type CaseRow,
  caseRowsOf,
  type PurchaseRow,
  purchaseRowOf,
  toCaseRow,
} from './purchaseSummary';

const PURCHASES_PER_PERSON = 10;

export interface ConsoleSearchResult {
  purchases: PurchaseRow[];
  /** Atendimento achado pelo protocolo. */
  cases: CaseRow[];
  people: DeskPerson[];
}

const EMPTY: ConsoleSearchResult = { purchases: [], cases: [], people: [] };

/**
 * Busca da equipe: número, @, nome, e-mail ou telefone exatos. Por dado de pessoa, a busca fica na
 * Auditoria por 1 ano, com o tipo do dado e sem o que foi digitado (§7.5, §7.10 A09).
 */
export async function searchConsoleApplicationUseCase(
  actor: StaffActor,
  text: string,
  index: PublicCodeIndexPort = new FirestorePublicCodeIndex()
): Promise<ConsoleSearchResult> {
  for (const query of readConsoleSearch(text)) {
    const result =
      query.by === 'code' ? await byCode(actor, query, index) : await byPerson(actor, query);
    if (result.purchases.length + result.cases.length + result.people.length > 0) return result;
  }
  return EMPTY;
}

async function byCode(
  actor: StaffActor,
  { parsed }: Extract<ConsoleSearchQuery, { by: 'code' }>,
  index: PublicCodeIndexPort
): Promise<ConsoleSearchResult> {
  const entry = await index.find(parsed.code);
  if (!entry) return EMPTY;
  if (entry.target === 'case') {
    // Caso de outra fila responde como não encontrado: a busca não fura o acesso.
    const detail = await getDeskCaseUseCase(caseAgentOf(actor), entry.refId).catch(() => null);
    return detail ? { ...EMPTY, cases: [toCaseRow(detail.supportCase)] } : EMPTY;
  }
  // Cortesia e plano têm número, mas a ficha deles não faz parte desta entrega (D54).
  if (entry.target !== 'ticket_order' && entry.target !== 'booking') return EMPTY;
  const purchase = await loadSupportPurchase({ type: entry.target, id: entry.refId });
  return {
    ...EMPTY,
    purchases: [
      purchaseRowOf(
        purchase,
        await caseRowsOf(purchase.subject),
        await matchedTicketOf(purchase, parsed.position)
      ),
    ],
  };
}

async function matchedTicketOf(
  purchase: SupportPurchase,
  position: number | undefined
): Promise<PurchaseRow['matchedTicket']> {
  if (position === undefined || purchase.type !== 'ticket_order') return null;
  const ticket = purchase.tickets.find((candidate) => candidate.position === position);
  if (!ticket) return null;
  const profiles = await getUserProfilesBatchUseCase([ticket.ownerUserId]);
  return {
    position,
    status: ticket.status,
    holder: toDeskPerson(ticket.ownerUserId, profiles),
    transferred: ticket.ownerUserId !== purchase.buyerUid,
  };
}

async function byPerson(
  actor: StaffActor,
  query: Exclude<ConsoleSearchQuery, { by: 'code' }>
): Promise<ConsoleSearchResult> {
  await recordConsoleAudit({
    actor: actor.member,
    action: 'record.search',
    area: 'support',
    target: { type: 'search', id: query.by },
    retention: 'read',
  });
  const uids = await uidsOf(query);
  if (uids.length === 0) return EMPTY;
  const profiles = await getUserProfilesBatchUseCase(uids);
  const purchases = await Promise.all(uids.map((uid) => purchasesOf(uid)));
  return {
    cases: [],
    people: uids.flatMap((uid) => toDeskPerson(uid, profiles) ?? []),
    purchases: purchases.flat(),
  };
}

async function uidsOf(query: Exclude<ConsoleSearchQuery, { by: 'code' }>): Promise<string[]> {
  if (query.by !== 'username') return findUserUidsByExactUseCase(query);
  try {
    return [(await resolveUsernameOwnerUseCase(query.value)).uid];
  } catch (error) {
    if (error instanceof UsernameError) return [];
    throw error;
  }
}

/** As compras mais recentes da pessoa, de ingresso e de reserva juntas. */
async function purchasesOf(uid: string): Promise<PurchaseRow[]> {
  const [orders, bookings] = await Promise.all([
    listUserTicketOrdersUseCase({ uid }),
    listMyBookingsUseCase({ uid, admin: false }, { limit: PURCHASES_PER_PERSON }),
  ]);
  const refs = [
    ...orders.map((order) => ({
      ref: { type: 'ticket_order', id: order.id } satisfies SupportPurchaseRef,
      at: order.createdAt,
    })),
    ...bookings.data.map((booking) => ({
      ref: { type: 'booking', id: booking.id } satisfies SupportPurchaseRef,
      at: booking.createdAt,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, PURCHASES_PER_PERSON);
  return Promise.all(
    refs.map(async ({ ref }) => {
      const purchase = await loadSupportPurchase(ref);
      return purchaseRowOf(purchase, await caseRowsOf(purchase.subject));
    })
  );
}
