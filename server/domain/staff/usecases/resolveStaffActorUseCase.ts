import { getStaffActorService } from '../factory';
import type { StaffPermission } from '../types/staffPermissions';
import type { StaffSessionClaims, StaffStage } from '../types/staffSession';
import type { StaffActor } from '../types/staffTypes';

/** Quem está agindo no console, se a fase do acesso e a permissão da rota batem (`requireStaff`). */
export function resolveStaffActorUseCase(
  claims: StaffSessionClaims,
  requirement: StaffStage | StaffPermission
): Promise<StaffActor> {
  return getStaffActorService().resolve(claims, requirement);
}
