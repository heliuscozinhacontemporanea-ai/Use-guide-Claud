import { getStaffConsoleApi } from '../../factory';
import type { StaffGrantFilter, StaffGrantView } from '../../types/staffConsole';

/** EQ3, EQ9: concessões por situação, por pessoa ou por grupo (um filtro por vez). */
export function listStaffGrantsUseCase(filter: StaffGrantFilter): Promise<StaffGrantView[]> {
  return getStaffConsoleApi().listGrants(filter);
}
