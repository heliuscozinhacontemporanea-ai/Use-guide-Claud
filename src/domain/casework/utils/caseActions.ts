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
}

/** O que a pessoa pode fazer agora neste caso. É só a tela: o servidor confere tudo de novo (§7.3). */
export function caseActionsOf(
  supportCase: CaseDetail,
  permissions: ReadonlySet<string>,
  now: Date = new Date()
): CaseActions {
  const mine = supportCase.mine && supportCase.state !== 'resolved';
  const can = (permission: string) => mine && permissions.has(permission);
  const incident = supportCase.topic === 'app_failure';
  const request = supportCase.returnRequest;
  const asking = request?.status === 'asked' || request?.status === 'answered';
  const purchase = supportCase.purchase;
  return {
    claim: supportCase.canClaim,
    reply: can('case.reply') && !incident,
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
      !incident &&
      !asking &&
      request?.status !== 'expired' &&
      (purchase?.transferred.length ?? 0) > 0,
    manualReturn:
      can('ticket.returnManually') &&
      (request?.status === 'answered' || request?.status === 'expired'),
    incident: can('case.decide') && !incident && supportCase.incidentId === null,
    refund: can('refund.decide') && !incident && (purchase?.totalMinor ?? 0) > 0,
  };
}
