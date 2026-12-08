import { revokeOwnStaffSessionsUseCase, type StaffActor } from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

export async function revokeOwnStaffSessionsApplicationUseCase(actor: StaffActor): Promise<void> {
  await revokeOwnStaffSessionsUseCase(actor);
  await recordConsoleAudit({
    actor: actor.member,
    action: 'staff.sessions.revoke',
    target: { type: 'staffMember', id: actor.member.uid },
  });
}
