import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { ApiRequestError } from '../../../../shared/infrastructure/firebase/apiResponse';
import { createPurchaseAttempt } from '../../../../shared/utils/purchaseAttempt';
import { useBookingCheckout } from '../../hooks/useBookingCheckout';
import type { PublicOffer } from '../../types/bookings';
import { previewRefund } from '../../utils/refundPreview';
import { BookingOfferPanel } from './BookingOfferPanel';
import { QuantitySelector } from './QuantitySelector';
import { SlotPicker } from './SlotPicker';

vi.mock('../../../../shared/hooks/usePlatformFees', async () => ({
  usePlatformFees: (await import('../../../../test/platformFees')).testPlatformFees,
}));
vi.mock('../../application/usecases/listAvailableSlotsUseCase', () => ({
  listAvailableSlotsUseCase: vi.fn(),
}));
vi.mock('../../application/usecases/createBookingUseCase', () => ({
  createBookingUseCase: vi.fn(),
}));
vi.mock('../../application/usecases/releaseBookingUseCase', () => ({
  releaseBookingUseCase: vi.fn(),
}));
vi.mock('../../application/usecases/getBookingUseCase', () => ({ getBookingUseCase: vi.fn() }));
vi.mock('../../application/usecases/listPublishedOffersForItemUseCase', () => ({
  listPublishedOffersForItemUseCase: vi.fn(),
}));

import { createBookingUseCase } from '../../application/usecases/createBookingUseCase';
import { listAvailableSlotsUseCase } from '../../application/usecases/listAvailableSlotsUseCase';
import { listPublishedOffersForItemUseCase } from '../../application/usecases/listPublishedOffersForItemUseCase';
import { releaseBookingUseCase } from '../../application/usecases/releaseBookingUseCase';

const OPTIONS = [
  { id: 'adult', label: { 'pt-BR': 'Adulto' }, unitAmountMinor: 10000 },
  { id: 'child', label: { 'pt-BR': 'Criança' }, unitAmountMinor: 5000, maxQuantity: 1 },
];
const SALE = { family: 'services', mode: 'pass_to_buyer' } as const;
const STARTS_AT = '2026-11-10T11:00:00.000Z';

