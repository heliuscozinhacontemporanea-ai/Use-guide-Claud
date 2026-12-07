import { getAuditService } from '../factory';
import type { AuditEntry, AuditEntryInput } from '../types/auditEntry';

/** Grava uma entrada na Auditoria, com a retenção da regra 12 (D44). */
export function recordAuditEntryUseCase(input: AuditEntryInput): Promise<AuditEntry> {
  return getAuditService().record(input);
}
