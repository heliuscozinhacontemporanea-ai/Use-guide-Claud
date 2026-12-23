import { getSupportCaseApi } from '../../factory';
import type { SupportCase } from '../../types/supportCase';

/** Atendimentos da própria pessoa: os que ela pediu e os pedidos de devolução que recebeu. */
export function listMySupportCasesUseCase(): Promise<SupportCase[]> {
  return getSupportCaseApi().list();
}
