import { bootstrapStaffOwnerUseCase, type StaffMember } from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/** O script que dá o papel de Responsável deixa a ação na Auditoria (AGENTS.md §7.10). */
export async function bootstrapStaffOwnerApplicationUseCase(input: {
  workEmail: string;
  displayName: string;
}): Promise<StaffMember> {
  const member = await bootstrapStaffOwnerUseCase(input);
  await recordConsoleAudit({
    actor: member,
    action: 'staff.owner.bootstrap',
    target: { type: 'staffMember', id: member.uid },
  });
  return member;
}
