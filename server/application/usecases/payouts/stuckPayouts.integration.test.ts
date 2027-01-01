import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryCaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';
import type { NewNotification } from '../../../domain/notifications';
import type { PayoutRefusalReason, StuckPayout } from '../../../domain/payment/types/payoutEntry';

const world = vi.hoisted(() => ({
  stuck: [] as StuckPayout[],
  /** O Stripe está analisando a conta: nada falta ao parceiro. */
  inReview: false,
  /** A rodada viu todos os repasses vencidos. */
  complete: true,
  /** Conta que o Stripe não deixa consultar. */
  unreadable: '',
  cases: null as unknown as InMemoryCaseStore,
  notices: new Map<string, NewNotification>(),
}));

vi.mock('../../../domain/payment', async () => ({
  ...(await import('../../../domain/payment/utils/payoutRefusal')),
  releaseDuePayoutsUseCase: async () => ({
    released: 3,
    waitingAccount: 0,
    failed: world.stuck.length,
    expiredClaims: 0,
    settled: 0,
    stuck: world.stuck,
    complete: world.complete,
  }),
  checkPayoutAccountUseCase: async (key: string) => {
    if (key === world.unreadable) throw new Error('fora do ar');
    return { ownerUid: `dono-${key}`, legalName: key, partnerFixes: !world.inReview };
  },
}));
vi.mock('../../../domain/users', () => ({
  getUserProfileUseCase: async () => ({ preferredLocale: 'fr' }),
}));
vi.mock('../../../domain/notifications', () => ({
  createNotificationUseCase: async (notice: NewNotification) => {
    const key = notice.dedupeKey ?? '';
    if (world.notices.has(key)) return false;
    world.notices.set(key, notice);
    return true;
  },
}));
vi.mock('../../../domain/casework', async () => {
  const { CasePaymentCheckService } = await import(
    '../../../domain/casework/services/casePaymentCheckService'
  );
  const service = () => new CasePaymentCheckService(world.cases);
  return {
    openPaymentCheckCaseUseCase: (finding: never) => service().open(finding),
    settleOtherPaymentCheckCasesUseCase: (topic: never, ids: string[], outcome: never) =>
      service().settleOthers(topic, ids, outcome),
  };
});

import { releaseDuePayoutsApplicationUseCase } from './releaseDuePayoutsApplicationUseCase';

const stuck = (
  accountKey: string,
  reason: PayoutRefusalReason,
  over: Partial<StuckPayout> = {}
): StuckPayout => ({
  accountKey,
  code: 'UG-7K4M-9XWR',
  amountMinor: 10_000,
  refusal: { since: '2026-12-23T04:00:00.000Z', reason, code: `codigo_${reason}` },
  ...over,
});
const run = (...payouts: StuckPayout[]) => {
  world.stuck = payouts;
  return releaseDuePayoutsApplicationUseCase();
};
const cases = () => [...world.cases.cases.values()];

beforeEach(async () => {
  const { InMemoryCaseStore: Store } = await import(
    '../../../domain/casework/adapters/inMemoryCaseStore'
  );
  world.cases = new Store();
  world.notices.clear();
  world.inReview = false;
  world.complete = true;
  world.unreadable = '';
});

