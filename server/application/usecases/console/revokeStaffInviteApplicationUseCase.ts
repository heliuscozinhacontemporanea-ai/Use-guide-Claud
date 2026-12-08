import {
  type InviteRevocationReason,
  revokeStaffInviteUseCase,
  type StaffActor,
  type StaffInvite,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

export async function revokeStaffInviteApplicationUseCase(
  actor: StaffActor,
  inviteId: string,
  input: { reason: InviteRevocationReason; note?: string }
): Promise<StaffInvite> {
  const invite = await revokeStaffInviteUseCase(actor, inviteId);
  await recordConsoleAudit({
    actor: actor.member,
    action: 'staff.invite.revoke',
    target: { type: 'staffInvite', id: invite.id },
    reason: input.reason,
    note: input.note,
  });
  return invite;
}
