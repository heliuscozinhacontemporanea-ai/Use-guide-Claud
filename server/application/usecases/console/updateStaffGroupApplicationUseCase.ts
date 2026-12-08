import {
  type StaffActor,
  type StaffGroup,
  type StaffGroupPatch,
  updateStaffGroupUseCase,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

export async function updateStaffGroupApplicationUseCase(
  actor: StaffActor,
  groupId: string,
  patch: StaffGroupPatch
): Promise<StaffGroup> {
  const group = await updateStaffGroupUseCase(actor, groupId, patch);
  await recordConsoleAudit({
    actor: actor.member,
    action: patch.ownerUid !== undefined ? 'staff.group.owner' : 'staff.group.update',
    target: { type: 'staffGroup', id: group.id },
  });
  return group;
}
