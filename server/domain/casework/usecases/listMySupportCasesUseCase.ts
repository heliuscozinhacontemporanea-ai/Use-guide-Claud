import { getCaseService } from '../factory';

export function listMySupportCasesUseCase(uid: string) {
  return getCaseService().listMine(uid);
}
