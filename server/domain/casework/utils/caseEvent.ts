import type { CaseEventType, NewCaseEvent } from '../types/supportCase';

export function caseEvent(
  type: CaseEventType,
  at: string,
  staffUid: string | null,
  params: NewCaseEvent['params'] = {}
): NewCaseEvent {
  return { type, at, staffUid, params };
}
