import { staffApiRequest } from '../../../shared/infrastructure/firebase/staffApiFetch';
import type { AuditApiPort } from '../ports/auditApiPort';
import type { AuditListQuery, AuditPageView } from '../types/auditEntry';

export class HttpAuditApi implements AuditApiPort {
  list(query: AuditListQuery): Promise<AuditPageView> {
    const params = new URLSearchParams({ scope: query.scope });
    if (query.area) params.set('area', query.area);
    if (query.cursor) params.set('cursor', query.cursor);
    return staffApiRequest(`/audit?${params.toString()}`);
  }
}
