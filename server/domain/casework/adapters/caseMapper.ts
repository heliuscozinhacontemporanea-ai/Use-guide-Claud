import type {
  CaseEvent,
  CaseMessage,
  NewCaseEvent,
  NewCaseMessage,
  SupportCase,
} from '../types/supportCase';

/** O caso é gravado como o domínio o descreve; `returnTicketId` existe só para a consulta. */
export type StoredCase = Omit<SupportCase, 'id'> & {
  returnTicketId: string | null;
  returnStatus: string | null;
  returnDueAt: string | null;
};

export function toStoredCase(supportCase: SupportCase): StoredCase {
  const { id: _id, ...fields } = supportCase;
  return {
    ...fields,
    returnTicketId: supportCase.returnRequest?.ticketId ?? null,
    returnStatus: supportCase.returnRequest?.status ?? null,
    returnDueAt: supportCase.returnRequest?.dueAt ?? null,
  };
}

export function toCase(id: string, stored: StoredCase): SupportCase {
  const { returnTicketId: _ticket, returnStatus: _status, returnDueAt: _dueAt, ...fields } = stored;
  return { ...fields, id };
}

export function toEvent(id: string, stored: NewCaseEvent): CaseEvent {
  return { ...stored, id };
}

export function toMessage(id: string, stored: NewCaseMessage): CaseMessage {
  return { ...stored, id };
}
