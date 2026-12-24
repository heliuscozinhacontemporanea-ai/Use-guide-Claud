import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  open: vi.fn(),
  settle: vi.fn(),
  record: vi.fn(),
  clear: vi.fn(),
  sync: vi.fn(),
  refresh: vi.fn(),
  notify: vi.fn(),
  profile: vi.fn(),
}));
vi.mock('../../../domain/casework', () => ({
  openDepositCaseUseCase: m.open,
  settleDepositCaseUseCase: m.settle,
}));
vi.mock('../../../domain/payment', () => ({
  recordFailedDepositUseCase: m.record,
  clearFailedDepositUseCase: m.clear,
  syncPaymentAccountFromWebhookUseCase: m.sync,
  refreshPaymentAccountsUseCase: m.refresh,
}));
vi.mock('../../../domain/notifications', () => ({ createNotificationUseCase: m.notify }));
vi.mock('../../../domain/users', () => ({ getUserProfileUseCase: m.profile }));

import type { PaymentAccountFollowUp, VerifiedWebhookEvent } from '../../../domain/payment';
import { notifyAccountDue } from './paymentAccountNotices';
import { reconcilePaymentAccountWebhookApplicationUseCase as reconcile } from './reconcilePaymentAccountWebhookApplicationUseCase';
import { refreshPaymentAccountsApplicationUseCase } from './refreshPaymentAccountsApplicationUseCase';

const ACCOUNT: PaymentAccountFollowUp = {
  accountKey: 'key-1',
  ownerUid: 'partner',
  legalName: 'Duna Eventos Ltda.',
  due: null,
  deposit: null,
};
const REFUSED: PaymentAccountFollowUp = {
  ...ACCOUNT,
  deposit: {
    payoutIds: ['po_0', 'po_1'],
    amountMinor: 130000,
    failureCode: 'account_closed',
    failedAt: '2026-12-24T15:00:00.000Z',
    corrected: false,
  },
};

const event = (over: Partial<VerifiedWebhookEvent> = {}): VerifiedWebhookEvent => ({
  id: 'evt_1',
  type: 'payout.failed',
  account: 'acct_1',
  created: Date.parse('2026-12-24T15:00:00.000Z') / 1000,
  dataObject: { id: 'po_1', amount: 124000, failure_code: 'account_closed' },
  ...over,
});

beforeEach(() => {
  vi.resetAllMocks();
  m.profile.mockResolvedValue({ preferredLocale: 'fr' });
  m.notify.mockResolvedValue(undefined);
});

describe('depósito devolvido pelo banco (D56)', () => {
  it('grava, abre o caso no idioma do parceiro e avisa', async () => {
    m.record.mockResolvedValue(REFUSED);
    await expect(reconcile(event())).resolves.toBe(true);
    expect(m.record).toHaveBeenCalledWith('acct_1', {
      payoutId: 'po_1',
      amountMinor: 124000,
      failureCode: 'account_closed',
      failedAt: '2026-12-24T15:00:00.000Z',
    });
    expect(m.open).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: expect.objectContaining({ type: 'payment_account', id: 'key-1' }),
        ownerUid: 'partner',
        locale: 'fr',
        amountMinor: 124000,
        totalMinor: 130000,
        reason: 'account_closed',
      })
    );
    expect(m.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'deposit_refused',
        params: { amountMinor: 124000 },
        link: { screen: 'partner_account', id: 'key-1' },
        dedupeKey: 'deposit_refused_po_1',
      })
    );
  });

  it('valor negativo é a dívida cobrada da conta, e não um depósito', async () => {
    await expect(reconcile(event({ dataObject: { id: 'po_1', amount: -500 } }))).resolves.toBe(
      true
    );
    expect(m.record).not.toHaveBeenCalled();
  });

  it('depósito da própria plataforma ou conta de outro ambiente não abre caso', async () => {
    await reconcile(event({ account: undefined }));
    expect(m.record).not.toHaveBeenCalled();
    m.record.mockResolvedValue(null);
    await reconcile(event());
    expect(m.open).not.toHaveBeenCalled();
    expect(m.notify).not.toHaveBeenCalled();
  });
});

describe('conta de recebimento que mudou (D56)', () => {
  it('conta bancária corrigida encerra o caso e o registro', async () => {
    m.sync.mockResolvedValue({ ...REFUSED, deposit: { ...REFUSED.deposit, corrected: true } });
    await expect(reconcile(event({ type: 'account.external_account.updated' }))).resolves.toBe(
      true
    );
    expect(m.sync).toHaveBeenCalledWith('acct_1');
    expect(m.settle).toHaveBeenCalledWith('key-1');
    expect(m.clear).toHaveBeenCalledWith('key-1', 'po_1');
  });

  it('ainda recusada, o caso continua aberto', async () => {
    m.sync.mockResolvedValue(REFUSED);
    await reconcile(event({ type: 'account.updated', dataObject: { id: 'acct_1' } }));
    expect(m.settle).not.toHaveBeenCalled();
  });

  it('outros avisos não são daqui', async () => {
    await expect(reconcile(event({ type: 'charge.refunded' }))).resolves.toBe(false);
  });

  it('na rotina do dia, a falha de uma conta não segura as outras', async () => {
    const corrected = { ...REFUSED, deposit: { ...REFUSED.deposit, corrected: true } };
    m.refresh.mockResolvedValue([corrected, { ...corrected, accountKey: 'key-2' }]);
    m.settle.mockRejectedValueOnce(new Error('firestore'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(refreshPaymentAccountsApplicationUseCase()).resolves.toBe(2);
    expect(m.clear).toHaveBeenCalledTimes(1);
    expect(m.clear).toHaveBeenCalledWith('key-2', 'po_1');
    log.mockRestore();
  });
});

describe('aviso de pendência com prazo (D56)', () => {
  const due = { kind: 'person_document' as const, sendBy: '2027-01-15T09:00:00.000Z' };
  const keysOn = async (...days: string[]) => {
    for (const day of days) await notifyAccountDue({ ...ACCOUNT, due }, new Date(day));
    return m.notify.mock.calls.map(([sent]) => String(sent.dedupeKey).split('_').at(-1));
  };

  it('na hora, 3 dias antes e na véspera: cada um com a sua chave', async () => {
    const steps = await keysOn(
      '2026-12-24T15:00:00.000Z',
      '2027-01-05T09:00:00.000Z',
      '2027-01-12T09:10:00.000Z',
      '2027-01-13T09:10:00.000Z',
      '2027-01-14T09:10:00.000Z',
      '2027-01-15T09:10:00.000Z'
    );
    expect(steps).toEqual(['now', 'now', 'soon', 'soon', 'eve', 'eve']);
    expect(m.notify.mock.calls[0]?.[0]).toMatchObject({
      type: 'account_due_document',
      recipientUid: 'partner',
      params: { sendBy: due.sendBy, business: 'Duna Eventos Ltda.' },
      dedupeKey: 'account_due_key-1_2027-01-15_now',
    });
  });

  it('sem prazo, nenhum aviso; falha ao avisar não desfaz o resto', async () => {
    await notifyAccountDue(ACCOUNT);
    expect(m.notify).not.toHaveBeenCalled();
    m.notify.mockRejectedValueOnce(new Error('firestore'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(notifyAccountDue({ ...ACCOUNT, due })).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
