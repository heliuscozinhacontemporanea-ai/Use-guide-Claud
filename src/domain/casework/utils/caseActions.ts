import type { CaseDetail } from '../types/casework';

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
}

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
  /** Nestes dois não há pedido de ajuda: quem abre é a equipe ou o sistema. */
  const internal = incident || supportCase.topic === 'refund_rejected';
  // Sem resposta do Stripe a tela não trava: o servidor confere antes de mexer no dinheiro.
  const undisputed = recovery?.checks?.notDisputed ?? true;
  const payable =
    undisputed &&
    (recovery?.checks?.returnedToBalance ?? true) &&
    (recovery?.checks?.noOtherRefund ?? true);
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
      !internal &&
      !asking &&
      request?.status !== 'expired' &&
      (purchase?.transferred.length ?? 0) > 0,
    manualReturn:
      can('ticket.returnManually') &&
      (request?.status === 'answered' || request?.status === 'expired'),
    incident: can('case.decide') && !internal && supportCase.incidentId === null,
    refund: can('refund.decide') && !internal && (purchase?.totalMinor ?? 0) > 0,
    retryRefund: can('refund.retry') && undisputed && RETRYABLE.has(recovery?.status ?? ''),
    requestPix: can('refund.retry') && payable && recovery?.status === 'key_received',
    decidePix: can('money.approve') && recovery?.status === 'approval_pending',
    payPix: can('refund.retry') && recovery?.status === 'approved',
  };
}
