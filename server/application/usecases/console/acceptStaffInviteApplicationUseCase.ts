import { acceptStaffInviteUseCase } from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/** Primeiro acesso pelo link: a conta nasce do convite e a Auditoria registra quem aceitou. */
export async function acceptStaffInviteApplicationUseCase(input: {
  token: string;
  displayName: string;
}): Promise<{ signInToken: string }> {
  const accepted = await acceptStaffInviteUseCase(input);
  await recordConsoleAudit({
    actor: accepted.member,
    action: 'staff.invite.accept',
    target: { type: 'staffInvite', id: accepted.invite.id },
  });
  if (accepted.grant.status === 'active') {
    await recordConsoleAudit({
      actor: accepted.member,
      action: 'staff.grant.activate',
      target: { type: 'staffGrant', id: accepted.grant.id },
      reason: accepted.grant.reason,
    });
  }
  return { signInToken: accepted.signInToken };
}
