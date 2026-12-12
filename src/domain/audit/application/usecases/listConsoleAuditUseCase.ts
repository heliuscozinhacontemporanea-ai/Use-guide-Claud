import { getAuditApi } from '../../factory';
import type { AuditListQuery, AuditPageView } from '../../types/auditEntry';

/** AU1, PC5: uma página da Auditoria no escopo e na área escolhidos. */
export function listConsoleAuditUseCase(query: AuditListQuery): Promise<AuditPageView> {
  return getAuditApi().list(query);
}
