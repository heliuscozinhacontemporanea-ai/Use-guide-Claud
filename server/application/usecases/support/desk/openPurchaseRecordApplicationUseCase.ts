import { CaseworkError } from '../../../../domain/casework';
import {
  getPayoutEntryForReferenceUseCase,
  type PayoutEntry,
  payoutExpectedAt,
} from '../../../../domain/payment';
import type { StaffActor } from '../../../../domain/staff';
import {
  getOrderTransferWindowUseCase,
  listOrderRefundsUseCase,
  type TransferWindow,
} from '../../../../domain/ticketing';
import { getUserProfilesBatchUseCase } from '../../../../domain/users';
import { recordConsoleAudit } from '../../console/consoleAudit';
import {
  loadSupportPurchase,
  type SupportPurchase,
  type SupportPurchaseRef,
} from '../supportPurchase';
import { caseAgentOf } from './caseAccess';
import { type DeskPerson, shortNameOf, toDeskPerson } from './caseDeskView';
import { caseRowsOf, type PurchaseRow, purchaseRowOf } from './purchaseSummary';

export const RECORD_READ_REASONS = ['person_request', 'fraud_check', 'privacy_request'] as const;
export type RecordReadReason = (typeof RECORD_READ_REASONS)[number];

/** Ficha da compra (BU, D54): montada campo a campo, sem QR, código de segurança, e-mail nem telefone. */
export interface PurchaseRecord extends PurchaseRow {
  city: string | null;
  boughtAt: string;
  buyer: DeskPerson | null;
  payment: { method: string | null; totalMinor: number };
  refunds: { amountMinor: number; status: string; at: string }[];
  payout: {
    status: PayoutEntry['status'];
    amountMinor: number;
    /** Quando o dinheiro chega ao parceiro. */
    expectedAt: string;
    holdReasons: string[];
  } | null;
  tickets: {
    position: number;
    holderName: string | null;
    owner: DeskPerson | null;
    status: string;
    transferred: boolean;
    since: string;
    linkExpiresAt: string | null;
  }[];
  transfer: TransferWindow | null;
}

/**
 * Abre a ficha e registra a leitura por 1 ano. Com atendimento, o motivo é ele; sem, é preciso a permissão
 * de abrir sem caso e um motivo da lista (§7.10, A09). Ligada a uma conta de quem abre, não abre (§7.11).
 */
export async function openPurchaseRecordApplicationUseCase(
  actor: StaffActor,
  ref: SupportPurchaseRef,
  reason?: RecordReadReason
): Promise<PurchaseRecord> {
  const purchase = await loadSupportPurchase(ref);
  const people = [
    purchase.buyerUid,
    purchase.sellerUid,
    ...(purchase.type === 'ticket_order' ? purchase.tickets.map((item) => item.ownerUserId) : []),
  ];
  const { declaredUids } = caseAgentOf(actor);
  if (people.some((uid) => uid && declaredUids.includes(uid))) {
    await audit(actor, purchase, { action: 'record.open.blocked', reason: 'conflict' });
    throw new CaseworkError('CONFLICT_OF_INTEREST', 'Esta compra é ligada a uma conta sua.');
  }
  const cases = await caseRowsOf(purchase.subject);
  const [linked] = cases;
  if (!linked) {
    if (!actor.permissions.has('record.readWithoutCase')) {
      throw new CaseworkError(
        'RECORD_NEEDS_CASE',
        'Esta compra não tem atendimento: registre o contato para abrir a ficha.'
      );
    }
    if (!reason) throw new CaseworkError('REASON_REQUIRED', 'Escolha o motivo para abrir a ficha.');
  }
  await audit(actor, purchase, { action: 'record.open', reason: linked ? linked.code : reason });
  return toRecord(purchase, cases);
}

function audit(
  actor: StaffActor,
  purchase: SupportPurchase,
  input: { action: string; reason?: string }
): Promise<void> {
  return recordConsoleAudit({
    actor: actor.member,
    area: 'support',
    target: { type: 'purchase', id: purchase.subject.code },
    retention: 'read',
    ...input,
  });
}

async function toRecord(
  purchase: SupportPurchase,
  cases: PurchaseRow['cases']
): Promise<PurchaseRecord> {
  const tickets = purchase.type === 'ticket_order' ? purchase.tickets : [];
  const [profiles, payout, refunds, transfer] = await Promise.all([
    getUserProfilesBatchUseCase([
      purchase.buyerUid,
      ...tickets.map((ticket) => ticket.ownerUserId),
    ]),
    getPayoutEntryForReferenceUseCase(purchase.type, purchase.subject.id),
    refundsOf(purchase),
    purchase.type === 'ticket_order' ? getOrderTransferWindowUseCase(purchase.order) : null,
  ]);
  return {
    ...purchaseRowOf(purchase, cases),
    city: purchase.subject.city,
    boughtAt:
      purchase.type === 'ticket_order' ? purchase.order.createdAt : purchase.booking.createdAt,
    buyer: toDeskPerson(purchase.buyerUid, profiles),
    payment: {
      method: purchase.type === 'ticket_order' ? (purchase.order.paymentMethod ?? null) : null,
      totalMinor: purchase.totalMinor,
    },
    refunds,
    payout: payout
      ? {
          status: payout.status,
          amountMinor: payout.partnerAmountMinor,
          expectedAt: payoutExpectedAt(payout),
          holdReasons: payout.holdReasons ?? [],
        }
      : null,
    tickets: tickets.map((ticket) => ({
      position: ticket.position,
      holderName: shortNameOf(ticket.holderName),
      owner: toDeskPerson(ticket.ownerUserId, profiles),
      status: ticket.status,
      transferred: ticket.ownerUserId !== purchase.buyerUid,
      since: ticket.issuedAt,
      linkExpiresAt: ticket.transferLinkExpiresAt ?? null,
    })),
    transfer,
  };
}

async function refundsOf(purchase: SupportPurchase): Promise<PurchaseRecord['refunds']> {
  if (purchase.type === 'ticket_order') {
    return (await listOrderRefundsUseCase(purchase.order.id)).map((refund) => ({
      amountMinor: refund.amountMinor,
      status: refund.status,
      at: refund.completedAt ?? refund.createdAt,
    }));
  }
  const { cancellation, status } = purchase.booking;
  if (!cancellation || cancellation.refundAmountMinor <= 0) return [];
  return [
    {
      amountMinor: cancellation.refundAmountMinor,
      status: status === 'refunded' ? 'approved' : 'pending_provider',
      at: cancellation.at,
    },
  ];
}
