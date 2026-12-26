import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { BookingSummary } from '../../types/bookings';

vi.mock('./BookingCheckInPass', () => ({ BookingCheckInPass: () => <p>código PASS</p> }));

import { MyBookingDetail } from './MyBookingDetail';

function booking(overrides: Partial<BookingSummary> = {}): BookingSummary {
  return {
    id: 'bk1',
    code: 'UG-7K4M-9XWR',
    offerId: 'of1',
    slotId: 'sl1',
    guideItemId: 'it1',
    kind: 'rental',
    status: 'confirmed',
    lines: [{ priceOptionId: 'quad', quantity: 1, unitAmountMinor: 45000 }],
    participantsCount: 1,
    subtotalMinor: 45000,
    discountMinor: 0,
    serviceFeeMinor: 0,
    paymentFeeMinor: 0,
    paymentMethod: null,
    totalMinor: 45000,
    expiresAt: null,
    offer: {
      title: 'Quadriciclo Lagoa',
      startsAt: '2099-12-26T12:00:00.000Z',
      durationMinutes: 480,
      meetingPoint: 'Rua do Forró, 20',
      cancellationPolicy: 'moderate',
      timeZone: 'America/Fortaleza',
      city: 'Jijoca de Jericoacoara',
    },
    cancellation: null,
    rescheduledAt: null,
    pickupAddress: null,
    checkIns: [],
    businessName: 'Aventura Preá',
    sellingUnit: 'group',
    groupMaxPeople: 2,
    requiresParticipantNames: false,
    arrivedAt: null,
    serviceStartedAt: null,
    arrivalResponse: null,
    providerAbsence: null,
    serviceConfirmation: null,
    createdAt: '2026-10-01T12:00:00.000Z',
    ...overrides,
  };
}

/** O valor de cada linha pelo rótulo. */
const rows = () =>
  Object.fromEntries(
    screen
      .getAllByRole('term')
      .map((term) => [
        term.textContent,
        within(term.parentElement as HTMLElement).getByRole('definition').textContent,
      ])
  );

describe('Minha reserva (D54)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('aluguel diz a retirada e a devolução na hora do lugar, e o total pago', () => {
    render(<MyBookingDetail booking={booking()} />);
    expect(screen.getByText('UG-7K4M-9XWR')).toBeTruthy();
    const values = rows();
    // 12:00 UTC é 9:00 em Fortaleza; 8 horas depois, 17:00.
    expect(values.Retirada).toContain('09:00');
    expect(values.Devolução).toContain('17:00');
    expect(values['Total pago']).toMatch(/^R\$\s450,00$/);
    expect(values).not.toHaveProperty(i18n.t('bookings.buyer.detail.whenLabel'));
  });

  it('passeio fala só do horário; aluguel sem duração não inventa a devolução', () => {
    const { unmount } = render(<MyBookingDetail booking={booking({ kind: 'tour' })} />);
    expect(rows()).toHaveProperty(i18n.t('bookings.buyer.detail.whenLabel'));
    expect(rows()).not.toHaveProperty('Devolução');
    unmount();
    const open = booking();
    render(
      <MyBookingDetail
        booking={{ ...open, offer: { ...open.offer, durationMinutes: undefined } as never }}
      />
    );
    expect(rows()).toHaveProperty('Retirada');
    expect(rows()).not.toHaveProperty('Devolução');
  });

  it('sem pagamento confirmado ou de graça, não diz "Total pago"', () => {
    const { unmount } = render(
      <MyBookingDetail booking={booking({ status: 'pending_payment' })} />
    );
    expect(rows()).not.toHaveProperty('Total pago');
    unmount();
    render(<MyBookingDetail booking={booking({ totalMinor: 0 })} />);
    expect(rows()).not.toHaveProperty('Total pago');
  });
});
