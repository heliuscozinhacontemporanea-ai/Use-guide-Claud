import { getStaffGrantService } from '../factory';
import type { StaffActor, StaffGrant } from '../types/staffTypes';

/** Põe a pessoa no grupo: camada 1 na hora, as outras com aprovação (regra 8). */
export function proposeStaffGrantUseCase(
  actor: StaffActor,
  input: { uid: string; groupId: string; reason: string; endsOn?: string }
): Promise<StaffGrant> {
  return getStaffGrantService().propose(actor, input);
}
