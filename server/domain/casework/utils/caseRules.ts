import { addBusinessDays } from '../../../shared/kernel/businessDay';
import { CaseworkError } from '../errors/caseworkError';
import type { CaseAgent } from '../types/caseAgent';
import {
  type CaseQueue,
  FIRST_REPLY_HOURS,
  REOPEN_DAYS,
  type ReturnRequestHours,
  type SupportCase,
} from '../types/supportCase';

const HOUR_MS = 3_600_000;
const REFUND_RECOVERY_BUSINESS_DAYS = 2;
const RETURN_MARGIN_MS = HOUR_MS;
const RETURN_LAST_MINUTE_MS = 30 * 60_000;

/** Primeira resposta em 24 h, ou até o início do serviço, se ele vier antes. */
export function firstReplyDueAt(now: Date, startsAt: string | null): string {
  const limit = now.getTime() + FIRST_REPLY_HOURS * HOUR_MS;
  const start = startsAt ? Date.parse(startsAt) : Number.NaN;
  return new Date(start > now.getTime() ? Math.min(limit, start) : limit).toISOString();
}

/**
 * Dinheiro parado à espera da equipe: 2 dias úteis, o prazo que o comprador vê ao informar a chave Pix
 * (D56).
 */
export function refundRecoveryDueAt(now: Date): string {
  return addBusinessDays(now, REFUND_RECOVERY_BUSINESS_DAYS).toISOString();
}

/**
 * Prazo de quem recebeu o ingresso: o escolhido, mas até 1 h antes do início, para dar tempo da devolução
 * pela equipe. Faltando menos que isso, 30 minutos; com o evento começado, não há mais o que devolver.
 */
export function returnDueAt(now: Date, hours: ReturnRequestHours, startsAt: string | null): string {
  const nowMs = now.getTime();
  const wanted = nowMs + hours * HOUR_MS;
  if (!startsAt) return new Date(wanted).toISOString();
  const start = Date.parse(startsAt);
  if (start <= nowMs) {
    throw new CaseworkError(
      'RETURN_TOO_LATE',
      'O evento já começou: não há como pedir a devolução.'
    );
  }
  const limit = Math.max(start - RETURN_MARGIN_MS, Math.min(nowMs + RETURN_LAST_MINUTE_MS, start));
  return new Date(Math.min(wanted, limit)).toISOString();
}

export function reopenUntil(now: Date): string {
  return new Date(now.getTime() + REOPEN_DAYS * 24 * HOUR_MS).toISOString();
}

/** Conta que a própria pessoa da equipe declarou bloqueia o caso para ela (§7.11). */
export function hasConflict(current: SupportCase, agent: CaseAgent): boolean {
  return agent.declaredUids.some((uid) => current.relatedUids.includes(uid));
}

/** Quem está com o caso continua vendo depois de uma mudança de papel; o resto depende da fila. */
function reaches(current: SupportCase, agent: CaseAgent): boolean {
  return (
    current.assigneeUid === agent.uid ||
    agent.queues.includes(current.queue) ||
    agent.readQueues.includes(current.queue)
  );
}

export function canSee(current: SupportCase, agent: CaseAgent): boolean {
  return !hasConflict(current, agent) && reaches(current, agent);
}

export function assertCanSee(current: SupportCase, agent: CaseAgent): void {
  if (hasConflict(current, agent)) {
    throw new CaseworkError('CONFLICT_OF_INTEREST', 'Este caso é ligado a uma conta sua.');
  }
  if (!reaches(current, agent)) {
    throw new CaseworkError('CASE_FORBIDDEN', 'Este caso está em outra fila.');
  }
}

/** Agir pede o caso assumido: duas pessoas não respondem ao mesmo tempo. */
export function assertHolds(current: SupportCase, agent: CaseAgent): void {
  assertCanSee(current, agent);
  if (current.state === 'resolved') {
    throw new CaseworkError('CASE_RESOLVED', 'Este caso já foi resolvido.');
  }
  if (current.assigneeUid !== agent.uid) {
    throw new CaseworkError('CASE_NOT_YOURS', 'Assuma o caso antes de agir.');
  }
}

/** De volta para quem estava com o caso ou, sem ninguém, para a fila. */
export function backToWork(current: SupportCase): Pick<SupportCase, 'state' | 'waitingFor'> {
  return { state: current.assigneeUid ? 'claimed' : 'queued', waitingFor: null };
}

/**
 * Reembolso recusado muda de fila só pelos passos do pagamento (D56): passar adiante deixaria a aprovação sem
 * quem decide.
 */
export function movesByStep(supportCase: SupportCase): boolean {
  return supportCase.linked?.type === 'refund_recovery';
}

/**
 * Filas que o próprio caso abre, além das do papel: a de onde ele veio e, com devolução contestada, a do
 * Líder do atendimento, que é quem devolve pela equipe (D54, decisão 4).
 */
export function caseForwardQueues(supportCase: SupportCase): CaseQueue[] {
  const status = supportCase.returnRequest?.status;
  return [
    ...(supportCase.previousQueue ? [supportCase.previousQueue] : []),
    ...(status === 'answered' || status === 'expired' ? (['supportLead'] as const) : []),
  ];
}
