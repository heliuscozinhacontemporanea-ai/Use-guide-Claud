import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { ApiRequestError } from '../../../../shared/infrastructure/firebase/apiResponse';
import { keepChoice } from '../../../../shared/utils/keptChoice';
import { purchaseCheckout } from '../../../../test/purchaseCheckout';
import type { PublicOffer } from '../../types/bookings';
import { BookingOfferPanel } from './BookingOfferPanel';

const m = vi.hoisted(() => ({
  offers: vi.fn(),
  slots: vi.fn(),
  create: vi.fn(),
  status: vi.fn(),
  resume: vi.fn(),
  expire: vi.fn(),
}));
vi.mock('../../application/usecases/listPublishedOffersForItemUseCase', () => ({
  listPublishedOffersForItemUseCase: m.offers,
}));
vi.mock('../../application/usecases/listAvailableSlotsUseCase', () => ({
  listAvailableSlotsUseCase: m.slots,
}));
vi.mock('../../application/usecases/createBookingUseCase', () => ({
  createBookingUseCase: m.create,
}));
vi.mock('../../application/usecases/getBookingPaymentStatusUseCase', () => ({
  getBookingPaymentStatusUseCase: m.status,
}));
vi.mock('../../application/usecases/resumeBookingPaymentUseCase', () => ({
  resumeBookingPaymentUseCase: m.resume,
}));
vi.mock('../../application/usecases/expireBookingUseCase', () => ({
  expireBookingUseCase: m.expire,
}));

const slot = { id: 's1', startsAt: '2030-01-09T11:00:00.000Z', available: 8 };
const offer = {
  id: 'of1',
  guideItemId: 'it1',
  kind: 'private_entry',
  status: 'published',
  title: { 'pt-BR': 'Entrada do mirante' },
  pricing: {
    currency: 'BRL',
    priceOptions: [{ id: 'adult', label: { 'pt-BR': 'Adulto' }, unitAmountMinor: 5000 }],
  },
  cancellationPolicy: 'moderate',
  maxParticipantsPerBooking: 6,
  requiresParticipantNames: false,
  updatedAt: '',
} as unknown as PublicOffer;

const status = (outcome: string) => ({
  id: 'bk1',
  code: 'UG-7K4M-9XWR',
  outcome,
  itemId: 'it1',
  title: 'Entrada do mirante',
  totalMinor: 15000,
  expiresAt: new Date(Date.now() + 600_000).toISOString(),
  serverNow: new Date().toISOString(),
  timeZone: null,
  city: null,
});

const onChosen = vi.fn();
function show(isAuthenticated = true) {
  const panel = (signedIn: boolean) => (
    <BookingOfferPanel
      guideItemId="it1"
      isAuthenticated={signedIn}
      onRequireLogin={vi.fn()}
      onViewMyBookings={vi.fn()}
      onViewPurchases={vi.fn()}
      onChosen={onChosen}
      renderPaymentElement={() => <p>Formulário</p>}
    />
  );
  const view = render(panel(isAuthenticated));
  return { signIn: () => view.rerender(panel(true)) };
}
const quantity = () => screen.findByRole('button', { name: 'Adicionar Adulto' });
const pay = async () => {
  fireEvent.click(screen.getByRole('checkbox'));
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Continuar' })));
};

describe('reserva que continua de onde parou (D56)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    sessionStorage.clear();
    window.history.replaceState(null, '');
    await i18n.changeLanguage('pt-BR');
    m.offers.mockResolvedValue([offer]);
    m.slots.mockResolvedValue([slot]);
    m.expire.mockResolvedValue(undefined);
    m.create.mockResolvedValue({
      bookingId: 'bk1',
      status: 'pending_payment',
      clientSecret: 'cs',
      totalMinor: 15000,
      expiresAt: status('confirming').expiresAt,
      checkout: purchaseCheckout(),
    });
    m.status.mockResolvedValue(status('confirming'));
  });

  it('a escolha guardada abre direto nos dados, com a mesma quantidade', async () => {
    keepChoice('booking-of1', { slot, quantities: { adult: 3 } });
    show();
    await quantity();
    expect(screen.getByText('3')).toBeTruthy();
    expect(sessionStorage).toHaveLength(0);
    // A etapa já foi contada na primeira vez.
    expect(onChosen).not.toHaveBeenCalled();
  });

  it('visitante: a escolha espera a pessoa entrar', async () => {
    keepChoice('booking-of1', { slot, quantities: { adult: 3 } });
    const { signIn } = show(false);
    await screen.findByRole('button', { name: 'Reservar' });
    await act(() => new Promise((done) => setTimeout(done, 500)));
    expect(screen.queryByRole('button', { name: 'Adicionar Adulto' })).toBeNull();
    signIn();
    await quantity();
  });

  it('Reservar conta a etapa "escolheu"', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: /08:00/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reservar' }));
    await quantity();
    expect(onChosen).toHaveBeenCalledTimes(1);
  });

  it('o tempo acabou em "Pagar": "Reservar de novo" volta com a mesma escolha e guarda outra vaga', async () => {
    keepChoice('booking-of1', { slot, quantities: { adult: 3 } });
    show();
    await quantity();
    m.status.mockResolvedValue(status('expired'));
    await pay();
    fireEvent.click(await screen.findByRole('button', { name: 'Reservar de novo' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 3000 });
    expect(screen.getByText('3')).toBeTruthy();
    m.status.mockResolvedValue(status('confirming'));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Continuar' })));
    await waitFor(() => expect(m.create).toHaveBeenCalledTimes(2));
    const [first, second] = m.create.mock.calls.map(([sent]) => sent);
    expect(second.lines).toEqual(first.lines);
    expect(second.idempotencyKey).not.toBe(first.idempotencyKey);
  });

  it('a vaga acabou ao reservar: leva aos outros horários em vez de tentar de novo', async () => {
    keepChoice('booking-of1', { slot, quantities: { adult: 3 } });
    m.create.mockRejectedValue(new ApiRequestError('INSUFFICIENT_CAPACITY'));
    show();
    await quantity();
    await pay();
    const page = await screen.findByRole('dialog');
    expect(within(page).getByText('Não há vagas suficientes neste horário.')).toBeTruthy();
    fireEvent.click(within(page).getByRole('button', { name: 'Ver outros horários' }));
    expect(await screen.findByRole('button', { name: 'Reservar' })).toBeDisabled();
  });
});
