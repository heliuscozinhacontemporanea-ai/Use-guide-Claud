import { describe, expect, it } from 'vitest';
import {
  caseDetail,
  disputeCase,
  outsideRefundCase,
  refundRecoveryCase,
  stripeAlertCase,
  platformPayoutCase,
  stripeFeeCase,
  stuckPayoutCase,
  unmatchedPaymentCase,
} from '../adapters/inMemoryCaseworkFixtures';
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

const analyst = new Set(['case.read', 'case.claim', 'case.reply', 'refund.retry']);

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

describe('caseActionsOf no reembolso recusado (D56)', () => {
  const ANALYST = new Set(['case.read', 'case.claim', 'case.reply', 'case.decide', 'refund.retry']);
  const APPROVER = new Set(['case.read', 'case.claim', 'case.decide', 'money.approve']);
  const steps = (
    recovery: Parameters<typeof refundRecoveryCase>[0],
    permissions: ReadonlySet<string> = ANALYST,
    overrides: Partial<CaseDetail> = {}
  ) =>
    Object.entries(caseActionsOf(refundRecoveryCase(recovery, overrides), permissions, NOW))
      .filter(([name, can]) => can && name !== 'release')
      .map(([name]) => name);

  it('cada passo aparece só na hora dele e para quem o papel deixa', () => {
    expect(steps({ status: 'awaiting_key', pixKey: null })).toEqual(['retryRefund']);
    expect(steps({ status: 'key_received' })).toEqual(['retryRefund', 'requestPix']);
    expect(steps({ status: 'approval_pending' })).toEqual([]);
    expect(steps({ status: 'approval_pending' }, APPROVER)).toEqual(['decidePix']);
    expect(steps({ status: 'approved' })).toEqual(['payPix']);
    expect(steps({ status: 'approved' }, APPROVER)).toEqual([]);
    expect(steps({ status: 'retrying' })).toEqual([]);
    expect(steps({ status: 'paid' })).toEqual([]);
    expect(steps({}, ANALYST, { mine: false })).toEqual([]);
  });

  it('a parte do parceiro nunca vira devolução, e o valor que mudou só pede de novo (B148)', () => {
    const partner = { recipient: 'partner', cause: 'outside_refund' } as const;
    const checks = {
      alreadyReturnedMinor: 0,
      returnedToBalance: true,
      noOtherRefund: false,
      notDisputed: true,
    };
    expect(steps({ ...partner, status: 'awaiting_key', pixKey: null })).toEqual([]);
    expect(steps({ ...partner, checks })).toEqual(['requestPix']);
    expect(steps({ ...partner, checks: { ...checks, returnedToBalance: false } })).toEqual([]);
    expect(steps({ ...partner, status: 'approved' })).toEqual(['payPix']);
  });

  it('com contestação aberta não se tenta nem se paga; sem saldo de volta, só se tenta', () => {
    const checks = {
      alreadyReturnedMinor: 0,
      returnedToBalance: true,
      noOtherRefund: true,
      notDisputed: true,
    };
    expect(steps({ checks: { ...checks, notDisputed: false } })).toEqual([]);
    expect(steps({ checks: { ...checks, returnedToBalance: false } })).toEqual(['retryRefund']);
    // O Stripe não respondeu: o servidor confere de novo antes de mexer no dinheiro.
    expect(steps({ checks: null })).toEqual(['retryRefund', 'requestPix']);
  });
});

