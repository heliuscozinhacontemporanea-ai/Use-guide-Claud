import { getSupportCaseApi } from '../../factory';
import type { SupportDiagnosis, SupportRequest } from '../../types/supportCase';

/** O que o sistema encontra antes de a pessoa escrever (D54). */
export function diagnoseSupportRequestUseCase(request: SupportRequest): Promise<SupportDiagnosis> {
  return getSupportCaseApi().diagnose(request);
}
