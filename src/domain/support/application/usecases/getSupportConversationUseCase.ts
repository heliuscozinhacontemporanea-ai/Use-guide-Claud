import { getSupportCaseApi } from '../../factory';
import type { SupportConversation } from '../../types/supportCase';

/** A conversa de um atendimento da própria pessoa. */
export function getSupportConversationUseCase(id: string): Promise<SupportConversation> {
  return getSupportCaseApi().conversation(id);
}
