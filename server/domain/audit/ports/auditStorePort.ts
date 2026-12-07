import type { AuditEntry, AuditPage, AuditQuery } from '../types/auditEntry';

export interface AuditStorePort {
  newId(): string;
  append(entry: AuditEntry): Promise<void>;
  list(query: AuditQuery): Promise<AuditPage>;
}
