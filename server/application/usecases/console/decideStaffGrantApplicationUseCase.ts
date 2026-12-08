import {
  decideStaffGrantUseCase,
  type GrantApprovalReason,
  type GrantRejectionReason,
  type StaffActor,
  type StaffGrant,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

export type StaffGrantDecisionInput =
  | { approve: true; reason: GrantApprovalReason; note?: string }
  | { approve: false; reason: GrantRejectionReason; note?: string };

/** Aprovação de uma pessoa só fica marcada na Auditoria (§7.11). */
export async function decideStaffGrantApplicationUseCase(
  actor: StaffActor,
  grantId: string,
  input: StaffGrantDecisionInput
): Promise<StaffGrant> {
  const { grant, selfApproved } = await decideStaffGrantUseCase(actor, grantId, input.approve);
  await recordConsoleAudit({
    actor: actor.member,
    action: input.approve ? 'staff.grant.approve' : 'staff.grant.reject',
    target: { type: 'staffGrant', id: grant.id },
    reason: input.reason,
    note: input.note,
    flags: selfApproved ? ['noSecondPerson', 'stepUp'] : undefined,
  });
  return grant;
}
