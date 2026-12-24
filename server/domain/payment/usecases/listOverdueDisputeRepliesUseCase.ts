import { disputeService } from '../factory';

/** Perdidas sem prova de uso em que o prazo do parceiro acabou. */
export function listOverdueDisputeRepliesUseCase(limit = 100) {
  return disputeService.listOverdueReplies(limit);
}
