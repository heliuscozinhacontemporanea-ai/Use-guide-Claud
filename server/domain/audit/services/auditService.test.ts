import { describe, expect, it } from 'vitest';
import { AuditError } from '../errors/auditError';
import type { AuditStorePort } from '../ports/auditStorePort';
import type { AuditEntry, AuditEntryInput, AuditQuery } from '../types/auditEntry';
import { AuditService } from './auditService';

class FakeAuditStore implements AuditStorePort {
  entries: AuditEntry[] = [];
  queries: AuditQuery[] = [];
  private seq = 0;
  newId(): string {
    this.seq += 1;
    return `entry-${this.seq}`;
  }
  async append(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
  }
  async list(query: AuditQuery) {
    this.queries.push(query);
    return { entries: this.entries.slice(0, query.limit), nextCursor: null };
  }
}

const NOW = new Date('2026-12-07T12:00:00.000Z');

function input(overrides: Partial<AuditEntryInput> = {}): AuditEntryInput {
  return {
    actor: { uid: 'staff-1', isOwner: false, roleIds: ['accessAdmin'], orgId: 'useguide' },
    action: 'staff.grant.approve',
    area: 'access',
    target: { type: 'staffGrant', id: 'grant-1' },
    reason: 'new_member',
    retention: 'decision',
    ...overrides,
  };
}

describe('AuditService', () => {
  it('grava decisão com retenção de 5 anos e leitura com 1 ano (regra 12)', async () => {
    const store = new FakeAuditStore();
    const service = new AuditService(store, () => NOW);

    const decision = await service.record(input());
    const read = await service.record(input({ retention: 'read', action: 'record.open' }));

    expect(decision).toMatchObject({ id: 'entry-1', at: NOW.toISOString() });
    expect(decision.expireAt).toBe('2031-12-07T12:00:00.000Z');
    expect(read.expireAt).toBe('2027-12-07T12:00:00.000Z');
    expect(store.entries).toHaveLength(2);
  });

  it('guarda a nota sem espaços nas pontas e descarta nota vazia e marcas repetidas', async () => {
    const store = new FakeAuditStore();
    const service = new AuditService(store, () => NOW);

    const withNote = await service.record(
      input({ note: '  conferido com o líder  ', flags: ['stepUp', 'stepUp'] })
    );
    const blank = await service.record(input({ note: '   ', flags: [] }));

    expect(withNote.note).toBe('conferido com o líder');
    expect(withNote.flags).toEqual(['stepUp']);
    expect(blank).not.toHaveProperty('note');
    expect(blank).not.toHaveProperty('flags');
  });

  it('recusa entrada sem autor, ação ou alvo, e nota acima de 500 caracteres', async () => {
    const service = new AuditService(new FakeAuditStore(), () => NOW);

    await expect(
      service.record(input({ actor: { uid: '', isOwner: false, roleIds: [], orgId: 'x' } }))
    ).rejects.toBeInstanceOf(AuditError);
    await expect(service.record(input({ action: '' }))).rejects.toBeInstanceOf(AuditError);
    await expect(service.record(input({ target: { type: 'staffGrant', id: '' } }))).rejects.toThrow(
      AuditError
    );
    await expect(service.record(input({ note: 'x'.repeat(501) }))).rejects.toThrow(AuditError);
  });

  it('guarda de onde veio a ação (IP, sessão e aparelho), cortando valores longos (opção B da 0b)', async () => {
    const store = new FakeAuditStore();
    const service = new AuditService(store, () => NOW);

    const full = await service.record(
      input({
        origin: { ip: ' 201.17.4.9 ', session: 'a1b2c3d4e5f60718', device: 'Chrome · macOS' },
      })
    );
    const long = await service.record(
      input({ origin: { ip: '1'.repeat(80), session: 's'.repeat(40), device: 'd'.repeat(90) } })
    );
    const empty = await service.record(input({ origin: { ip: null, session: '', device: null } }));
    const none = await service.record(input());

    expect(full.origin).toEqual({
      ip: '201.17.4.9',
      session: 'a1b2c3d4e5f60718',
      device: 'Chrome · macOS',
    });
    expect(long.origin).toEqual({ ip: null, session: 's'.repeat(16), device: 'd'.repeat(60) });
    expect(empty).not.toHaveProperty('origin');
    expect(none).not.toHaveProperty('origin');
  });

  it('limita a página entre 1 e 50', async () => {
    const store = new FakeAuditStore();
    const service = new AuditService(store, () => NOW);

    await service.list({ limit: 500 });
    await service.list({ limit: 0 });

    expect(store.queries.map((query) => query.limit)).toEqual([50, 1]);
  });
});
