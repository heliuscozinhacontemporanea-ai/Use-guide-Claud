import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../promotions', () => ({
  computePromoDiscount: vi.fn(),
  releasePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
  restorePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
}));

import { InMemoryBookingsAdapter } from '../adapters/inMemoryBookingsAdapter';
import type { Booking, BookingStatus } from '../types/bookingTypes';
import { BookingPaymentService } from './bookingPaymentService';

const PAYMENT = { paymentIntentId: 'pi_1', amountMinor: 20000 };

describe('BookingPaymentService (D52)', () => {
  let port: InMemoryBookingsAdapter;
  let service: BookingPaymentService;

  beforeEach(() => {
    port = new InMemoryBookingsAdapter();
    service = new BookingPaymentService(port);
    port.slots.set('slot-1', {
      id: 'slot-1',
      offerId: 'offer-1',
      startsAt: '2099-01-01T12:00:00.000Z',
      capacityTotal: 4,
      capacityReserved: 2,
      capacitySold: 0,
      status: 'open',
      createdAt: '',
      updatedAt: '',
    });
    port.bookings.set('bk-1', {
      id: 'bk-1',
      buyerId: 'buyer-1',
      slotId: 'slot-1',
      status: 'pending_payment',
      participantsCount: 2,
      totalMinor: 20000,
      paymentIntentId: 'pi_1',
      statusHistory: [],
      offerSnapshot: { title: 'Passeio', startsAt: '2099-01-01T12:00:00.000Z' },
    } as unknown as Booking);
  });

  const setStatus = (status: BookingStatus) => {
    const current = port.bookings.get('bk-1');
    if (current) port.bookings.set('bk-1', { ...current, status });
  };

  it('guarda na reserva o pagamento criado para ela', async () => {
    await service.registerPayment('bk-1', 'pi_2');
    expect(port.bookings.get('bk-1')?.paymentIntentId).toBe('pi_2');
  });

  it('recusa pagamento de outra reserva ou com outro valor', async () => {
    for (const over of [{ paymentIntentId: 'pi_outro' }, { amountMinor: 1 }]) {
      await expect(service.confirmPayment('bk-1', { ...PAYMENT, ...over })).rejects.toMatchObject({
        code: 'PAYMENT_MISMATCH',
      });
    }
    expect(port.bookings.get('bk-1')?.status).toBe('pending_payment');
  });

  it.each(['completed', 'no_show', 'disputed', 'refunded'] as const)(
    'evento repetido de uma reserva já paga (%s) não a recusa nem muda nada',
    async (status) => {
      await service.confirmPayment('bk-1', PAYMENT);
      setStatus(status);
      await expect(service.confirmPayment('bk-1', PAYMENT)).resolves.toMatchObject({ status });
      expect(port.slots.get('slot-1')?.capacitySold).toBe(2);
    }
  );
});
