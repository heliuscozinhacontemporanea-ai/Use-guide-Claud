import { getCaseService } from '../factory';
import type { OpenCaseInput } from '../services/caseService';

export function openSupportCaseUseCase(input: OpenCaseInput) {
  return getCaseService().open(input);
}
