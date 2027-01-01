import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/notifications', () => ({
  cancelReminderPushUseCase: vi.fn().mockResolvedValue(undefined),
  scheduleReminderPushUseCase: vi.fn().mockResolvedValue(true),
}));

import {
  cancelReminderPushUseCase,
  scheduleReminderPushUseCase,
} from '../../../domain/notifications';
import { schedulePurchaseReminder, skipReminderOnScreen } from './purchaseReminder';

const NOW = new Date('2026-12-24T13:52:00.000Z');
const PAY_BY = '2026-12-24T14:02:00.000Z';
const ORDER = {
  type: 'ticket_order' as const,
  id: 'ord-1',
  buyerId: 'b1',
  expiresAt: PAY_BY,
  title: 'Luau na Duna',
  tickets: 2,
  timeZone: 'America/Fortaleza',
  city: 'Jijoca de Jericoacoara',
};

describe('aviso único da compra por terminar (D56)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('marca para 5 minutos antes do fim, uma vez por compra, com o caminho do pagamento', async () => {
    await schedulePurchaseReminder(ORDER, NOW);
    expect(scheduleReminderPushUseCase).toHaveBeenCalledWith(
      {
        id: 'purchase_waiting_ticket_order_ord-1',
        recipientUid: 'b1',
        type: 'purchase_waiting_tickets',
        params: {
          payBy: PAY_BY,
          timeZone: 'America/Fortaleza',
          city: 'Jijoca de Jericoacoara',
          event: 'Luau na Duna',
          count: 2,
        },
        link: { screen: 'purchases', id: 'ticket_order:ord-1' },
      },
      new Date('2026-12-24T13:57:00.000Z')
    );
  });

  it('reserva usa o próprio texto', async () => {
    await schedulePurchaseReminder(
      { type: 'booking', id: 'bk-1', buyerId: 'b1', expiresAt: PAY_BY, title: 'Buggy' },
      NOW
    );
    expect(scheduleReminderPushUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'purchase_waiting_booking',
        params: { payBy: PAY_BY, offer: 'Buggy' },
        link: { screen: 'purchases', id: 'booking:bk-1' },
      }),
      expect.any(Date)
    );
  });

  it('com menos de 5 minutos, ou sem prazo, não marca', async () => {
    await schedulePurchaseReminder(ORDER, new Date('2026-12-24T13:58:00.000Z'));
    await schedulePurchaseReminder({ ...ORDER, expiresAt: null }, NOW);
    expect(scheduleReminderPushUseCase).not.toHaveBeenCalled();
  });

  it('a falha da fila não impede a pessoa de pagar', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(scheduleReminderPushUseCase).mockRejectedValueOnce(new Error('fora'));
    await expect(schedulePurchaseReminder(ORDER, NOW)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it.each([
    ['5 min 21 s antes', '2026-12-24T13:56:39.000Z', 0],
    ['5 min 10 s antes', '2026-12-24T13:56:50.000Z', 1],
    ['4 min 30 s antes', '2026-12-24T13:57:30.000Z', 1],
    ['3 min antes', '2026-12-24T13:59:00.000Z', 0],
  ])('tela de pagar aberta %s: aviso retirado %#', async (_name, now, times) => {
    await skipReminderOnScreen({ type: 'booking', id: 'bk-1' }, PAY_BY, new Date(now));
    expect(cancelReminderPushUseCase).toHaveBeenCalledTimes(times);
    if (times) {
      expect(cancelReminderPushUseCase).toHaveBeenCalledWith('purchase_waiting_booking_bk-1');
    }
  });
});
