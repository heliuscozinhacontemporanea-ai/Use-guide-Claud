import { addYears } from 'date-fns';
import { AuditError } from '../errors/auditError';
import type { AuditStorePort } from '../ports/auditStorePort';
import {
  AUDIT_NOTE_MAX_LENGTH,
  AUDIT_PAGE_MAX,
  type AuditEntry,
  type AuditEntryInput,
  type AuditPage,
  type AuditQuery,
} from '../types/auditEntry';

const RETENTION_YEARS = { decision: 5, read: 1 } as const;

export class AuditService {
  constructor(
    private readonly store: AuditStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  async record(input: AuditEntryInput): Promise<AuditEntry> {
    if (!input.actor.uid || !input.action || !input.target.type || !input.target.id) {
      throw new AuditError('AUDIT_INVALID_ENTRY', 'Entrada da Auditoria incompleta.');
    }
    const note = input.note?.trim();
    if (note && note.length > AUDIT_NOTE_MAX_LENGTH) {
      throw new AuditError('AUDIT_INVALID_ENTRY', 'Nota longa demais.');
    }
    const { note: _rawNote, flags, ...rest } = input;
    const at = this.now();
    const entry: AuditEntry = {
      ...rest,
      ...(note ? { note } : {}),
      ...(flags?.length ? { flags: [...new Set(flags)] } : {}),
      id: this.store.newId(),
      at: at.toISOString(),
      expireAt: addYears(at, RETENTION_YEARS[input.retention]).toISOString(),
    };
    await this.store.append(entry);
    return entry;
  }

  list(query: AuditQuery): Promise<AuditPage> {
    const limit = Math.min(Math.max(1, Math.trunc(query.limit) || 1), AUDIT_PAGE_MAX);
    return this.store.list({ ...query, limit });
  }
}
