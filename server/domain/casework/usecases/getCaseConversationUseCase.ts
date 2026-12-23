import { getCaseService } from '../factory';

export function getCaseConversationUseCase(id: string, uid: string) {
  return getCaseService().conversation(id, uid);
}
