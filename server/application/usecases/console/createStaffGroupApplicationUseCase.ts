import {
  createStaffGroupUseCase,
  type StaffActor,
  type StaffGroup,
  type StaffGroupInput,
} from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';

export async function createStaffGroupApplicationUseCase(
  actor: StaffActor,
  input: StaffGroupInput
): Promise<StaffGroup> {
  const group = await createStaffGroupUseCase(actor, input);
  await recordConsoleAudit({
    actor: actor.member,
    action: 'staff.group.create',
    target: { type: 'staffGroup', id: group.id },
  });
  return group;
}
