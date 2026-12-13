import { closeEndedStaffGrantsUseCase, STAFF_SYSTEM_UID } from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

/**
 * Job diário (D45): grava o fim das concessões que deixaram de valer. A que ninguém manteve na revisão
 * vai para a Auditoria em nome do Use Guide (regra 5); o "Até" do acesso temporário foi escolhido na
 * proposta, que já está nela.
 */
export async function closeEndedStaffGrantsApplicationUseCase(): Promise<{
  closed: number;
  notReviewed: number;
}> {
  const closed = await closeEndedStaffGrantsUseCase();
  const lapsed = closed.filter((item) => item.cause === 'notReviewed');
  for (const { grant } of lapsed) {
    await recordConsoleAudit({
      actor: STAFF_SYSTEM_UID,
      action: 'staff.grant.lapse',
      target: { type: 'staffGrant', id: grant.id },
      reason: 'notReviewed',
    });
  }
  return { closed: closed.length, notReviewed: lapsed.length };
}
