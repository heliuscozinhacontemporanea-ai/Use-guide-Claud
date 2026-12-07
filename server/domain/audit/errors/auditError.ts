export type AuditErrorCode = 'AUDIT_INVALID_ENTRY' | 'AUDIT_INVALID_CURSOR';

/** Erros da Auditoria, com `code` estável (§10.2). */
export class AuditError extends Error {
  readonly status = 400;
  constructor(
    public readonly code: AuditErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'AuditError';
  }
}
