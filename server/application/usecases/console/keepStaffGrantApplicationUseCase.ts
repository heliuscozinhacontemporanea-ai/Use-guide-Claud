import { keepStaffGrantUseCase, type StaffActor, type StaffGrant } from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/** "Manter" na revisão trimestral (EQ11); a Auditoria registra uma vez, com o motivo da revisão. */
export async function keepStaffGrantApplicationUseCase(
  actor: StaffActor,
  grantId: string
): Promise<StaffGrant> {
  const { grant, changed } = await keepStaffGrantUseCase(actor, grantId);
  if (changed) {
    await recordConsoleAudit({
      actor: actor.member,
      action: 'staff.grant.keep',
      target: { type: 'staffGrant', id: grant.id },
      reason: 'stillNeeded',
    });
  }
  return grant;
}
