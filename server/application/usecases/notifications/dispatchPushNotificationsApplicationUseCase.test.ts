import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/bookings', () => ({ getBookingUseCase: vi.fn() }));
vi.mock('../../../domain/ticketing', () => ({ getTicketOrderUseCase: vi.fn() }));
vi.mock('../../../domain/payment', () => ({ retrievePaymentIntentUseCase: vi.fn() }));
vi.mock('../../../domain/notifications', () => ({ dispatchPushNotificationsUseCase: vi.fn() }));

import { getBookingUseCase } from '../../../domain/bookings';
import { dispatchPushNotificationsUseCase, type StillTrue } from '../../../domain/notifications';
import { retrievePaymentIntentUseCase } from '../../../domain/payment';
import { getTicketOrderUseCase } from '../../../domain/ticketing';
import { dispatchPushNotificationsApplicationUseCase } from './dispatchPushNotificationsApplicationUseCase';

const NOW = new Date('2026-12-24T13:57:00.000Z');
const PURCHASE = {
  status: 'pending_payment',
  paymentIntentId: 'pi_1',
  expiresAt: '2026-12-24T14:02:00.000Z',
};

function stillTrue(entry: { type: string; id?: string }): Promise<boolean> {
  dispatchPushNotificationsApplicationUseCase(NOW);
  const check = vi.mocked(dispatchPushNotificationsUseCase).mock.calls.at(-1)?.[1] as StillTrue;
  return check({
    type: entry.type,
    link: entry.id ? { screen: 'purchases', id: entry.id } : null,
  } as never);
}
const order = (patch: object = {}) =>
  vi.mocked(getTicketOrderUseCase).mockResolvedValue({ order: { ...PURCHASE, ...patch } } as never);
const live = (status: string) =>
  vi.mocked(retrievePaymentIntentUseCase).mockResolvedValue({ status } as never);

const TICKETS = { type: 'purchase_waiting_tickets', id: 'ticket_order:ord-1' };

describe('o aviso da compra só sai se ela ainda espera o pagamento (D56)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    order();
    live('requires_payment_method');
  });

  it('os outros avisos saem sem consultar nada', async () => {
    await expect(stillTrue({ type: 'ticket_received' })).resolves.toBe(true);
    expect(getTicketOrderUseCase).not.toHaveBeenCalled();
    expect(retrievePaymentIntentUseCase).not.toHaveBeenCalled();
  });

  it('esperando, recusado ou com o QR do Pix aberto: sai', async () => {
    await expect(stillTrue(TICKETS)).resolves.toBe(true);
    order({ status: 'payment_failed' });
    live('requires_action');
    await expect(stillTrue(TICKETS)).resolves.toBe(true);
  });

  it('reserva: confere a própria reserva', async () => {
    const entry = { type: 'purchase_waiting_booking', id: 'booking:bk-1' };
    vi.mocked(getBookingUseCase).mockResolvedValue(PURCHASE as never);
    await expect(stillTrue(entry)).resolves.toBe(true);
    expect(getBookingUseCase).toHaveBeenCalledWith('bk-1');
    vi.mocked(getBookingUseCase).mockResolvedValue({ ...PURCHASE, status: 'confirmed' } as never);
    await expect(stillTrue(entry)).resolves.toBe(false);
    vi.mocked(getBookingUseCase).mockResolvedValue(null as never);
    await expect(stillTrue(entry)).resolves.toBe(false);
  });

  it.each([
    ['paga', { status: 'paid' }],
    ['liberada', { status: 'expired' }],
    ['com o prazo vencido', { expiresAt: '2026-12-24T13:56:00.000Z' }],
    ['sem pagamento criado', { paymentIntentId: undefined }],
  ])('compra %s: não sai', async (_name, patch) => {
    order(patch);
    await expect(stillTrue(TICKETS)).resolves.toBe(false);
  });

  it.each(['processing', 'succeeded'])('pagamento já %s no Stripe: não sai', async (status) => {
    live(status);
    await expect(stillTrue(TICKETS)).resolves.toBe(false);
  });

  it('sem resposta do Stripe, não pede de novo um pagamento que pode ter sido feito', async () => {
    vi.mocked(retrievePaymentIntentUseCase).mockRejectedValue(new Error('fora'));
    await expect(stillTrue(TICKETS)).resolves.toBe(false);
  });
});
