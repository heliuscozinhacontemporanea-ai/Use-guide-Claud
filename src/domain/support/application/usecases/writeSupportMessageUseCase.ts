import { getSupportCaseApi } from '../../factory';
import type { SupportConversation } from '../../types/supportCase';

/** Escreve na conversa; num atendimento resolvido há até 7 dias, ele reabre. */
export function writeSupportMessageUseCase(
  id: string,
  message: string
): Promise<SupportConversation> {
  return getSupportCaseApi().write(id, message);
}
