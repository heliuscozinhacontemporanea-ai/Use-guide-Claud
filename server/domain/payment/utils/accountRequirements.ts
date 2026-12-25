import type { PaymentAccountDueKind, PaymentAccountRecord } from '../types/paymentAccount';

const DAY_MS = 86_400_000;

/** O que falta enviar, sem repetir: o Stripe lista o vencido também entre os atuais. */
export function dueRequirements(
  record: Pick<PaymentAccountRecord, 'requirementsCurrentlyDue' | 'requirementsPastDue'>
): string[] {
  return [...new Set([...record.requirementsCurrentlyDue, ...record.requirementsPastDue])];
}

function kindOf(requirement: string): PaymentAccountDueKind {
  if (requirement === 'external_account') return 'bank_account';
  // `company.verification.document`, `representative.proof_of_liveness`, `person_….verification.document`.
  if (!/document|proof_of_liveness/.test(requirement)) return 'details';
  return requirement.startsWith('company.') ? 'company_document' : 'person_document';
}

export function requirementsDueKind(requirements: string[]): PaymentAccountDueKind | null {
  const kinds = [...new Set(requirements.map(kindOf))];
  return kinds.length > 1 ? 'details' : (kinds[0] ?? null);
}

/**
 * O Stripe para a conta numa hora qualquer do dia do prazo. A tela diz só o dia: mostra o último que ainda
 * cabe inteiro, e hoje quando faltam menos de 24 horas. `null` sem prazo ou com ele vencido.
 */
export function sendByOf(deadline: string | null, now: Date): string | null {
  if (!deadline) return null;
  const end = Date.parse(deadline);
  if (end <= now.getTime()) return null;
  return new Date(Math.max(end - DAY_MS, now.getTime())).toISOString();
}