describe('repasse parado há mais de 24 h (D57)', () => {
  it('conta do parceiro: um caso com todas as vendas, e ele é avisado no idioma dele uma vez', async () => {
    const later = {
      code: 'UG-4HQP-2C9T',
      amountMinor: 5_000,
      refusal: { since: '2026-12-24T04:00:00.000Z', reason: 'account', code: 'x' },
    } as const;
    await run(stuck('duna', 'account', later), stuck('duna', 'account'));
    await run(stuck('duna', 'account', later), stuck('duna', 'account'));
    expect(cases()).toHaveLength(1);
    expect(cases()[0]).toMatchObject({
      topic: 'payout_refused',
      queue: 'finance',
      requesterUid: 'dono-duna',
      relatedUids: ['dono-duna'],
      locale: 'fr',
      subject: { type: 'payment_account', id: 'duna', title: 'duna' },
      cause: {
        code: 'payout_refused_account',
        facts: {
          amountMinor: 15_000,
          sales: 2,
          since: '2026-12-23T04:00:00.000Z',
          sale: 'UG-7K4M-9XWR',
        },
      },
    });
    expect([...world.notices.values()]).toEqual([
      expect.objectContaining({
        type: 'payout_refused',
        recipientUid: 'dono-duna',
        params: { amountMinor: 15_000 },
        link: { screen: 'partner_account', id: 'duna' },
      }),
    ]);
  });

  it('conta em análise no Stripe: caso só da equipe; se depois faltar algo, aí o parceiro é avisado', async () => {
    world.inReview = true;
    await run(stuck('duna', 'account'));
    expect(cases()).toMatchObject([
      { requesterUid: null, cause: { code: 'payout_refused_blocked' }, subject: { id: 'duna' } },
    ]);
    expect(world.notices.size).toBe(0);
    world.inReview = false;
    await run(stuck('duna', 'account'));
    expect(cases()).toMatchObject([
      { requesterUid: 'dono-duna', cause: { code: 'payout_refused_account' } },
    ]);
    expect(world.notices.size).toBe(1);
  });

  it('falha nossa: um caso por motivo, sem dizer nada aos parceiros', async () => {
    await run(stuck('duna', 'balance'), stuck('vento', 'balance'), stuck('mar', 'unknown'));
    expect(cases().map(({ cause, requesterUid }) => [cause?.code, requesterUid])).toEqual([
      ['payout_refused_balance', null],
      ['payout_refused_other', null],
    ]);
    expect(cases()[0]?.cause?.facts).toMatchObject({ amountMinor: 20_000, sales: 2 });
    expect(cases()[1]?.cause?.facts).toMatchObject({ reason: 'codigo_unknown' });
    expect(world.notices.size).toBe(0);
  });

  it('o repasse saiu: o caso termina sozinho, e uma recusa nova abre outro e avisa de novo', async () => {
    await run(stuck('duna', 'account'), stuck('vento', 'account'));
    await run(stuck('vento', 'account'));
    const byAccount = (id: string) => cases().filter((item) => item.subject.id === id);
    expect(byAccount('duna')).toMatchObject([{ state: 'resolved', outcome: 'payout_unblocked' }]);
    expect(byAccount('vento')).toMatchObject([{ state: 'queued' }]);
    await run(stuck('duna', 'account'));
    expect(byAccount('duna')).toHaveLength(2);
    expect(world.notices.size).toBe(3);
  });

  it('a rodada não viu todos os repasses: nenhum caso termina sem certeza', async () => {
    await run(stuck('duna', 'account'));
    world.complete = false;
    await run();
    expect(cases()[0]?.state).toBe('queued');
    world.complete = true;
    await run();
    expect(cases()[0]?.state).toBe('resolved');
  });

  it('um caso que não abre não segura os outros', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    world.unreadable = 'duna';
    await run(stuck('duna', 'account'), stuck('serra', 'account'));
    expect(cases().map((item) => item.subject.id)).toEqual(['serra']);
    vi.restoreAllMocks();
  });

  it('encerrado pela equipe com o repasse ainda parado: não abre outro nem avisa a cada hora', async () => {
    await run(stuck('duna', 'account'));
    for (const item of cases()) {
      world.cases.cases.set(item.id, { ...item, state: 'resolved', outcome: 'guidance' });
    }
    await run(stuck('duna', 'account'), stuck('duna', 'account', { code: 'UG-4HQP-2C9T' }));
    expect(cases()).toHaveLength(1);
    expect(world.notices.size).toBe(1);
    const refusal = { since: '2027-01-05T04:00:00.000Z', reason: 'account', code: 'x' } as const;
    await run(stuck('duna', 'account', { refusal }));
    expect(cases()).toHaveLength(2);
    expect(world.notices.size).toBe(2);
  });

  it('sem conseguir abrir o caso, o job termina: o dinheiro das outras vendas já saiu', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(world.cases, 'create').mockRejectedValue(new Error('banco fora do ar'));
    await expect(run(stuck('duna', 'account'))).resolves.toMatchObject({ released: 3, stuck: 1 });
    expect(JSON.stringify(log.mock.calls)).not.toContain('duna');
    log.mockRestore();
  });
});
