import { refundRecoveryService } from '../factory';

/** Exclusão de conta (AGENTS.md §7.5). */
export function eraseRefundRecoveryPersonUseCase(buyerUid: string): Promise<number> {
  return refundRecoveryService.erasePerson(buyerUid);
}
