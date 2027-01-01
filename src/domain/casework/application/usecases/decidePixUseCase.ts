import { getCaseworkApi } from '../../factory';
import type { PixDecision } from '../../types/casework';

export function decidePixUseCase(id: string, decision: PixDecision) {
  return getCaseworkApi().decidePix(id, decision);
}
