import { getStaffConsoleApi } from '../../factory';
import type { StaffHandoverSubject, StaffHandoverView } from '../../types/staffConsole';

/** Grupos que precisam de dono novo e quem pode passar a cuidar (EQ3b, EQ3c, EQ11b, EQ5b; D46). */
export function getStaffGroupOwnersUseCase(
  subject: StaffHandoverSubject
): Promise<StaffHandoverView> {
  return getStaffConsoleApi().getGroupOwners(subject);
}
