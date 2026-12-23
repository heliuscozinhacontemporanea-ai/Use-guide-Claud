import { getCaseDeskService } from '../factory';
import type { CaseAgent } from '../types/caseAgent';
import type { CaseThread } from '../types/supportCase';

export function replyCaseUseCase(
  agent: CaseAgent,
  id: string,
  input: { text: string; thread: CaseThread; after: 'wait' | 'resolve' }
) {
  return getCaseDeskService().reply(agent, id, input);
}
