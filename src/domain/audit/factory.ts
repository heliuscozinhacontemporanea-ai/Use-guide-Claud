import { HttpAuditApi } from './adapters/httpAuditApi';
import type { AuditApiPort } from './ports/auditApiPort';

let api: AuditApiPort | null = null;

/** Criado na primeira chamada (AGENTS.md §2.2.4, §5.7). */
export function getAuditApi(): AuditApiPort {
  api ??= new HttpAuditApi();
  return api;
}
