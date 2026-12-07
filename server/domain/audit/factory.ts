import { FirestoreAuditStore } from './adapters/firestoreAuditStore';
import { AuditService } from './services/auditService';

let service: AuditService | null = null;

/** Composição interna (lazy): nada abre conexão na importação (§2.2). */
export function getAuditService(): AuditService {
  service ??= new AuditService(new FirestoreAuditStore());
  return service;
}
