import type { AuditArea } from '../../../../domain/audit';
import type { SupportCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import {
  type ConsoleAuditInput,
  recordConsoleAudit,
  requireConsoleAudit,
} from '../../console/consoleAudit';

/** Casos que o sistema abre por dinheiro são do Financeiro em qualquer fila: a área acompanha as duas pessoas. */
const MONEY_TOPICS: ReadonlySet<SupportCase['topic']> = new Set([
  'refund_rejected',
  'dispute',
  'deposit_refused',
  'refund_outside_app',
  'payment_unmatched',
  'stripe_fees',
  'payout_refused',
  'partner_pix',
]);

function areaOf({ topic, queue }: SupportCase): AuditArea {
  if (MONEY_TOPICS.has(topic)) return 'finance';
  return queue === 'ops' ? 'ops' : 'support';
}

type CaseAuditDetails = Pick<ConsoleAuditInput, 'reason' | 'note' | 'flags' | 'retention'>;

/** O caso na Auditoria: o protocolo é o alvo, e nada do que a pessoa escreveu entra (§7.5). */
function caseEntry(
  actor: StaffActor,
  action: string,
  supportCase: SupportCase,
  details: CaseAuditDetails
): ConsoleAuditInput {
  return {
    actor: actor.member,
    action,
    area: areaOf(supportCase),
    target: { type: 'case', id: supportCase.code },
    ...details,
  };
}

export function recordCaseAudit(
  actor: StaffActor,
  action: string,
  supportCase: SupportCase,
  details: CaseAuditDetails = {}
): Promise<void> {
  return recordConsoleAudit(caseEntry(actor, action, supportCase, details));
}

/** Antes de abrir dado pessoal: sem o registro, nada aparece (§7.6). */
export function requireCaseAudit(
  actor: StaffActor,
  action: string,
  supportCase: SupportCase,
  details: CaseAuditDetails
): Promise<void> {
  return requireConsoleAudit(caseEntry(actor, action, supportCase, details));
}
