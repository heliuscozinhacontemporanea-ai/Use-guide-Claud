import {
  createStaffInviteUseCase,
  type IssuedStaffInvite,
  type StaffActor,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/** Convite para um grupo (EQ10), registrado na Auditoria. */
export async function inviteStaffMemberApplicationUseCase(
  actor: StaffActor,
  input: { workEmail: string; groupId: string; endsOn?: string; note?: string }
): Promise<IssuedStaffInvite> {
  const issued = await createStaffInviteUseCase(actor, input);
  await recordConsoleAudit({
    actor: actor.member,
    action: 'staff.invite.create',
    target: { type: 'staffInvite', id: issued.invite.id },
    reason: 'newMember',
    note: input.note,
  });
  return issued;
}
