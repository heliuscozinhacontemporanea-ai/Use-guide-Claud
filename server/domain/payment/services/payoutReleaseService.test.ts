import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryPayoutEntryAdapter } from '../adapters/inMemoryPayoutEntryAdapter';
import { PaymentDomainError } from '../errors/paymentDomainError';
import { PayoutTransferRefusedError } from '../errors/payoutTransferRefusedError';
import { PayoutReleaseService } from './payoutReleaseService';
import { PayoutService, type RecordSaleInput } from './payoutService';

const HOUR_MS = 3_600_000;
const SALE: RecordSaleInput = {
  referenceType: 'booking',
  referenceId: 'bk_1',
  code: 'UG-7K4M-9XWR',
  accountKey: 'key-1',
  paymentIntentId: 'pi_1',
  chargeId: 'ch_1',
  grossMinor: 11_500,
  buyerFeesMinor: 1_500,
  platformFeeMinor: 0,
  serviceStartsAt: '2026-12-20T20:00:00.000Z',
  serviceEndsAt: '2026-12-21T03:00:00.000Z',
  timeZone: 'America/Fortaleza',
  units: 2,
};
const ID = 'po_booking_bk_1';
const SINCE = '2026-12-23T04:00:00.000Z';
const noCapability = () =>
  new PayoutTransferRefusedError('account', 'insufficient_capabilities_for_transfer');
const outage = () => new PaymentDomainError('SERVICE_UNAVAILABLE', 'fora do ar', 503);

async function setup() {
  const clock = { value: new Date(SINCE) };
  const now = () => clock.value;
  const entries = new InMemoryPayoutEntryAdapter();
  const createTransfer = vi.fn().mockResolvedValue({ transferId: 'tr_1' });
  const getPayoutDestination = vi.fn().mockResolvedValue('acct_1');
  const payouts = new PayoutService(
    entries,
    { createDebt: vi.fn() },
    { getChargeSettlement: async () => ({ method: 'card' as const, availableOn: null }) },
    now
  );
  await payouts.recordSale(SALE);
  const service = new PayoutReleaseService(
    entries,
    { createTransfer },
    { getPayoutDestination },
    { offsetFromPayout: async () => 0 },
    now
  );
  return {
    createTransfer,
    entries,
    getPayoutDestination,
    payouts,
    service,
    entry: () => entries.rows.get(ID),
    keys: () => createTransfer.mock.calls.map(([input]) => input.idempotencyKey),
    pass: (ms: number) => {
      clock.value = new Date(clock.value.getTime() + ms);
    },
    /** Uma rodada `hours` depois da primeira recusa. */
    runAt: (hours: number) => {
      clock.value = new Date(Date.parse(SINCE) + hours * HOUR_MS);
      return service.releaseDue();
    },
  };
}

