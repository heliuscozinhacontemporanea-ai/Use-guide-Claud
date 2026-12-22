import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PurchasePaymentStatus } from '../../../../shared/hooks/usePaymentOutcome';
import { i18n } from '../../../../shared/i18n';
import type { PurchasePaymentSource } from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { bookingReference } from '../../utils/bookingReference';
import { BookingPaymentOutcome } from './BookingPaymentOutcome';

const BOOKING_ID = 'kX92mPq7LtR4vB8z';

const source = vi.hoisted(() => ({ value: null as PurchasePaymentSource | null }));
vi.mock('../../hooks/useBookingPaymentSource', () => ({
  useBookingPaymentSource: () => source.value,
}));

describe('BookingPaymentOutcome (D52)', () => {
  it('mostra o mesmo código que Minhas reservas e o painel do parceiro', async () => {
    await i18n.changeLanguage('pt-BR');
    const now = Date.now();
    const status: PurchasePaymentStatus = {
      id: BOOKING_ID,
      outcome: 'confirmed',
      itemId: 'item_1',
      title: 'Passeio de buggy ao Litoral Leste',
      totalMinor: 36000,
      expiresAt: new Date(now + 60_000).toISOString(),
      serverNow: new Date(now).toISOString(),
      timeZone: 'America/Fortaleza',
      city: 'Preá',
    };
    source.value = {
      load: async () => status,
      resume: async () => null,
      expire: async () => undefined,
    };
    render(
      <BookingPaymentOutcome
        bookingId={BOOKING_ID}
        renderPaymentElement={() => null}
        actions={{
          viewPurchase: vi.fn(),
          viewPurchases: vi.fn(),
          openListing: vi.fn(),
          chooseAgain: vi.fn(),
        }}
      />
    );
    expect(await screen.findByText(`#${bookingReference(BOOKING_ID)}`)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver minhas reservas' })).toBeTruthy();
  });
});
