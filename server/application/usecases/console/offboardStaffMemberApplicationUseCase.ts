import {
  type OffboardingReason,
  offboardStaffMemberUseCase,
  type StaffActor,
  type StaffMember,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/** Desligamento (EQ3b): motivo de lista fechada e nota opcional, só na Auditoria. */
export async function offboardStaffMemberApplicationUseCase(
  actor: StaffActor,
  uid: string,
  input: { reason: OffboardingReason; note?: string }
): Promise<StaffMember> {
  const member = await offboardStaffMemberUseCase(actor, uid);
  await recordConsoleAudit({
    actor: actor.member,
    action: 'staff.member.offboard',
    target: { type: 'staffMember', id: uid },
    reason: input.reason,
    note: input.note,
  });
  return member;
}