describe('repasse recusado pelo Stripe (D57)', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('só conta como parado depois de 24 h, desde a primeira recusa', async () => {
    const t = await setup();
    t.createTransfer.mockRejectedValue(noCapability());
    expect(await t.runAt(0)).toMatchObject({ failed: 1, stuck: [] });
    expect((await t.runAt(23)).stuck).toEqual([]);
    expect((await t.runAt(24)).stuck).toEqual([
      {
        accountKey: 'key-1',
        code: 'UG-7K4M-9XWR',
        amountMinor: 10_000,
        refusal: {
          since: SINCE,
          reason: 'account',
          code: 'insufficient_capabilities_for_transfer',
        },
      },
    ]);
  });

  it('depois de uma recusa pede com outra chave: a mesma devolveria a resposta guardada', async () => {
    const t = await setup();
    t.createTransfer.mockRejectedValueOnce(noCapability()).mockRejectedValueOnce(noCapability());
    await t.runAt(0);
    await t.runAt(1);
    expect(await t.runAt(2)).toMatchObject({ released: 1, stuck: [] });
    expect(t.keys()).toEqual([`tr_${ID}`, `tr_${ID}_1`, `tr_${ID}_2`]);
    expect(t.entry()).toMatchObject({ status: 'released', transferId: 'tr_1' });
    expect(t.entry()).not.toHaveProperty('transferRefusal');
  });

  it('sem resposta do Stripe a chave fica: a transferência pode ter saído', async () => {
    const t = await setup();
    t.createTransfer.mockRejectedValueOnce(outage());
    await t.runAt(0);
    await t.runAt(1);
    expect(t.keys()).toEqual([`tr_${ID}`, `tr_${ID}`]);
  });

  it('uma queda no meio não apaga o motivo que o Stripe já deu', async () => {
    const t = await setup();
    t.createTransfer.mockRejectedValueOnce(noCapability()).mockRejectedValue(outage());
    await t.runAt(0);
    const { stuck } = await t.runAt(25);
    expect(stuck[0]?.refusal).toMatchObject({ since: SINCE, reason: 'account' });
  });

  it('fora do ar por mais de 24 h também é repasse parado, e a correção é nossa', async () => {
    const t = await setup();
    t.createTransfer.mockRejectedValue(outage());
    await t.runAt(0);
    const { stuck } = await t.runAt(24);
    expect(stuck[0]?.refusal).toMatchObject({ reason: 'unknown', code: 'SERVICE_UNAVAILABLE' });
  });

  it('conta que o Stripe pausou nem chega a pedir, e conta o mesmo prazo', async () => {
    const t = await setup();
    t.getPayoutDestination.mockResolvedValue(null);
    expect(await t.runAt(0)).toMatchObject({ waitingAccount: 1, failed: 0, stuck: [] });
    const { stuck } = await t.runAt(24);
    expect(stuck[0]?.refusal).toMatchObject({ reason: 'account', code: 'payouts_disabled' });
    expect(t.createTransfer).not.toHaveBeenCalled();
    t.getPayoutDestination.mockResolvedValue('acct_1');
    expect(await t.runAt(25)).toMatchObject({ released: 1, stuck: [] });
    expect(t.keys()).toEqual([`tr_${ID}`]);
  });

  it('sem resposta e depois pausada: a chave não muda, para não pagar duas vezes', async () => {
    const t = await setup();
    t.createTransfer.mockRejectedValueOnce(outage());
    await t.runAt(0);
    t.getPayoutDestination.mockResolvedValueOnce(null);
    await t.runAt(1);
    await t.runAt(2);
    expect(t.keys()).toEqual([`tr_${ID}`, `tr_${ID}`]);
  });

  it('retida por uma reclamação, as 24 h começam de novo quando for solta', async () => {
    const t = await setup();
    t.createTransfer.mockRejectedValue(noCapability());
    await t.runAt(0);
    await t.payouts.hold('booking', 'bk_1', 'claim');
    expect(t.entry()).not.toHaveProperty('transferRefusal');
    await t.payouts.releaseHold('booking', 'bk_1', 'claim');
    expect((await t.runAt(48)).stuck).toEqual([]);
    expect(t.keys().at(-1)).toBe(`tr_${ID}_1`);
  });

  it('passa por todas as páginas, e uma conta recusada não segura as outras', async () => {
    const t = await setup();
    for (const n of [2, 3, 4, 5]) {
      await t.payouts.recordSale({
        ...SALE,
        referenceId: `bk_${n}`,
        paymentIntentId: `pi_${n}`,
        accountKey: n === 5 ? 'key-2' : 'key-1',
      });
    }
    t.getPayoutDestination.mockImplementation(async (key: string) => `acct_${key}`);
    t.createTransfer.mockImplementation(async ({ destinationAccountId }) => {
      if (destinationAccountId === 'acct_key-1') throw noCapability();
      return { transferId: 'tr_ok' };
    });
    expect(await t.service.releaseDue(2)).toMatchObject({ released: 1, failed: 4, complete: true });
    expect(t.entries.rows.get('po_booking_bk_5')?.status).toBe('released');
    // Uma pergunta por conta: as outras vendas dela esperam com a mesma recusa e sem gastar a chave.
    expect(t.createTransfer).toHaveBeenCalledTimes(2);
    expect(t.entries.rows.get('po_booking_bk_2')).toMatchObject({
      status: 'pending',
      transferRefusal: { reason: 'account', code: 'insufficient_capabilities_for_transfer' },
    });
    expect(t.entries.rows.get('po_booking_bk_2')?.transfersRefused).toBeUndefined();
  });

  it('conta corrigida: todas as vendas saem na mesma rodada', async () => {
    const t = await setup();
    await t.payouts.recordSale({ ...SALE, referenceId: 'bk_2', paymentIntentId: 'pi_2' });
    t.createTransfer.mockRejectedValueOnce(noCapability());
    expect(await t.runAt(0)).toMatchObject({ released: 0, failed: 2 });
    expect(await t.runAt(1)).toMatchObject({ released: 2, failed: 0 });
  });

  it('com muita coisa na fila, para a tempo de responder ao job e diz que não viu tudo', async () => {
    const t = await setup();
    await t.payouts.recordSale({ ...SALE, referenceId: 'bk_2', paymentIntentId: 'pi_2' });
    t.createTransfer.mockImplementation(async () => {
      t.pass(31_000);
      return { transferId: 'tr_1' };
    });
    expect(await t.runAt(0)).toMatchObject({ released: 1, complete: false });
    expect(await t.runAt(1)).toMatchObject({ released: 1, complete: true });
  });

  it('sem conseguir gravar a recusa, as outras vendas seguem', async () => {
    const t = await setup();
    await t.payouts.recordSale({
      ...SALE,
      referenceId: 'bk_2',
      paymentIntentId: 'pi_2',
      accountKey: 'key-2',
    });
    t.createTransfer.mockRejectedValueOnce(noCapability());
    vi.spyOn(t.entries, 'update').mockRejectedValueOnce(new Error('banco fora do ar'));
    expect(await t.runAt(0)).toMatchObject({ failed: 1, released: 1, stuck: [] });
  });
});
