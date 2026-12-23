import { getCaseService } from '../factory';

/** Exclusão de conta (§7.5): apaga a conversa da pessoa e mantém o caso sem ela. */
export function eraseCasePersonUseCase(uid: string) {
  return getCaseService().erasePerson(uid);
}