describe('componentes de compra', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('pt-BR');
  });

  it('SlotPicker desabilita horários esgotados', async () => {
    vi.mocked(listAvailableSlotsUseCase).mockResolvedValue([
      { id: 's1', startsAt: '2026-11-10T11:00:00.000Z', available: 0 },
      { id: 's2', startsAt: '2026-11-10T17:00:00.000Z', available: 3 },
    ]);
    render(<SlotPicker offerId="offer-1" selectedId={null} onSelect={vi.fn()} />);
    const soldOut = await screen.findByRole('button', { name: /Esgotado/ });
    expect((soldOut as HTMLButtonElement).disabled).toBe(true);
    // O horário com vaga fica ativo; a lista mostra só o dia e a hora (print de 2026-11-10).
    const open = screen.getAllByRole('button').find((button) => !button.hasAttribute('aria-label'));
    expect((open as HTMLButtonElement).disabled).toBe(false);
  });

  it('QuantitySelector respeita o limite total e o máximo da opção', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <QuantitySelector
        options={OPTIONS}
        sale={SALE}
        startsAt={STARTS_AT}
        maxParticipants={2}
        value={{ adult: 2 }}
        onChange={onChange}
      />
    );
    expect(
      (screen.getByRole('button', { name: 'Adicionar Adulto' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Adicionar Criança' }) as HTMLButtonElement).disabled
    ).toBe(true);
    rerender(
      <QuantitySelector
        options={OPTIONS}
        sale={SALE}
        startsAt={STARTS_AT}
        maxParticipants={4}
        value={{ child: 1 }}
        onChange={onChange}
      />
    );
    expect(
      (screen.getByRole('button', { name: 'Adicionar Criança' }) as HTMLButtonElement).disabled
    ).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Adulto' }));
    expect(onChange).toHaveBeenCalledWith({ child: 1, adult: 1 });
  });

  it('QuantitySelector usa o singular quando cabe uma pessoa só', () => {
    const props = {
      options: OPTIONS,
      sale: SALE,
      startsAt: STARTS_AT,
      value: {},
      onChange: vi.fn(),
    };
    const { rerender } = render(<QuantitySelector {...props} maxParticipants={1} />);
    expect(screen.getByText('Máximo de 1 participante por reserva.')).toBeTruthy();
    rerender(<QuantitySelector {...props} maxParticipants={2} />);
    expect(screen.getByText('Máximo de 2 participantes por reserva.')).toBeTruthy();
  });

  it('atração sem oferta publicada não mostra painel de reserva', async () => {
    vi.mocked(listPublishedOffersForItemUseCase).mockResolvedValue([]);
    const { container } = render(
      <BookingOfferPanel
        guideItemId="sight-public"
        isAuthenticated
        onRequireLogin={vi.fn()}
        onViewMyBookings={vi.fn()}
        onViewPurchases={vi.fn()}
        renderPayment={() => null}
      />
    );
    await waitFor(() =>
      expect(listPublishedOffersForItemUseCase).toHaveBeenCalledWith('sight-public')
    );
    expect(container.innerHTML).toBe('');
  });

  it('oferta publicada mostra a política de cancelamento antes da compra', async () => {
    const offer: PublicOffer = {
      id: 'offer-1',
      guideItemId: 'tour-1',
      kind: 'tour',
      status: 'published',
      title: { 'pt-BR': 'Passeio de buggy', en: 'Buggy tour' },
      pricing: { currency: 'BRL', priceOptions: OPTIONS },
      serviceFeeMode: 'pass_to_buyer',
      cancellationPolicy: 'moderate',
      maxParticipantsPerBooking: 6,
      requiresParticipantNames: false,
      updatedAt: '',
    };
    vi.mocked(listPublishedOffersForItemUseCase).mockResolvedValue([offer]);
    vi.mocked(listAvailableSlotsUseCase).mockResolvedValue([]);
    await i18n.changeLanguage('en');
    render(
      <BookingOfferPanel
        guideItemId="tour-1"
        isAuthenticated
        onRequireLogin={vi.fn()}
        onViewMyBookings={vi.fn()}
        onViewPurchases={vi.fn()}
        renderPayment={() => null}
      />
    );
    // Uma oferta só: o cartão abre com "Choose" e a duração, sem repetir o nome do anúncio.
    expect(await screen.findByText('Cancellation')).toBeTruthy();
    expect(
      screen.getByText(/Full refund up to 5 days before the start; 50% up to 24 h before/)
    ).toBeTruthy();
    await i18n.changeLanguage('pt-BR');
  });
});

