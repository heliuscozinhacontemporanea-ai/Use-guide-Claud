import { describe, expect, it } from 'vitest';
import { auditEntryView, maskIp } from './consoleViews';

describe('maskIp', () => {
  it('IPv4 mostra só os dois primeiros blocos', () => {
    expect(maskIp('201.17.4.9')).toBe('201.17.*.*');
  });

  it('IPv6 mostra só os dois primeiros grupos, inclusive com "::"', () => {
    expect(maskIp('2804:14c:5b80:8a4d::1')).toBe('2804:14c:*');
    expect(maskIp('2804::1')).toBe('2804:0:*');
    expect(maskIp('::1')).toBe('0:0:*');
  });
});

describe('auditEntryView', () => {
  const entry = {
    id: 'e1',
    at: '2026-12-08T13:31:07.000Z',
    expireAt: '2031-12-08T13:31:07.000Z',
    retention: 'decision' as const,
    actor: { uid: 'owner', isOwner: true, roleIds: [], orgId: 'useguide' },
    actorName: 'Responsável T.',
    action: 'staff.grant.approve',
    area: 'access' as const,
    target: { type: 'staffGrant', id: 'g7Kx' },
    targetLabel: { personName: null, roleId: 'support2' as const },
    reason: 'justified',
    origin: { ip: '201.17.4.9', session: '7f2a9c0d1e2b3a4c', device: 'Chrome · macOS' },
    requestId: 'b42c91',
  };

  it('nunca devolve o IP inteiro nem a organização', () => {
    const view = auditEntryView(entry);
    expect(view.origin).toEqual({
      ip: '201.17.*.*',
      session: '7f2a9c0d1e2b3a4c',
      device: 'Chrome · macOS',
    });
    expect(JSON.stringify(view)).not.toContain('201.17.4.9');
    expect(JSON.stringify(view)).not.toContain('useguide');
  });

  it('o alvo leva só os campos do rótulo: quem saiu da equipe fica null', () => {
    expect(auditEntryView(entry).target).toEqual({
      type: 'staffGrant',
      id: 'g7Kx',
      personName: null,
      roleId: 'support2',
    });
    expect(auditEntryView({ ...entry, targetLabel: {} }).target).toEqual({
      type: 'staffGrant',
      id: 'g7Kx',
    });
    const self = { personUid: 'staff-lia', personName: 'Lia S.', roleId: 'support1' as const };
    expect(auditEntryView({ ...entry, targetLabel: self }).target).toEqual({
      type: 'staffGrant',
      id: 'g7Kx',
      ...self,
    });
  });

  it('forma estável: campos ausentes viram null ou lista vazia', () => {
    const { reason: _r, origin: _o, requestId: _q, ...bare } = entry;
    const view = auditEntryView(bare);
    expect(view).toMatchObject({
      reason: null,
      note: null,
      flags: [],
      origin: null,
      requestId: null,
    });
  });
});