describe('caseActionsOf na compra contestada (D56)', () => {
  const FINANCE = new Set([
    'case.read',
    'case.reply',
    'case.requestInfo',
    'case.decide',
    'refund.decide',
    'dispute.evidence',
  ]);
  const steps = (
    dispute: Parameters<typeof disputeCase>[0],
    overrides: Partial<CaseDetail> = {},
    permissions: ReadonlySet<string> = FINANCE
  ) =>
    Object.entries(caseActionsOf(disputeCase(dispute, overrides), permissions, NOW))
      .filter(([name, can]) => can && name !== 'release' && name !== 'forward')
      .map(([name]) => name);

  it('aberta: defende, aceita ou fala com o parceiro, e nunca devolve o valor por aqui', () => {
    expect(steps({})).toEqual(['reply', 'defendDispute', 'acceptDispute']);
    expect(steps({ inquiry: true })).toEqual(['reply', 'defendDispute']);
    expect(steps({}, {}, new Set(['case.read', 'case.reply']))).toEqual(['reply']);
    expect(steps({}, { mine: false })).toEqual([]);
  });

  it('a defesa vai uma vez e só no prazo do banco', () => {
    const defense = { sentBy: 'staff-lia', sentAt: '2026-12-05T12:00:00.000Z' };
    expect(steps({ defense })).toEqual(['reply']);
    expect(steps({ accepted: { by: 'staff-lia', at: defense.sentAt } })).toEqual(['reply']);
    expect(steps({ responseDueAt: '2026-12-10T11:00:00.000Z' })).toEqual(['reply']);
    expect(steps({ method: 'pix', responseDueAt: null })).toEqual(['reply']);
  });

  it('conclui só depois da decisão do banco, e quem tem alçada', () => {
    expect(steps({ status: 'deciding' })).toEqual(['reply', 'concludeDispute']);
    expect(steps({ status: 'deciding', coverLimitMinor: null })).toContain('concludeDispute');
    expect(steps({ status: 'deciding', coverLimitMinor: 0 })).toEqual(['reply']);
    expect(steps({ status: 'closed' }, { state: 'resolved' })).toEqual([]);
  });

  it('casos da conferência: a decisão segue o servidor, e não há com quem falar (D56)', () => {
    expect(allowed(outsideRefundCase(), analyst)).toEqual(['forward', 'release', 'cancelPurchase']);
    const part = outsideRefundCase({ cancelBlock: 'partial', keepBlock: null });
    expect(allowed(part, analyst)).toEqual(['forward', 'release', 'keepPurchase']);
    const blocked = allowed(
      outsideRefundCase({ cancelBlock: 'used', keepBlock: 'limit' }),
      analyst
    );
    expect(blocked).toEqual(['forward', 'release']);
    const partnerPix = { amountMinor: 8_000, from: '2026-12-05T12:00:00.000Z', block: null };
    const payable = outsideRefundCase({ cancelBlock: 'used', partnerPix });
    expect(allowed(payable, analyst)).toEqual(['forward', 'release', 'payPartner']);
    expect(allowed(outsideRefundCase({ partnerPix, canDecide: false }), analyst)).toEqual([
      'forward',
      'release',
    ]);
    expect(allowed(outsideRefundCase({}, { mine: false }), analyst)).toEqual([]);
    expect(allowed(unmatchedPaymentCase(), analyst)).toEqual([
      'forward',
      'release',
      'returnPayment',
    ]);
    // O Aprovador decide quem arca, mas quem paga é o Analista.
    expect(allowed(unmatchedPaymentCase(), new Set(['case.read', 'case.claim']))).not.toContain(
      'returnPayment'
    );
    expect(allowed(stripeAlertCase(), analyst)).toEqual(['release']);
    expect(allowed(stripeFeeCase(), analyst)).toEqual(['release']);
  });

  it('repasse parado: com o parceiro dá para conversar; quando a correção é nossa, não há com quem (D57)', () => {
    expect(allowed(stuckPayoutCase(), analyst)).toContain('reply');
    expect(allowed(stuckPayoutCase(), analyst)).not.toContain('refund');
    expect(allowed(platformPayoutCase('balance'), analyst)).toEqual(['release']);
    // Conta em análise no Stripe: é do parceiro, mas não há o que ele corrigir.
    expect(allowed(stuckPayoutCase({ requester: null }), analyst)).toEqual(['forward', 'release']);
  });
});
