import { describe, expect, it } from 'vitest';
import { caseDetail } from '../adapters/inMemoryCaseworkFixtures';
import type { CaseDetail, CaseReturnRequest } from '../types/casework';
import { type CaseActions, caseActionsOf } from './caseActions';

const NOW = new Date('2026-12-10T12:00:00.000Z');
const LEAD = new Set([
  'case.read',
  'case.claim',
  'case.reply',
  'case.requestInfo',
  'case.decide',
  'case.reopen',
  'refund.decide',
  'ticket.returnManually',
]);

const allowed = (overrides: Partial<CaseDetail>, permissions: ReadonlySet<string> = LEAD) =>
  Object.entries(caseActionsOf(caseDetail(overrides), permissions, NOW))
    .filter(([, can]) => can)
    .map(([name]) => name as keyof CaseActions);

const request = (status: CaseReturnRequest['status']): CaseReturnRequest => ({
  position: 3,
  reason: 'wrong_person',
  askedBy: 'staff-lia',
  askedAt: '2026-12-09T12:00:00.000Z',
  dueAt: '2026-12-10T12:00:00.000Z',
  status,
});

describe('caseActionsOf', () => {
  it('com o caso: responde, encaminha, solta, pede devolução, avisa falha e devolve o valor', () => {
    expect(allowed({})).toEqual(['reply', 'forward', 'release', 'askReturn', 'incident', 'refund']);
  });

  it('sem o caso: só assume, quando o servidor deixa', () => {
    expect(allowed({ mine: false, state: 'queued', canClaim: true })).toEqual(['claim']);
    expect(allowed({ mine: false, state: 'claimed', canClaim: false })).toEqual([]);
  });

  it('cada decisão segue a permissão do papel', () => {
    expect(allowed({}, new Set(['case.read', 'case.reply']))).toEqual([
      'reply',
      'forward',
      'release',
    ]);
  });

  it('devolução pedida: a manual só depois da resposta ou do prazo', () => {
    expect(allowed({ returnRequest: request('asked') })).not.toContain('manualReturn');
    for (const status of ['answered', 'expired'] as const) {
      const actions = allowed({ returnRequest: request(status) });
      expect(actions).toContain('manualReturn');
      expect(actions).not.toContain('askReturn');
    }
    expect(allowed({ returnRequest: request('kept') })).toContain('askReturn');
  });

  it('sem ingresso transferido não há devolução a pedir; compra gratuita não tem reembolso', () => {
    const actions = allowed({ purchase: { totalMinor: 0, buyer: null, transferred: [] } });
    expect(actions).not.toContain('askReturn');
    expect(actions).not.toContain('refund');
  });

  it('falha já avisada não se avisa de novo', () => {
    expect(allowed({ incidentId: 'case-ops' })).not.toContain('incident');
  });

  it('incidente: quem opera só marca como corrigido, passa adiante ou solta', () => {
    expect(allowed({ topic: 'app_failure', purchase: null }, new Set(['incident.manage']))).toEqual(
      ['fix', 'forward', 'release']
    );
  });

  it('resolvido: reabre só no prazo, e nada mais', () => {
    const resolved = { state: 'resolved', mine: false } as const;
    expect(allowed({ ...resolved, reopenUntil: '2026-12-14T00:00:00.000Z' })).toEqual(['reopen']);
    expect(allowed({ ...resolved, reopenUntil: '2026-12-10T00:00:00.000Z' })).toEqual([]);
  });
});