describe('useBookingCheckout', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reenviar usa a mesma chave; "tentar novamente" gera outra', async () => {
    vi.mocked(createBookingUseCase).mockRejectedValue(new ApiRequestError('INSUFFICIENT_CAPACITY'));
    const attempt = createPurchaseAttempt();
    const { result } = renderHook(() => useBookingCheckout(attempt));
    const request = {
      offerId: 'o',
      slotId: 's',
      lines: [{ priceOptionId: 'adult', quantity: 1 }],
      participants: [],
      acceptedTermsVersion: '2026-10-25',
    };
    await act(async () => {
      await result.current.start(request);
    });
    await act(async () => {
      await result.current.start(request);
    });
    const [first, second] = vi
      .mocked(createBookingUseCase)
      .mock.calls.map((call) => call[0].idempotencyKey);
    expect(first).toBe(second);
    act(() => result.current.reset());
    await act(async () => {
      await result.current.start(request);
    });
    expect(vi.mocked(createBookingUseCase).mock.calls[2]![0].idempotencyKey).not.toBe(first);
    expect(result.current.error).toEqual({
      code: 'INSUFFICIENT_CAPACITY',
      text: 'Não há vagas suficientes neste horário.',
    });
  });

  describe('voltar do pagamento (B137)', () => {
    const choice = (quantity: number) => ({
      offerId: 'o',
      slotId: 's',
      lines: [{ priceOptionId: 'adult', quantity }],
      participants: [],
      acceptedTermsVersion: '2026-10-25',
    });
    /** O passo do pagamento é montado de novo a cada ida; a tentativa fica com quem monta os passos. */
    const pay = async (attempt: ReturnType<typeof createPurchaseAttempt>, quantity: number) => {
      const { result } = renderHook(() => useBookingCheckout(attempt));
      await act(() => result.current.start(choice(quantity)));
      return result.current;
    };
    const calls: string[] = [];
    beforeEach(() => {
      calls.length = 0;
      vi.mocked(releaseBookingUseCase).mockImplementation(
        async (id) => void calls.push(`solta ${id}`)
      );
      vi.mocked(createBookingUseCase).mockImplementation(async ({ lines }) => {
        calls.push(`reserva ${lines[0]?.quantity}`);
        return { bookingId: `bk-${lines[0]?.quantity}`, status: 'pending_payment' } as never;
      });
    });

    it('mesma escolha: reabre a reserva, sem soltar', async () => {
      const attempt = createPurchaseAttempt();
      await pay(attempt, 1);
      await pay(attempt, 1);
      expect(calls).toEqual(['reserva 1', 'reserva 1']);
    });

    it('outra escolha: solta a primeira vaga antes de guardar a nova, uma vez só', async () => {
      const attempt = createPurchaseAttempt();
      await pay(attempt, 1);
      await pay(attempt, 2);
      await pay(attempt, 3);
      expect(calls).toEqual(['reserva 1', 'solta bk-1', 'reserva 2', 'solta bk-2', 'reserva 3']);
    });

    it('a anterior já foi paga: avisa e não guarda outra vaga', async () => {
      const attempt = createPurchaseAttempt();
      await pay(attempt, 1);
      vi.mocked(releaseBookingUseCase).mockRejectedValue(
        new ApiRequestError('PAYMENT_ALREADY_STARTED')
      );
      const { error, status } = await pay(attempt, 2);
      expect(status).toBe('failed');
      expect(error?.text).toContain('já foi feito ou está em análise');
      expect(calls).toEqual(['reserva 1']);
    });

    it('sem internet para soltar: a compra nova segue, e a antiga vence sozinha', async () => {
      const attempt = createPurchaseAttempt();
      await pay(attempt, 1);
      vi.mocked(releaseBookingUseCase).mockRejectedValue(new ApiRequestError('INTERNAL_ERROR'));
      expect((await pay(attempt, 2)).status).toBe('ready');
      expect(calls).toEqual(['reserva 1', 'reserva 2']);
    });
  });
});

describe('previewRefund', () => {
  const startsAt = '2026-11-10T11:00:00.000Z';
  const booking = (
    cancellationPolicy: 'moderate' | 'none',
    createdAt = '2026-10-01T12:00:00.000Z',
    rescheduledAt: string | null = null
  ) => ({
    kind: 'tour' as const,
    totalMinor: 20000,
    serviceFeeMinor: 0,
    paymentFeeMinor: 0,
    createdAt,
    rescheduledAt,
    offer: {
      title: 'Passeio',
      startsAt,
      durationMinutes: null,
      meetingPoint: null,
      cancellationPolicy,
    },
  });

  it('segue a política gravada fora do arrependimento: 100%, 50% e 0%', () => {
    expect(previewRefund(booking('moderate'), new Date('2026-11-04T11:00:00.000Z'))).toMatchObject({
      percent: 100,
      refundMinor: 20000,
    });
    // 50% vale até 24 h antes do início.
    expect(previewRefund(booking('moderate'), new Date('2026-11-08T11:00:00.000Z'))).toMatchObject({
      percent: 50,
      refundMinor: 10000,
      reason: 'policy',
      until: '2026-11-09T11:00:00.000Z',
    });
    expect(previewRefund(booking('moderate'), new Date('2026-11-10T00:00:00.000Z'))).toMatchObject({
      percent: 0,
      refundMinor: 0,
      reason: 'none',
      until: null,
    });
  });

  it('reagendada: até 7 dias depois do aviso devolve tudo (D16)', () => {
    expect(
      previewRefund(
        booking('none', '2026-10-01T12:00:00.000Z', '2026-11-08T00:00:00.000Z'),
        new Date('2026-11-09T00:00:00.000Z')
      )
    ).toMatchObject({ percent: 100, refundMinor: 20000 });
  });

  it('arrependimento devolve tudo mesmo sem reembolso na política', () => {
    expect(
      previewRefund(
        booking('none', '2026-11-05T11:00:00.000Z'),
        new Date('2026-11-06T11:00:00.000Z')
      )
    ).toMatchObject({ percent: 100, refundMinor: 20000 });
  });
});
