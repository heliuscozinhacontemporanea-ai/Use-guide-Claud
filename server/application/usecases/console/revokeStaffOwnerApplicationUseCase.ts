import {
  type GrantRevocationReason,
  revokeStaffOwnerUseCase,
  STAFF_SYSTEM_UID,
  type StaffMember,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/** O script que tira o papel de Responsável deixa a ação e o motivo na Auditoria (AGENTS.md §7.10). */
export async function revokeStaffOwnerApplicationUseCase(input: {
  workEmail: string;
  reason: GrantRevocationReason;
}): Promise<{ member: StaffMember; groups: number }> {
  const result = await revokeStaffOwnerUseCase({ workEmail: input.workEmail });
  await recordConsoleAudit({
    actor: STAFF_SYSTEM_UID,
    action: 'staff.owner.revoke',
    target: { type: 'staffMember', id: result.member.uid },
    reason: input.reason,
  });
  return result;
}
