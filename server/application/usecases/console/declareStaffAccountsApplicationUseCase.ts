import {
  declareStaffAccountsUseCase,
  type StaffActor,
  type StaffMember,
} from '../../../domain/staff';
import { resolveUsernameOwnerUseCase } from '../../../domain/users';
import { recordConsoleAudit } from './consoleAudit';

/**
 * Declaração das contas do app que são da pessoa (EN4, §7.11), pelo @. Guarda só os uids; o console não
 * entrega casos nem abre fichas ligados a elas.
 */
export async function declareStaffAccountsApplicationUseCase(
  actor: StaffActor,
  usernames: readonly string[]
): Promise<StaffMember> {
  const owners = await Promise.all(usernames.map((name) => resolveUsernameOwnerUseCase(name)));
  const member = await declareStaffAccountsUseCase(
    actor,
    owners.map((owner) => owner.uid)
  );
  await recordConsoleAudit({
    actor: member,
    action: 'staff.declarations.update',
    target: { type: 'staffMember', id: member.uid },
  });
  if (actor.member.status === 'onboarding' && member.status === 'active') {
    await recordConsoleAudit({
      actor: member,
      action: 'staff.member.activate',
      target: { type: 'staffMember', id: member.uid },
    });
  }
  return member;
}
