import {
  type GrantProposalReason,
  proposeStaffGrantUseCase,
  type StaffActor,
  type StaffGrant,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/** Proposta de papel (EQ5); camada 1 vale na hora e a Auditoria registra as duas coisas. */
export async function proposeStaffGrantApplicationUseCase(
  actor: StaffActor,
  input: {
    uid: string;
    groupId: string;
    reason: GrantProposalReason;
    endsOn?: string;
    note?: string;
  }
): Promise<StaffGrant> {
  const grant = await proposeStaffGrantUseCase(actor, input);
  await recordConsoleAudit({
    actor: actor.member,
    action: grant.status === 'active' ? 'staff.grant.activate' : 'staff.grant.propose',
    target: { type: 'staffGrant', id: grant.id },
    reason: input.reason,
    note: input.note,
  });
  return grant;
}
