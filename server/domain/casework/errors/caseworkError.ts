export type CaseworkErrorCode =
  | 'CASE_NOT_FOUND'
  | 'CASE_FORBIDDEN'
  | 'CONFLICT_OF_INTEREST'
  | 'CASE_NOT_YOURS'
  | 'CASE_ALREADY_CLAIMED'
  | 'CASE_RESOLVED'
  | 'CASE_REOPEN_ENDED'
  | 'CASE_QUEUE_INVALID'
  | 'RETURN_ALREADY_ASKED'
  | 'RETURN_NOT_ASKED'
  | 'RETURN_STILL_OPEN'
  | 'RETURN_TOO_LATE'
  | 'RETURN_SAME_PERSON'
  | 'REFUND_ABOVE_LIMIT'
  | 'REFUND_NOT_AVAILABLE'
  | 'REFUND_SAME_PERSON'
  | 'REFUND_FAILED'
  | 'RECORD_NEEDS_CASE'
  | 'REASON_REQUIRED'
  | 'SUBJECT_NOT_FOUND';

const STATUS: Record<CaseworkErrorCode, number> = {
  CASE_NOT_FOUND: 404,
  CASE_FORBIDDEN: 403,
  CONFLICT_OF_INTEREST: 403,
  CASE_NOT_YOURS: 409,
  CASE_ALREADY_CLAIMED: 409,
  CASE_RESOLVED: 409,
  CASE_REOPEN_ENDED: 409,
  CASE_QUEUE_INVALID: 422,
  RETURN_ALREADY_ASKED: 409,
  RETURN_NOT_ASKED: 409,
  RETURN_STILL_OPEN: 409,
  RETURN_TOO_LATE: 422,
  RETURN_SAME_PERSON: 403,
  REFUND_ABOVE_LIMIT: 403,
  REFUND_NOT_AVAILABLE: 422,
  REFUND_SAME_PERSON: 403,
  REFUND_FAILED: 503,
  RECORD_NEEDS_CASE: 403,
  REASON_REQUIRED: 400,
  SUBJECT_NOT_FOUND: 404,
};

/** Erros do atendimento, com `code` estável para a tela traduzir (§10.2). */
export class CaseworkError extends Error {
  readonly status: number;
  constructor(
    public readonly code: CaseworkErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'CaseworkError';
    this.status = STATUS[code];
  }
}
