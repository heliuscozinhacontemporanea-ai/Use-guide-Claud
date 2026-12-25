import {
  BookingDomainError,
  type CreatePendingBookingInput,
  cancelPendingBookingUseCase,
  createPendingBookingUseCase,
} from '../../../domain/bookings';
import { countPurchaseStep } from '../purchases/countPurchaseStep';
import type { PurchaseCheckout } from '../purchases/purchaseCheckout';
import { loadBookingFeeConfig } from './loadBookingFeeConfig';
import { startBookingPayment } from './startBookingPayment';

export interface BookingBuyer {
  uid: string;
  admin: boolean;
  emailVerified: boolean;
}

export interface CreateBookingResult {
  bookingId: string;
  status: string;
  clientSecret: string;
  totalMinor: number;
  expiresAt: string | null;
  /** Resumo da tela de pagar (D56). */
  checkout: PurchaseCheckout;
}

/** Reserva as vagas e cria o pagamento na plataforma (D14). Quem confirma é o webhook. */
export async function createBookingApplicationUseCase(
  buyer: BookingBuyer,
  input: CreatePendingBookingInput
): Promise<CreateBookingResult> {
  // AGENTS.md §7.10 A07: e-mail verificado antes de comprar.
  if (!buyer.emailVerified) {
    throw new BookingDomainError('EMAIL_NOT_VERIFIED', 'Confirme seu e-mail antes de reservar.');
  }
  const booking = await createPendingBookingUseCase(
    { uid: buyer.uid, admin: buyer.admin },
    input,
    loadBookingFeeConfig()
  );
  await countPurchaseStep(
    { type: 'booking', id: booking.id, listingId: booking.guideItemId },
    'purchase_reserved'
  );

  try {
    const { clientSecret, checkout } = await startBookingPayment(booking);
    return {
      bookingId: booking.id,
      status: booking.status,
      clientSecret,
      totalMinor: booking.totalMinor,
      expiresAt: booking.expiresAt,
      checkout,
    };
  } catch (error) {
    // Sem pagamento criado, a vaga não pode ficar presa por 15 minutos.
    if (booking.status === 'pending_payment') {
      await cancelPendingBookingUseCase(booking.id, 'payment_init_failed').catch(() => undefined);
    }
    throw error;
  }
}
