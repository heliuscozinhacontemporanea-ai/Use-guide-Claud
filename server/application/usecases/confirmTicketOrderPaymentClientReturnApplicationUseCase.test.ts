import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../domain/ticketing', async () => ({
  TicketingDomainError: (await import('../../domain/ticketing/errors/ticketingDomainError'))
    .TicketingDomainError,
  confirmTicketOrderPaymentUseCase: vi.fn(),
  getTicketOrderUseCase: vi.fn(),
  markTicketOrderPaymentFailedUseCase: vi.fn(),
}));
vi.mock('../../domain/payment', async () => ({
  PaymentDomainError: (await import('../../domain/payment/errors/paymentDomainError'))
    .PaymentDomainError,
  retrievePaymentIntentUseCase: vi.fn(),
  updatePaymentTransactionStatusUseCase: vi.fn(),
}));

import { retrievePaymentIntentUseCase } from '../../domain/payment';
import {
  confirmTicketOrderPaymentUseCase,
  getTicketOrderUseCase,
  TicketingDomainError,
} from '../../domain/ticketing';
import { confirmTicketOrderPaymentClientReturnApplicationUseCase as confirmReturn } from './confirmTicketOrderPaymentClientReturnApplicationUseCase';

const ORDER = {
  id: 'ord-1',
  buyerId: 'b1',
  status: 'pending_payment',
  paymentIntentId: 'pi_1',
  totalMinor: 11000,
};
const BUYER = { uid: 'b1' };
const PARAMS = { orderId: 'ord-1', paymentIntentId: 'pi_1' };

describe('o app volta do pagamento (D52)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getTicketOrderUseCase).mockResolvedValue({ order: ORDER, tickets: [] } as never);
    vi.mocked(retrievePaymentIntentUseCase).mockResolvedValue({
      id: 'pi_1',
      status: 'succeeded',
      amountMinor: 11000,
      paymentMethodType: 'card',
    } as never);
  });

  it('confirma com o valor que o Stripe recebeu', async () => {
    vi.mocked(confirmTicketOrderPaymentUseCase).mockResolvedValue({
      order: { ...ORDER, status: 'paid' },
      tickets: [{ id: 't1' }],
    } as never);
    await expect(confirmReturn(BUYER, PARAMS)).resolves.toMatchObject({
      order: { status: 'paid' },
      tickets: [{ id: 't1' }],
    });
    expect(confirmTicketOrderPaymentUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: 'ord-1', paymentIntentId: 'pi_1', amountMinor: 11000 })
    );
  });

  it('pagamento de outra compra não confirma este pedido, nem é consultado', async () => {
    await expect(
      confirmReturn(BUYER, { ...PARAMS, paymentIntentId: 'pi_outro' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(confirmReturn({ uid: 'outra' }, PARAMS)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(retrievePaymentIntentUseCase).not.toHaveBeenCalled();
  });

  it('pagamento atrasado sem lugar: devolve o pedido como está, e o webhook faz a devolução', async () => {
    vi.mocked(confirmTicketOrderPaymentUseCase).mockRejectedValueOnce(
      new TicketingDomainError('LATE_PAYMENT_REJECTED', 'x')
    );
    await expect(confirmReturn(BUYER, PARAMS)).resolves.toMatchObject({
      order: { status: 'pending_payment' },
    });
  });

  it('pedido já pago não consulta o Stripe de novo', async () => {
    vi.mocked(getTicketOrderUseCase).mockResolvedValue({
      order: { ...ORDER, status: 'paid', paidAt: '2026-12-01T00:00:00.000Z' },
      tickets: [],
    } as never);
    await confirmReturn(BUYER, PARAMS);
    expect(retrievePaymentIntentUseCase).not.toHaveBeenCalled();
  });
});
