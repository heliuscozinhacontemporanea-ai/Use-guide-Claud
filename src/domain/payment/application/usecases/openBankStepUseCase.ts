import { bankStep } from '../../factory';

/** QR do Pix ou confirmação do banco de um pagamento já enviado (D57). */
export function openBankStepUseCase(clientSecret: string) {
  return bankStep.open(clientSecret);
}
