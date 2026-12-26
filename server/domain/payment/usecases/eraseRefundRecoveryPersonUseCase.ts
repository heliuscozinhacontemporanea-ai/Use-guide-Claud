import { refundRecoveryService } from '../factory';

/** Exclusão de conta (AGENTS.md §7.5). */
export function eraseRefundRecoveryPersonUseCase(recipientUid: string): Promise<number> {
  return refundRecoveryService.erasePerson(recipientUid);
}
