import { getStaffGrantService } from '../factory';
import type { StaffActor, StaffGrant, StaffGrantStatus } from '../types/staffTypes';

/** Concessões com a situação de agora e se quem pergunta pode decidir cada proposta. */
export async function listStaffGrantsUseCase(
  actor: StaffActor,
  query: { status?: StaffGrantStatus; uid?: string; groupId?: string }
): Promise<Array<StaffGrant & { canDecide: boolean }>> {
  const service = getStaffGrantService();
  const grants = await service.list(actor, query);
  return grants.map((grant) => ({ ...grant, canDecide: service.canDecide(actor, grant) }));
}
