import { publicCodeForAttempt } from '../../../infrastructure/firebase/publicCodes';
import type { PlanNumberPort } from '../ports/planNumberPort';

export class FirestorePlanNumberAdapter implements PlanNumberPort {
  numberFor(itemId: string, attemptKey: string): Promise<string> {
    return publicCodeForAttempt('plan', itemId, attemptKey);
  }
}
