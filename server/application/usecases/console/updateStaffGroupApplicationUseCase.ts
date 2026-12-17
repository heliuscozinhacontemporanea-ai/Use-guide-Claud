import {
  type StaffActor,
  type StaffGroup,
  type StaffGroupPatch,
  updateStaffGroupUseCase,
} from '../../../domain/staff';
import { groupOwnerTarget, recordConsoleAudit } from './consoleAudit';

/**
 * Editar o grupo (EQ5c) e escolher quem cuida (EQ5b). O formulário manda todos os campos; a Auditoria
 * registra a troca de dono e a edição só quando cada uma mudou de fato.
 */
export async function updateStaffGroupApplicationUseCase(
  actor: StaffActor,
  groupId: string,
  patch: StaffGroupPatch
): Promise<StaffGroup> {
  const { group, ownerChanged, detailsChanged } = await updateStaffGroupUseCase(
    actor,
    groupId,
    patch
  );
  if (ownerChanged) {
    await recordConsoleAudit({
      actor: actor.member,
      action: 'staff.group.owner',
      target: groupOwnerTarget(group.id, group.ownerUid),
    });
  }
  if (detailsChanged) {
    await recordConsoleAudit({
      actor: actor.member,
      action: 'staff.group.update',
      target: { type: 'staffGroup', id: group.id },
    });
  }
  return group;
}
