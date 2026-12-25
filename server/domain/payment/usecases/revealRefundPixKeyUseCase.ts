import { refundPixPaymentService } from '../factory';

/** Só depois da aprovação; quem chama confere a pessoa e grava a leitura na Auditoria (AGENTS.md §7.6). */
export function revealRefundPixKeyUseCase(recoveryId: string) {
  return refundPixPaymentService.revealKey(recoveryId);
}
