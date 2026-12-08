import { type AuditFlag, recordAuditEntryUseCase } from '../../../domain/audit';
import type { StaffMember } from '../../../domain/staff';
import { currentLogContext } from '../../../infrastructure/logging/structuredLog';

export interface ConsoleAuditInput {
  actor: StaffMember;
  /** Código estável, ex.: `staff.grant.approve`. */
  action: string;
  target: { type: 'staffMember' | 'staffInvite' | 'staffGroup' | 'staffGrant'; id: string };
  reason?: string;
  note?: string;
  flags?: AuditFlag[];
}

/**
 * Registro da ação na Auditoria, área Acesso (fase 0 da D44), depois da ação. Se a gravação falhar, a
 * ação continua valendo e o erro vai para o Error Reporting.
 */
export async function recordConsoleAudit(input: ConsoleAuditInput): Promise<void> {
  const { actor } = input;
  try {
    await recordAuditEntryUseCase({
      actor: {
        uid: actor.uid,
        isOwner: actor.isOwner,
        roleIds: [...new Set(actor.grants.map((grant) => grant.roleId))],
        orgId: actor.orgId,
      },
      action: input.action,
      area: 'access',
      target: input.target,
      ...(input.reason ? { reason: input.reason } : {}),
      ...(input.note ? { note: input.note } : {}),
      ...(input.flags?.length ? { flags: input.flags } : {}),
      ...(currentLogContext()?.requestId ? { requestId: currentLogContext()?.requestId } : {}),
      retention: 'decision',
    });
  } catch (error) {
    console.error(
      { domain: 'console', operation: 'audit.record' },
      `Auditoria não gravada: ${input.action}`,
      error instanceof Error ? error.name : 'unknown'
    );
  }
}
