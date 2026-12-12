import type { AuditListQuery, AuditPageView } from '../types/auditEntry';

/** Leitura da Auditoria pelo console (`/api/console/audit`). Nenhuma entrada é editada. */
export interface AuditApiPort {
  list(query: AuditListQuery): Promise<AuditPageView>;
}
