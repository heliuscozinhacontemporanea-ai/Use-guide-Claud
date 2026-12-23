import { getSupportCaseApi } from '../../factory';
import type { SupportCase, SupportRequest } from '../../types/supportCase';

/** Abre o atendimento, com o protocolo `AT-` já ligado à compra. */
export function openSupportCaseUseCase(
  request: SupportRequest & { message: string }
): Promise<SupportCase> {
  return getSupportCaseApi().open(request);
}
