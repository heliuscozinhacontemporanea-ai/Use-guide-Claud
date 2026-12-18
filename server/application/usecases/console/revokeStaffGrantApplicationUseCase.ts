import {
  type GrantRevocationReason,
  type GroupOwnerChoices,
  revokeStaffGrantUseCase,
  type StaffActor,
  type StaffGrant,
} from '../../../domain/staff';
import { recordConsoleAudit, recordGroupHandover } from './consoleAudit';

/**
 * Encerrar papel (EQ3c) ou tirar na revisão (EQ11b). Quando era o papel que deixava a pessoa cuidar de
 * grupos, cada troca de dono fica na Auditoria com o motivo e a marca da tela (D46).
 */
export async function revokeStaffGrantApplicationUseCase(
  actor: StaffActor,
  grantId: string,
  input: {
    reason: GrantRevocationReason;
    note?: string;
    newOwners: GroupOwnerChoices;
    inReview?: boolean;
  }
): Promise<StaffGrant> {
  const { grant, handedOver } = await revokeStaffGrantUseCase(actor, grantId, input.newOwners);
  await recordGroupHandover({
    actor: actor.member,
    handedOver,
    reason: input.reason,
    flag: input.inReview ? 'onReviewRemove' : 'onRoleEnd',
  });
  await recordConsoleAudit({
    actor: actor.member,
    action: 'staff.grant.revoke',
    target: { type: 'staffGrant', id: grant.id },
    reason: input.reason,
    note: input.note,
  });
  return grant;
}
