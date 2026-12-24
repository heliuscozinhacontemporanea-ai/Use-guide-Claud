import { PaymentDomainError } from './paymentDomainError';

export function disputeNotFound(): PaymentDomainError {
  return new PaymentDomainError('DISPUTE_NOT_FOUND', 'Contestação não encontrada.', 404);
}

export function disputeWrongStep(): PaymentDomainError {
  return new PaymentDomainError(
    'DISPUTE_WRONG_STEP',
    'Esta contestação já está em outra etapa. Atualize a tela.',
    409
  );
}

export function disputeDefenseClosed(): PaymentDomainError {
  return new PaymentDomainError(
    'DISPUTE_DEFENSE_CLOSED',
    'O banco não aceita mais defesa nesta contestação.',
    409
  );
}

export function disputeWaitsPartner(): PaymentDomainError {
  return new PaymentDomainError(
    'DISPUTE_WAITS_PARTNER',
    'O parceiro ainda está no prazo para contar o que aconteceu.',
    409
  );
}
