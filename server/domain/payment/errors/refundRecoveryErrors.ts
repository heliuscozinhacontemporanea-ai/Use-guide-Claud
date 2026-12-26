import type { RefundRecovery, RefundRecoveryStatus } from '../types/refundRecovery';
import { PaymentDomainError } from './paymentDomainError';

export function recoveryNotFound(): PaymentDomainError {
  return new PaymentDomainError('RECOVERY_NOT_FOUND', 'Reembolso não encontrado.', 404);
}

export function recoveryWrongStep(): PaymentDomainError {
  return new PaymentDomainError(
    'RECOVERY_WRONG_STEP',
    'Este reembolso já está em outra etapa. Atualize a tela.',
    409
  );
}

export function recoveryDisputed(): PaymentDomainError {
  return new PaymentDomainError(
    'RECOVERY_DISPUTED',
    'A compra está em contestação no banco: espere a decisão.',
    409
  );
}

export function recoveryAlreadyReturned(): PaymentDomainError {
  return new PaymentDomainError(
    'RECOVERY_ALREADY_RETURNED',
    'Já existe um reembolso desta compra com este valor.',
    409
  );
}

/** Entre o pedido e o pagamento, o repasse saiu, foi cancelado, mudou de valor ou voltou a ficar retido. */
export function partnerShareNotDue(): PaymentDomainError {
  return new PaymentDomainError(
    'PARTNER_SHARE_NOT_DUE',
    'A parte do parceiro ainda não pode ser paga ou mudou. Atualize a tela.',
    409
  );
}

export function assertRecoveryStatus(
  recovery: RefundRecovery,
  allowed: readonly RefundRecoveryStatus[]
): void {
  if (!allowed.includes(recovery.status)) throw recoveryWrongStep();
}
