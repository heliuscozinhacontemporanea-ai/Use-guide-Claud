import type { CaseDetail, CaseTopic } from '../types/casework';

export interface CaseActions {
  claim: boolean;
  reply: boolean;
  fix: boolean;
  reopen: boolean;
  forward: boolean;
  release: boolean;
  askReturn: boolean;
  manualReturn: boolean;
  incident: boolean;
  refund: boolean;
  /** Reembolso recusado (D56): cada passo, na hora dele. */
  retryRefund: boolean;
  requestPix: boolean;
  decidePix: boolean;
  payPix: boolean;
  /** Compra contestada no banco (D56). */
  defendDispute: boolean;
  acceptDispute: boolean;
  concludeDispute: boolean;
  /** O que a conferência com o Stripe achou (D56). */
  cancelPurchase: boolean;
  keepPurchase: boolean;
  /** A compra continua valendo, e a parte do parceiro sai por Pix (D57). */
  payPartner: boolean;
  returnPayment: boolean;
}

/** Ninguém pediu ajuda e não há com quem falar: quem abre é a equipe ou o sistema. */
const NO_REQUESTER: ReadonlySet<CaseTopic> = new Set([
  'app_failure',
  'refund_rejected',
  'partner_pix',
  'refund_outside_app',
  'payment_unmatched',
  'stripe_events',
  'stripe_fees',
]);

const RETRYABLE: ReadonlySet<string> = new Set(['retry', 'awaiting_key', 'key_received']);

/** O que a pessoa pode fazer agora neste caso. É só a tela: o servidor confere tudo de novo (§7.3). */
export function caseActionsOf(
  supportCase: CaseDetail,
  permissions: ReadonlySet<string>,
  now: Date = new Date()
): CaseActions {
  const mine = supportCase.mine && supportCase.state !== 'resolved';
  const can = (permission: string) => mine && permissions.has(permission);
  const incident = supportCase.topic === 'app_failure';
  const recovery = supportCase.refundRecovery;
  const { dispute, outsideRefund } = supportCase;
  const decidesOutside = mine && (outsideRefund?.canDecide ?? false);
  // O repasse recusado só tem com quem falar quando a correção é do parceiro (D57).
  const internal =
    NO_REQUESTER.has(supportCase.topic) ||
    (supportCase.topic === 'payout_refused' && !supportCase.requester);
  /** Só o pedido de ajuda de alguém pode terminar em devolução do ingresso ou do valor. */
  const helpRequest = !internal && !dispute && supportCase.subject.type !== 'payment_account';
  const defensible =
    dispute?.status === 'open' &&
    !dispute.defense &&
    !dispute.accepted &&
    dispute.responseDueAt !== null &&
    dispute.responseDueAt > now.toISOString();
  // Sem resposta do Stripe a tela não trava: o servidor confere antes de mexer no dinheiro.
  const undisputed = recovery?.checks?.notDisputed ?? true;
  const toPartner = recovery?.recipient === 'partner';
  const payable =
    undisputed &&
    (recovery?.checks?.returnedToBalance ?? true) &&
    // Na parte do parceiro, o pedido novo já sai com o valor atual do repasse.
    (toPartner || (recovery?.checks?.noOtherRefund ?? true));
  const request = supportCase.returnRequest;
  const asking = request?.status === 'asked' || request?.status === 'answered';
  const purchase = supportCase.purchase;
  return {
    claim: supportCase.canClaim,
    reply: can('case.reply') && !internal,
    fix: can('incident.manage') && incident,
    reopen:
      supportCase.state === 'resolved' &&
      permissions.has('case.reopen') &&
      supportCase.reopenUntil !== null &&
      supportCase.reopenUntil > now.toISOString(),
    forward: mine && supportCase.forwardTo.length > 0,
    release: mine,
    askReturn:
      can('case.requestInfo') &&
      helpRequest &&
      !asking &&
      request?.status !== 'expired' &&
      (purchase?.transferred.length ?? 0) > 0,
    manualReturn:
      can('ticket.returnManually') &&
      (request?.status === 'answered' || request?.status === 'expired'),
    incident: can('case.decide') && helpRequest && supportCase.incidentId === null,
    refund: can('refund.decide') && helpRequest && (purchase?.totalMinor ?? 0) > 0,
    retryRefund:
      can('refund.retry') && undisputed && !toPartner && RETRYABLE.has(recovery?.status ?? ''),
    requestPix: can('refund.retry') && payable && recovery?.status === 'key_received',
    decidePix: can('money.approve') && recovery?.status === 'approval_pending',
    payPix: can('refund.retry') && recovery?.status === 'approved',
    defendDispute: can('dispute.evidence') && defensible,
    acceptDispute: can('dispute.evidence') && defensible && !dispute.inquiry,
    concludeDispute: mine && dispute?.status === 'deciding' && dispute.coverLimitMinor !== 0,
    cancelPurchase: decidesOutside && outsideRefund?.cancelBlock === null,
    keepPurchase: decidesOutside && outsideRefund?.keepBlock === null,
    payPartner: decidesOutside && outsideRefund?.partnerPix?.block === null,
    returnPayment: can('refund.retry') && supportCase.topic === 'payment_unmatched',
  };
}
