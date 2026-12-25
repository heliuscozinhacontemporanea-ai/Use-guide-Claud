import { getCaseRecoveryService } from '../factory';

export function recordCasePixKeyReceivedUseCase(id: string) {
  return getCaseRecoveryService().keyReceived(id);
}
