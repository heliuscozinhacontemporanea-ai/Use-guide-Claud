import { STAFF_ROLE_IDS, STAFF_ROLES, type StaffRoleDefinition } from '../types/staffRoles';

/** O catálogo de papéis, definido no código (EQ6, EQ7). */
export function listStaffRolesUseCase(): StaffRoleDefinition[] {
  return STAFF_ROLE_IDS.map((id) => STAFF_ROLES[id]);
}
