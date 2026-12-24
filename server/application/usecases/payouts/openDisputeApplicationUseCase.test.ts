import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/payment', () => ({
  getPaymentReferenceUseCase: vi.fn(),
  holdPayoutForDisputeUseCase: vi.fn(),
  updatePaymentTransactionStatusUseCase: vi.fn(),
}));
vi.mock('../../../domain/ticketing', () => ({ markTicketOrderDisputedUseCase: vi.fn() }));
vi.mock('../../../domain/bookings', () => ({
  BookingDomainError: class extends Error {},
  markBookingDisputedUseCase: vi.fn(),
}));

import { BookingDomainError, markBookingDisputedUseCase } from '../../../domain/bookings';
import {
  getPaymentReferenceUseCase,
  holdPayoutForDisputeUseCase,
  updatePaymentTransactionStatusUseCase,
} from '../../../domain/payment';
import { markTicketOrderDisputedUseCase } from '../../../domain/ticketing';
import {
  openDisputeApplicationUseCase,
  reapplyOpenDisputeApplicationUseCase,
} from './openDisputeApplicationUseCase';

const reference = (referenceType: string, status = 'succeeded') =>
  vi.mocked(getPaymentReferenceUseCase).mockResolvedValue({
    referenceType,
    referenceId: 'ref_1',
    status,
    payerUid: 'b1',
    amountMinor: 1,
  });

describe('contestação aberta', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(markBookingDisputedUseCase).mockResolvedValue({} as never);
  });

  it('ingresso: segura o repasse, marca o pagamento e trava o pedido', async () => {
    reference('ticket_order');
    await openDisputeApplicationUseCase('pi_1');
    expect(holdPayoutForDisputeUseCase).toHaveBeenCalledWith('pi_1');
    expect(updatePaymentTransactionStatusUseCase).toHaveBeenCalledWith('pi_1', 'disputed');
    expect(markTicketOrderDisputedUseCase).toHaveBeenCalledWith('ref_1');
    expect(markBookingDisputedUseCase).not.toHaveBeenCalled();
  });

  it('reserva que não pode mudar de situação não derruba o aviso; outra falha faz o Stripe reenviar', async () => {
    reference('booking');
    vi.mocked(markBookingDisputedUseCase).mockRejectedValueOnce(
      Object.assign(Object.create(BookingDomainError.prototype), { message: 'x' })
    );
    await expect(openDisputeApplicationUseCase('pi_1')).resolves.toBeUndefined();
    vi.mocked(markBookingDisputedUseCase).mockRejectedValueOnce(new Error('banco fora'));
    await expect(openDisputeApplicationUseCase('pi_1')).rejects.toThrow('banco fora');
  });

  it('contestação que chegou antes do pagamento é aplicada de novo depois de confirmar', async () => {
    reference('ticket_order', 'disputed');
    await reapplyOpenDisputeApplicationUseCase('pi_1');
    expect(holdPayoutForDisputeUseCase).toHaveBeenCalledWith('pi_1');
    expect(markTicketOrderDisputedUseCase).toHaveBeenCalledWith('ref_1');
  });

  it('pagamento sem contestação não muda nada', async () => {
    reference('ticket_order');
    await reapplyOpenDisputeApplicationUseCase('pi_1');
    expect(holdPayoutForDisputeUseCase).not.toHaveBeenCalled();
  });
});
