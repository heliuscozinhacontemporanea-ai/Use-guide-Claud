import {
  type GrantRevocationReason,
  revokeStaffGrantUseCase,
  type StaffActor,
  type StaffGrant,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

export async function revokeStaffGrantApplicationUseCase(
  actor: StaffActor,
  grantId: string,
  input: { reason: GrantRevocationReason; note?: string }
): Promise<StaffGrant> {
  const grant = await revokeStaffGrantUseCase(actor, grantId);
  await recordConsoleAudit({
    actor: actor.member,
    action: 'staff.grant.revoke',
    target: { type: 'staffGrant', id: grant.id },
    reason: input.reason,
    note: input.note,
  });
  return grant;
}
