import { getStaffInviteService } from '../factory';
import type { AcceptedStaffInvite } from '../services/staffInviteService';

/** Primeiro acesso pelo link: cria a conta da equipe e devolve o token de entrada. */
export function acceptStaffInviteUseCase(input: {
  token: string;
  displayName: string;
}): Promise<AcceptedStaffInvite> {
  return getStaffInviteService().accept(input);
}
