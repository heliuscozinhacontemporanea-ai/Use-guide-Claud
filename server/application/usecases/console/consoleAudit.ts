import { type AuditFlag, recordAuditEntryUseCase } from '../../../domain/audit';
import { STAFF_SYSTEM_UID, type StaffMember, USE_GUIDE_ORG_ID } from '../../../domain/staff';
import { currentRequestOrigin } from '../../../infrastructure/http/requestOrigin';
import { currentLogContext } from '../../../infrastructure/logging/structuredLog';

export interface ConsoleAuditInput {
  /** `system`: ação automática do console, como o fim da revisão (D45). */
  actor: StaffMember | typeof STAFF_SYSTEM_UID;
  /** Código estável, ex.: `staff.grant.approve`. */
  action: string;
  target: { type: 'staffMember' | 'staffInvite' | 'staffGroup' | 'staffGrant'; id: string };
  reason?: string;
  note?: string;
  flags?: AuditFlag[];
}

/**
 * Registro da ação na Auditoria, área Acesso (fase 0 da D44), depois da ação, com o de onde da
 * requisição (IP, sessão e aparelho). Se a gravação falhar, a ação continua valendo e o erro vai para o
 * Error Reporting.
 */
export async function recordConsoleAudit(input: ConsoleAuditInput): Promise<void> {
  const actor =
    input.actor === STAFF_SYSTEM_UID
      ? { uid: STAFF_SYSTEM_UID, isOwner: false, roleIds: [], orgId: USE_GUIDE_ORG_ID }
      : {
          uid: input.actor.uid,
          isOwner: input.actor.isOwner,
          roleIds: [...new Set(input.actor.grants.map((grant) => grant.roleId))],
          orgId: input.actor.orgId,
        };
  const requestId = currentLogContext()?.requestId;
  const origin = currentRequestOrigin();
  try {
    await recordAuditEntryUseCase({
      actor,
      action: input.action,
      area: 'access',
      target: input.target,
      ...(input.reason ? { reason: input.reason } : {}),
      ...(input.note ? { note: input.note } : {}),
      ...(input.flags?.length ? { flags: input.flags } : {}),
      ...(requestId ? { requestId } : {}),
      ...(origin ? { origin } : {}),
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
