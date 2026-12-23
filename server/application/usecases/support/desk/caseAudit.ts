import type { AuditFlag } from '../../../../domain/audit';
import type { SupportCase } from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { recordConsoleAudit } from '../../console/consoleAudit';

/** O caso na Auditoria: o protocolo é o alvo, e nada do que a pessoa escreveu entra (§7.5). */
export async function recordCaseAudit(
  actor: StaffActor,
  action: string,
  supportCase: SupportCase,
  input: { reason?: string; note?: string; flags?: AuditFlag[]; retention?: 'read' } = {}
): Promise<void> {
  await recordConsoleAudit({
    actor: actor.member,
    action,
    area: supportCase.queue === 'ops' ? 'ops' : 'support',
    target: { type: 'case', id: supportCase.code },
    ...input,
  });
}
