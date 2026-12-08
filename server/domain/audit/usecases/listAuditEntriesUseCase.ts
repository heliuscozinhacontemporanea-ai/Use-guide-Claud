import { getAuditService } from '../factory';
import type { AuditPage, AuditQuery } from '../types/auditEntry';

/** Lista a Auditoria da mais nova para a mais antiga, paginada por cursor (§6.4). */
export function listAuditEntriesUseCase(query: AuditQuery): Promise<AuditPage> {
  return getAuditService().list(query);
}
