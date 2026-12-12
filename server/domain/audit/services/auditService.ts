import { addYears } from 'date-fns';
import { AuditError } from '../errors/auditError';
import type { AuditStorePort } from '../ports/auditStorePort';
import {
  AUDIT_NOTE_MAX_LENGTH,
  AUDIT_ORIGIN_LIMITS,
  AUDIT_PAGE_MAX,
  type AuditEntry,
  type AuditEntryInput,
  type AuditOrigin,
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
    const { note: _rawNote, flags, origin: rawOrigin, ...rest } = input;
    const origin = normalizeOrigin(rawOrigin);
    const at = this.now();
    const entry: AuditEntry = {
      ...rest,
      ...(note ? { note } : {}),
      ...(flags?.length ? { flags: [...new Set(flags)] } : {}),
      ...(origin ? { origin } : {}),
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

/**
 * IP longo demais não é IP: vira `null`. Sessão e aparelho são cortados no tamanho máximo. Sem nenhum
 * dos três, a entrada fica sem origem (ex.: ação de script).
 */
function normalizeOrigin(origin: AuditOrigin | undefined): AuditOrigin | null {
  if (!origin) return null;
  const ip = origin.ip?.trim() || null;
  const session = origin.session?.trim().slice(0, AUDIT_ORIGIN_LIMITS.session) || null;
  const device = origin.device?.trim().slice(0, AUDIT_ORIGIN_LIMITS.device) || null;
  const normalized = {
    ip: ip && ip.length <= AUDIT_ORIGIN_LIMITS.ip ? ip : null,
    session,
    device,
  };
  return normalized.ip || normalized.session || normalized.device ? normalized : null;
}
