import { type CaseCause, type CaseTopic, CaseworkError } from '../../../domain/casework';
import { getOrderTransferWindowUseCase } from '../../../domain/ticketing';
import { getUserProfilesBatchUseCase } from '../../../domain/users';
import { causeOfPayment, causeOfRefund } from './paymentCause';
import { causeOfPayout } from './payoutCause';
import {
  loadOwnSupportPurchase,
  type SupportPurchase,
  type SupportPurchaseRef,
  type SupportRequesterRole,
} from './supportPurchase';
import { cause, causeOfTicket, likelyTicket } from './ticketCause';

export interface DiagnosisRequest extends SupportPurchaseRef {
  topic: CaseTopic;
  /** Ingresso escolhido na tela, quando mais de um pode ser. */
  position?: number;
}

export interface SupportDiagnosis {
  purchase: SupportPurchase;
  role: SupportRequesterRole;
  cause: CaseCause | null;
  /** Ingressos para a pessoa dizer qual não aparece; vazio quando a causa já foi encontrada. */
  choices: { position: number; holderName: string }[];
}

const TOPICS: Record<SupportRequesterRole, readonly CaseTopic[]> = {
  buyer: ['ticket_missing', 'payment', 'refund', 'partner_problem', 'other'],
  seller: ['payout', 'other'],
};

/** O que o sistema encontra antes de a pessoa escrever (D54, C1, C2, C5 e P1). Não decide nada. */
export async function diagnoseSupportCaseApplicationUseCase(
  uid: string,
  request: DiagnosisRequest,
  now: Date = new Date()
): Promise<SupportDiagnosis> {
  const { purchase, role } = await loadOwnSupportPurchase(uid, request);
  if (!TOPICS[role].includes(request.topic)) {
    throw new CaseworkError('CASE_QUEUE_INVALID', 'Este assunto não vale para esta compra.');
  }
  const found = (value: CaseCause | null): SupportDiagnosis => ({
    purchase,
    role,
    cause: value,
    choices: [],
  });
  if (request.topic === 'payment') return found(await causeOfPayment(purchase));
  if (request.topic === 'refund') return found(await causeOfRefund(purchase));
  if (request.topic === 'payout') return found(await causeOfPayout(purchase, now));
  if (request.topic !== 'ticket_missing') return found(null);
  if (purchase.type !== 'ticket_order') return found(await causeOfPayment(purchase));

  const { order, tickets } = purchase;
  if (order.status !== 'paid' && order.status !== 'partially_refunded') {
    return found(await causeOfPayment(purchase));
  }
  // Paga e com ingresso faltando: a falha é nossa (D54, decisão 5).
  if (tickets.length !== order.ticketCount) return found(cause('data_mismatch'));

  const buyer = { uid: order.buyerId, name: order.buyerSnapshot.name };
  const ticket =
    request.position === undefined
      ? likelyTicket(tickets, buyer)
      : tickets.find((candidate) => candidate.position === request.position);
  if (!ticket) {
    return {
      purchase,
      role,
      cause: null,
      choices: tickets.map(({ position, holderName }) => ({ position, holderName })),
    };
  }
  const window = await getOrderTransferWindowUseCase(order);
  const holders =
    ticket.ownerUserId === order.buyerId
      ? {}
      : await getUserProfilesBatchUseCase([ticket.ownerUserId]);
  return found(
    causeOfTicket(ticket, {
      buyerUid: order.buyerId,
      window,
      usernames: new Map(
        Object.entries(holders).map(([holderUid, profile]) => [holderUid, profile.username])
      ),
      now,
    })
  );
}
