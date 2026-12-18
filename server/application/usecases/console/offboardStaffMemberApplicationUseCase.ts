import {
  type GroupOwnerChoices,
  type OffboardingReason,
  offboardStaffMemberUseCase,
  type StaffActor,
  type StaffMember,
} from '../../../domain/staff';
import { recordConsoleAudit, recordGroupHandover } from './consoleAudit';

/**
 * Desligamento (EQ3b): motivo de lista fechada e nota opcional, só na Auditoria. Os grupos da pessoa
 * passam para quem foi escolhido, e cada troca fica na Auditoria com o motivo do desligamento (D46).
 */
export async function offboardStaffMemberApplicationUseCase(
  actor: StaffActor,
  uid: string,
  input: { reason: OffboardingReason; note?: string; newOwners: GroupOwnerChoices }
): Promise<StaffMember> {
  const { member, handedOver } = await offboardStaffMemberUseCase(actor, uid, input.newOwners);
  await recordGroupHandover({
    actor: actor.member,
    handedOver,
    reason: input.reason,
    flag: 'onOffboard',
  });
  await recordConsoleAudit({
    actor: actor.member,
    action: 'staff.member.offboard',
    target: { type: 'staffMember', id: uid },
    reason: input.reason,
    note: input.note,
  });
  return member;
}
