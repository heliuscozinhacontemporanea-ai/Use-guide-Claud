import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/bookings', async () => ({
  BookingDomainError: (await import('../../../domain/bookings/errors/bookingDomainError'))
    .BookingDomainError,
  cancelPendingBookingUseCase: vi.fn(),
  getBookingForActorUseCase: vi.fn(),
}));
vi.mock('../../../domain/payment', () => ({ cancelPaymentIntentUseCase: vi.fn() }));

import { cancelPendingBookingUseCase, getBookingForActorUseCase } from '../../../domain/bookings';
import { cancelPaymentIntentUseCase } from '../../../domain/payment';
import { releaseBookingByBuyerApplicationUseCase } from './releaseBookingByBuyerApplicationUseCase';

const BUYER = { uid: 'ana', admin: false };
const found = (over: Record<string, unknown> = {}) =>
  vi.mocked(getBookingForActorUseCase).mockResolvedValue({
    booking: {
      id: 'bk_1',
      buyerId: 'ana',
      status: 'pending_payment',
      paymentIntentId: 'pi_1',
      ...over,
    },
  } as never);

describe('soltar a reserva ainda não paga (B137)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('derruba a cobrança antes de devolver a vaga', async () => {
    found();
    vi.mocked(cancelPaymentIntentUseCase).mockResolvedValue(true);
    await releaseBookingByBuyerApplicationUseCase(BUYER, 'bk_1');
    expect(cancelPaymentIntentUseCase).toHaveBeenCalledWith('pi_1');
    expect(cancelPendingBookingUseCase).toHaveBeenCalledWith('bk_1', 'buyer_changed_choice');
  });

  it('sem cobrança criada, só devolve a vaga', async () => {
    found({ paymentIntentId: undefined });
    await releaseBookingByBuyerApplicationUseCase(BUYER, 'bk_1');
    expect(cancelPaymentIntentUseCase).not.toHaveBeenCalled();
    expect(cancelPendingBookingUseCase).toHaveBeenCalledTimes(1);
  });

  it('pagamento já feito ou em análise: 409, e a vaga fica com quem pagou', async () => {
    found();
    vi.mocked(cancelPaymentIntentUseCase).mockResolvedValue(false);
    await expect(releaseBookingByBuyerApplicationUseCase(BUYER, 'bk_1')).rejects.toMatchObject({
      code: 'PAYMENT_ALREADY_STARTED',
    });
    found({ status: 'confirmed' });
    await expect(releaseBookingByBuyerApplicationUseCase(BUYER, 'bk_1')).rejects.toMatchObject({
      code: 'PAYMENT_ALREADY_STARTED',
    });
    expect(cancelPendingBookingUseCase).not.toHaveBeenCalled();
  });

  it('Stripe fora do ar: não solta a vaga com a cobrança ainda de pé', async () => {
    found();
    vi.mocked(cancelPaymentIntentUseCase).mockRejectedValue(new Error('fora do ar'));
    await expect(releaseBookingByBuyerApplicationUseCase(BUYER, 'bk_1')).rejects.toThrow();
    expect(cancelPendingBookingUseCase).not.toHaveBeenCalled();
  });

  it.each(['expired', 'canceled'])('reserva %s: repetir não faz nada', async (status) => {
    found({ status });
    await releaseBookingByBuyerApplicationUseCase(BUYER, 'bk_1');
    expect(cancelPaymentIntentUseCase).not.toHaveBeenCalled();
    expect(cancelPendingBookingUseCase).not.toHaveBeenCalled();
  });

  it('nem o prestador nem a equipe soltam a reserva de outra pessoa', async () => {
    found({ buyerId: 'bia' });
    for (const actor of [BUYER, { uid: 'equipe', admin: true }]) {
      await expect(releaseBookingByBuyerApplicationUseCase(actor, 'bk_1')).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    }
    expect(cancelPaymentIntentUseCase).not.toHaveBeenCalled();
  });
});
