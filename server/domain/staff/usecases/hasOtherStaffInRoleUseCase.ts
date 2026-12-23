import { getStaffActorService } from '../factory';
import type { StaffRoleId } from '../types/staffRoles';

/** Existe outra pessoa ativa com o papel, além das indicadas? (segunda pessoa, §7.11) */
export function hasOtherStaffInRoleUseCase(
  roleId: StaffRoleId,
  exceptUids: readonly string[]
): Promise<boolean> {
  return getStaffActorService().hasOtherInRole(roleId, exceptUids);
}
