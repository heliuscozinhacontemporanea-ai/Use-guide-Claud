import type { AuditApiPort } from '../ports/auditApiPort';
import type { AuditEntryView, AuditListQuery, AuditPageView } from '../types/auditEntry';

/** Entrada de teste: a aprovação de um papel por outra pessoa. */
export function auditEntryView(overrides: Partial<AuditEntryView> = {}): AuditEntryView {
  return {
    id: 'entry-0',
    at: '2026-12-08T12:00:00.000Z',
    expireAt: '2031-12-08T12:00:00.000Z',
    retention: 'decision',
    actor: { uid: 'staff-owner', name: 'Elisa T.', isOwner: true, roleIds: [] },
    action: 'staff.grant.approve',
    area: 'access',
    target: {
      type: 'staffGrant',
      id: 'grant-0',
      personUid: 'staff-lia',
      personName: 'Lia S.',
      roleId: 'support2',
    },
    reason: 'justified',
    note: null,
    flags: [],
    origin: { ip: '201.17.*.*', session: 'a1b2c3d4', device: 'Chrome · macOS' },
    requestId: 'req-0',
    ...overrides,
  };
}

/**
 * Auditoria em memória, só para testes (AGENTS.md §2.2 item 7): devolve `pages` em ordem, uma por
 * chamada com o cursor anterior, e guarda cada consulta em `queries`.
 */
export class InMemoryAuditApi implements AuditApiPort {
  pages: AuditPageView[] = [{ entries: [auditEntryView()], nextCursor: null }];
  readonly queries: AuditListQuery[] = [];
  private failure: string | null = null;

  failNext(code: string): void {
    this.failure = code;
  }

  async list(query: AuditListQuery): Promise<AuditPageView> {
    this.queries.push(query);
    if (this.failure) {
      const code = this.failure;
      this.failure = null;
      throw Object.assign(new Error(code), { code });
    }
    const index = query.cursor ? Number(query.cursor.replace('page-', '')) : 0;
    return structuredClone(this.pages[index] ?? { entries: [], nextCursor: null });
  }
}
