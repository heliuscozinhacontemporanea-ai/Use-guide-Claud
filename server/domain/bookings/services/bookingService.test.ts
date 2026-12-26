import { describe, expect, it, vi } from 'vitest';
import { BUYER_TERMS_VERSION } from '../../../shared/kernel/legalTerms';
import { InMemoryBookingsAdapter } from '../adapters/inMemoryBookingsAdapter';
import type { BookableOffer } from '../types/bookingTypes';
import { BookingPaymentService } from './bookingPaymentService';
import { BookingService, type CreatePendingBookingInput } from './bookingService';

vi.mock('../../promotions', async () => {
  const { computePromoDiscount } = await vi.importActual<
    typeof import('../../promotions/utils/computePromoDiscount')
  >('../../promotions/utils/computePromoDiscount');
  return {
    computePromoDiscount,
    getPromoCodeForCheckoutUseCase: vi.fn(),
    reservePromoUseUseCase: vi.fn(),
    releasePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
    restorePromoUseUseCase: vi.fn().mockResolvedValue(undefined),
  };
});

import {
  getPromoCodeForCheckoutUseCase,
  releasePromoUseUseCase,
  reservePromoUseUseCase,
} from '../../promotions';
import { TEST_FEES } from '../../../test/fees';

const BUYER = { uid: 'buyer-1', admin: false };
const FEES = TEST_FEES;

const STARTS_AT = '2026-11-10T11:00:00.000Z';

function buildOffer(overrides: Partial<BookableOffer> = {}): BookableOffer {
  return {
    id: 'offer-1',
    guideItemId: 'item-1',
    ownerId: 'partner-1',
    partnerId: 'partner-1',
    kind: 'tour',
    title: { 'pt-BR': 'Passeio' },
    serviceFeeMode: 'absorb',
    status: 'published',
    pricing: {
      currency: 'BRL',
      priceOptions: [{ id: 'adult', label: { 'pt-BR': 'Adulto' }, unitAmountMinor: 10000 }],
    },
    durationMinutes: 120,
    cancellationPolicy: 'moderate',
    maxParticipantsPerBooking: 6,
    requiresParticipantNames: false,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

function setup(
  options: {
    now?: string;
    capacity?: number;
    offer?: Partial<BookableOffer>;
    listingPublished?: boolean;
  } = {}
) {
  const port = new InMemoryBookingsAdapter();
  port.offers.set('offer-1', buildOffer(options.offer));
  for (const id of ['slot-1', 'slot-other']) {
    port.slots.set(id, {
      id,
      offerId: id === 'slot-1' ? 'offer-1' : 'offer-2',
      startsAt: STARTS_AT,
      capacityTotal: options.capacity ?? 4,
      capacityReserved: 0,
      capacitySold: 0,
      status: 'open',
      createdAt: '',
      updatedAt: '',
    });
  }
  let now = new Date(options.now ?? '2026-11-01T12:00:00.000Z');
  const items = {
    getItem: async () => ({
      id: 'item-1',
      ownerId: 'partner-1',
      partnerId: 'partner-1',
      category: 'tour',
      name: 'Buggy',
      published: options.listingPublished ?? true,
    }),
  };
  const service = new BookingService(port, items, () => now);
  const setNow = (iso: string) => {
    now = new Date(iso);
  };
  const payments = new BookingPaymentService(port);
  /** Cobrança criada para a reserva e aprovada pelo valor dela. */
  const pay = async (bookingId: string, paymentIntentId = 'pi_1') => {
    await payments.registerPayment(bookingId, paymentIntentId);
    const amountMinor = port.bookings.get(bookingId)?.totalMinor ?? 0;
    return payments.confirmPayment(bookingId, { paymentIntentId, amountMinor });
  };
  return { port, service, payments, pay, setNow };
}

const INPUT: CreatePendingBookingInput = {
  offerId: 'offer-1',
  slotId: 'slot-1',
  lines: [{ priceOptionId: 'adult', quantity: 2 }],
  participants: [],
  idempotencyKey: 'key-12345',
  locale: 'pt-BR',
  acceptedTermsVersion: BUYER_TERMS_VERSION,
  contactPhone: '+5588998123456',
};

describe('contestação no banco (B136)', () => {
  const disputed = async (before: 'confirmed' | 'completed' | 'no_show' = 'confirmed') => {
    const app = setup();
    const { id } = await app.service.createPendingBooking(BUYER, INPUT, FEES);
    await app.pay(id);
    if (before !== 'confirmed') {
      await app.port.setBookingStatus({ bookingId: id, to: before, actorUid: 'x', reason: 'x' });
    }
    await app.service.markBookingDisputed(id);
    return { ...app, id };
  };

  it.each(['confirmed', 'completed', 'no_show'] as const)('ganha: volta a %s', async (before) => {
    const { service, port, id } = await disputed(before);
    expect(port.bookings.get(id)?.status).toBe('disputed');
    // O aviso repetido não apaga a situação de antes.
    await service.markBookingDisputed(id);
    const { booking, slotCanceledBy } = await service.restoreDisputedBooking(id);
    expect(booking.status).toBe(before);
    expect(booking.disputedFrom).toBeUndefined();
    expect(slotCanceledBy).toBeNull();
  });

  it('perdida: termina como reembolsada, e repetir ou encerrar uma que vale não muda nada', async () => {
    const { service, port, id } = await disputed();
    await service.endDisputedBooking(id);
    expect(port.bookings.get(id)?.status).toBe('refunded');
    await service.endDisputedBooking(id);
    expect(port.bookings.get(id)?.status).toBe('refunded');
    const active = await disputed();
    await active.service.restoreDisputedBooking(active.id);
    await active.service.endDisputedBooking(active.id);
    expect(active.port.bookings.get(active.id)?.status).toBe('confirmed');
  });

  it.each(['partner', 'admin'] as const)(
    'horário cancelado (%s) durante a contestação: avisa até o reembolso sair',
    async (by) => {
      const { service, port, id } = await disputed();
      await port.cancelSlot('slot-1', by);
      expect(await service.restoreDisputedBooking(id)).toMatchObject({ slotCanceledBy: by });
      await service.cancelBookingForCanceledSlot(id, 'system:webhook');
      expect(await service.restoreDisputedBooking(id)).toMatchObject({ slotCanceledBy: by });
      expect(port.bookings.get(id)?.cancellation?.refundAmountMinor).toBe(20000);
    }
  );

  it('horário remarcado: a contestada vai junto para a nova data; a já concluída não', async () => {
    const startsAt = '2026-11-12T11:00:00.000Z';
    const move = { slotId: 'slot-1', startsAt, actorUid: 'partner-1', reason: 'chuva' };
    const active = await disputed();
    await active.port.rescheduleSlot(move);
    const { booking } = await active.service.restoreDisputedBooking(active.id);
    expect(booking.offerSnapshot.startsAt).toBe(startsAt);
    const done = await disputed('completed');
    expect(await done.port.rescheduleSlot(move)).toEqual([]);
  });
});

describe('BookingService', () => {
  it('cupom (B1c): desconto no preço e na taxa, uso guardado uma vez e devolvido quando expira', async () => {
    const { service, port, setNow } = setup();
    vi.mocked(getPromoCodeForCheckoutUseCase).mockResolvedValue({
      promo: {
        id: 'pc1',
        type: 'percentage',
        percentage: 10,
        valueMinor: null,
        maxTicketsPerOrder: null,
      },
      optionIds: null,
    } as never);
    vi.mocked(reservePromoUseUseCase).mockResolvedValue('red_1');
    const booking = await service.createPendingBooking(
      BUYER,
      { ...INPUT, promoCode: 'verao10' },
      FEES
    );
    expect(getPromoCodeForCheckoutUseCase).toHaveBeenCalledWith({
      code: 'verao10',
      target: { kind: 'offer', id: 'offer-1' },
      buyerUid: 'buyer-1',
    });
    expect(booking).toMatchObject({
      subtotalMinor: 20000,
      discountMinor: 2000,
      totalMinor: 18000,
      // 15% de cada passeio, pelo preço com desconto; quem absorve é o parceiro (D57).
      platformFeeMinor: 2700,
      promoCodeId: 'pc1',
      promoRedemptionId: 'red_1',
    });
    // Repetir com a mesma chave devolve a mesma reserva, sem gastar outro uso.
    await service.createPendingBooking(BUYER, { ...INPUT, promoCode: 'verao10' }, FEES);
    expect(reservePromoUseUseCase).toHaveBeenCalledTimes(1);

    setNow('2026-11-01T12:20:00.000Z');
    await service.expireOverdueBookings();
    expect(releasePromoUseUseCase).toHaveBeenCalledWith('red_1');
    expect(port.slots.get('slot-1')?.capacityReserved).toBe(0);
  });

  it('conferir o cupom (D56): preço da escolha, sem guardar vaga nem gastar o cupom', async () => {
    const { service, port } = setup();
    vi.mocked(getPromoCodeForCheckoutUseCase).mockResolvedValue({
      promo: {
        id: 'pc1',
        code: 'VERAO10',
        type: 'percentage',
        percentage: 10,
        valueMinor: null,
        maxTicketsPerOrder: null,
      },
      optionIds: null,
    } as never);
    vi.mocked(reservePromoUseUseCase).mockClear();
    const { offerId, slotId, lines } = INPUT;
    await expect(
      service.quoteBooking(BUYER, { offerId, slotId, lines, promoCode: 'verao10' }, FEES)
    ).resolves.toEqual({
      subtotalMinor: 20000,
      discountMinor: 2000,
      serviceFeeMinor: 0,
      totalMinor: 18000,
      promo: { code: 'VERAO10', percentage: 10 },
    });
    expect(reservePromoUseUseCase).not.toHaveBeenCalled();
    expect(port.slots.get('slot-1')?.capacityReserved).toBe(0);
  });

  it('falha do app (D54): cancela com 100% e devolve a vaga, uma vez só; pendente é recusada', async () => {
    const { service, port, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await expect(
      service.cancelBookingByTeam(booking.id, 'staff-1', 'app_failure')
    ).rejects.toMatchObject({
      code: 'CANCELLATION_NOT_ALLOWED',
    });
    await pay(booking.id);
    const canceled = await service.cancelBookingByTeam(booking.id, 'staff-1', 'app_failure');
    expect(canceled).toMatchObject({
      status: 'canceled',
      cancellation: { by: 'system', refundPercent: 100, refundAmountMinor: booking.totalMinor },
    });
    const freed = port.slots.get('slot-1');
    await service.cancelBookingByTeam(booking.id, 'staff-1', 'app_failure');
    expect(port.slots.get('slot-1')).toEqual(freed);
    expect((freed?.capacitySold ?? 0) + (freed?.capacityReserved ?? 0)).toBe(0);
  });

  it('telefone na compra de passeio (D27): obrigatório, em E.164, apagado com o endereço', async () => {
    const { service } = setup();
    await expect(
      service.createPendingBooking(BUYER, { ...INPUT, contactPhone: undefined }, FEES)
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(
      service.createPendingBooking(BUYER, { ...INPUT, contactPhone: '88998123456' }, FEES)
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    expect(booking.contactPhone).toBe('+5588998123456');
    expect(booking.personalDataEraseAt).toBeTruthy();
  });

  it('cria reserva pendente com preço do backend, vagas reservadas e prazo de 15 min', async () => {
    const { service, port } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    expect(booking).toMatchObject({
      status: 'pending_payment',
      totalMinor: 20000,
      platformFeeMinor: 3000,
      sellerPartnerId: 'partner-1',
      expiresAt: '2026-11-01T12:15:00.000Z',
    });
    expect(port.slots.get('slot-1')?.capacityReserved).toBe(2);
  });

  it('recusa sem o aceite da versão atual dos termos e grava a versão aceita (D15)', async () => {
    const { service } = setup();
    await expect(
      service.createPendingBooking(BUYER, { ...INPUT, acceptedTermsVersion: 'antiga' }, FEES)
    ).rejects.toMatchObject({ code: 'TERMS_NOT_ACCEPTED' });
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    expect(booking.termsAcceptance).toEqual({
      version: BUYER_TERMS_VERSION,
      acceptedAt: '2026-11-01T12:00:00.000Z',
    });
  });

  it('mesma chave de idempotência devolve a mesma reserva sem reservar de novo', async () => {
    const { service, port } = setup();
    const first = await service.createPendingBooking(BUYER, INPUT, FEES);
    const second = await service.createPendingBooking(BUYER, INPUT, FEES);
    expect(second.id).toBe(first.id);
    expect(port.slots.get('slot-1')?.capacityReserved).toBe(2);
  });

  it('horário de outra oferta → VALIDATION_ERROR; vagas insuficientes → 409', async () => {
    const { service } = setup({ capacity: 1 });
    await expect(
      service.createPendingBooking(BUYER, { ...INPUT, slotId: 'slot-other' }, FEES)
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(service.createPendingBooking(BUYER, INPUT, FEES)).rejects.toMatchObject({
      code: 'INSUFFICIENT_CAPACITY',
      statusCode: 409,
    });
  });

  it('exige um nome por participante quando a oferta pede', async () => {
    const { service } = setup({ offer: { requiresParticipantNames: true } });
    await expect(
      service.createPendingBooking(BUYER, { ...INPUT, participants: [{ name: 'Ana' }] }, FEES)
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const booking = await service.createPendingBooking(
      BUYER,
      { ...INPUT, participants: [{ name: 'Ana' }, { name: 'Bia' }] },
      FEES
    );
    expect(booking.status).toBe('pending_payment');
  });

  it('terceiro não vê a reserva (404); comprador e parceiro vendedor veem', async () => {
    const { service } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await expect(
      service.getBookingForActor({ uid: 'intruso', admin: false }, booking.id)
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(service.getBookingForActor(BUYER, booking.id)).resolves.toBeTruthy();
    await expect(
      service.getBookingForActor({ uid: 'partner-1', admin: false }, booking.id)
    ).resolves.toBeTruthy();
  });

  it('confirmação move vagas de reservadas para vendidas e é idempotente', async () => {
    const { service, port, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    await pay(booking.id);
    expect(port.slots.get('slot-1')).toMatchObject({ capacityReserved: 0, capacitySold: 2 });
    expect(port.bookings.get(booking.id)?.status).toBe('confirmed');
  });

  it('expiração devolve as vagas; pagamento tardio sem vaga é recusado', async () => {
    const { service, port, setNow, pay } = setup({ capacity: 2 });
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    setNow('2026-11-01T12:16:00.000Z');
    await expect(service.expireOverdueBookings()).resolves.toHaveLength(1);
    expect(port.slots.get('slot-1')?.capacityReserved).toBe(0);
    const other = await service.createPendingBooking({ uid: 'buyer-2', admin: false }, INPUT, FEES);
    await pay(other.id, 'pi_2');
    await expect(pay(booking.id)).rejects.toMatchObject({
      code: 'LATE_PAYMENT_REJECTED',
    });
  });

  it('expirar uma reserva só vale depois do prazo e enquanto ela espera pagamento (D52)', async () => {
    const { service, port, setNow, pay } = setup();
    const open = await service.createPendingBooking(BUYER, INPUT, FEES);
    await expect(service.expireOverdueBooking(open.id)).resolves.toBeNull();
    expect(port.bookings.get(open.id)?.status).toBe('pending_payment');
    setNow('2026-11-01T12:16:00.000Z');
    await expect(service.expireOverdueBooking(open.id)).resolves.toMatchObject({ id: open.id });
    await expect(service.expireOverdueBooking(open.id)).resolves.toBeNull();
    await expect(service.expireOverdueBooking('outra')).resolves.toBeNull();
    const paid = await service.createPendingBooking({ uid: 'buyer-2', admin: false }, INPUT, FEES);
    await pay(paid.id);
    setNow('2026-11-01T13:00:00.000Z');
    await expect(service.expireOverdueBooking(paid.id)).resolves.toBeNull();
    expect(port.bookings.get(paid.id)?.status).toBe('confirmed');
  });

  it('arrependimento (7 dias da compra, 48 h antes): 100%, repetível, devolve a vaga', async () => {
    const { service, port, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    const first = await service.requestCancellationByBuyer(BUYER, booking.id, 'mudança de planos');
    expect(first).toMatchObject({ refundPercent: 100, refundAmountMinor: 20000 });
    expect(port.slots.get('slot-1')?.capacitySold).toBe(0);
    const again = await service.requestCancellationByBuyer(BUYER, booking.id, '');
    expect(again.refundAmountMinor).toBe(20000);
  });

  it('fora do arrependimento vale a política (moderada: 50% até 24 h); outra pessoa não cancela', async () => {
    const { service, setNow, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    await expect(
      service.requestCancellationByBuyer({ uid: 'intruso', admin: false }, booking.id, '')
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    setNow('2026-11-09T00:00:00.000Z');
    await expect(service.requestCancellationByBuyer(BUYER, booking.id, '')).resolves.toMatchObject({
      refundPercent: 50,
      refundAmountMinor: 10000,
    });
  });

  it('sem reembolso o cancelamento é recusado e a reserva continua valendo', async () => {
    const { service, port, setNow, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    setNow(new Date(new Date(STARTS_AT).getTime() - 12 * 3_600_000).toISOString());
    await expect(service.requestCancellationByBuyer(BUYER, booking.id, '')).rejects.toMatchObject({
      code: 'CANCELLATION_NOT_ALLOWED',
    });
    expect(port.bookings.get(booking.id)?.status).toBe('confirmed');
    expect(port.slots.get('slot-1')?.capacitySold).toBe(2);
  });

  it('reagendada pelo parceiro: até 7 dias depois do aviso devolve tudo, mesmo fora da política (D16)', async () => {
    const { service, port, setNow, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    const confirmed = port.bookings.get(booking.id);
    if (confirmed) {
      port.bookings.set(booking.id, { ...confirmed, rescheduledAt: '2026-11-08T00:00:00.000Z' });
    }
    setNow('2026-11-09T12:00:00.000Z');
    await expect(service.requestCancellationByBuyer(BUYER, booking.id, '')).resolves.toMatchObject({
      refundPercent: 100,
      refundAmountMinor: 20000,
    });
  });

  it('reserva pendente não pode ser cancelada pelo comprador', async () => {
    const { service } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await expect(service.requestCancellationByBuyer(BUYER, booking.id, '')).rejects.toMatchObject({
      code: 'CANCELLATION_NOT_ALLOWED',
    });
  });

  it('não comparecimento só pelo parceiro e só depois do início; conclusão após a duração', async () => {
    const { service, port, setNow, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    const partner = { uid: 'partner-1', admin: false };
    await expect(service.markBookingNoShow(partner, booking.id)).rejects.toMatchObject({
      code: 'INVALID_TRANSITION',
    });
    setNow('2026-11-10T12:00:00.000Z');
    await expect(service.completeFinishedBookings()).resolves.toMatchObject({ completed: 0 });
    setNow('2026-11-10T13:00:00.000Z');
    const result = await service.completeFinishedBookings();
    expect(result.completed).toBe(1);
    expect(port.bookings.get(booking.id)?.status).toBe('completed');
    // Sem check-in nem outro registro: pergunta "O serviço aconteceu?" por 72 h (D20).
    expect(result.askedToConfirm.map((b) => b.id)).toEqual([booking.id]);
    expect(port.bookings.get(booking.id)).toMatchObject({
      serviceConfirmation: { reason: 'no_record', answerBy: '2026-11-13T13:00:00.000Z' },
      deadline: { kind: 'service_confirmation', at: '2026-11-13T13:00:00.000Z' },
    });
  });

  it('reserva com check-in não pode ser marcada como ausência (D20)', async () => {
    const { service, port, setNow, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    await port.recordCheckIns(booking.id, [
      { unit: 0, at: '2026-11-10T11:02:00.000Z', byUid: 'partner-1', method: 'code' },
    ]);
    setNow('2026-11-10T12:00:00.000Z');
    await expect(
      service.markBookingNoShow({ uid: 'partner-1', admin: false }, booking.id)
    ).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
  });

  it('oferta que busca no endereço exige onde o comprador está e grava na reserva (D20)', async () => {
    const { service } = setup({ offer: { pickupMode: 'buyer_address' } });
    await expect(service.createPendingBooking(BUYER, INPUT, FEES)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    const booking = await service.createPendingBooking(
      BUYER,
      { ...INPUT, pickupAddress: '  Pousada Vila Jeri, Rua do Forró  ' },
      FEES
    );
    expect(booking.pickupAddress).toBe('Pousada Vila Jeri, Rua do Forró');
  });

  it('oferta com ponto de encontro ignora o endereço enviado', async () => {
    const { service } = setup();
    const booking = await service.createPendingBooking(
      BUYER,
      { ...INPUT, pickupAddress: 'Pousada' },
      FEES
    );
    expect(booking.pickupAddress).toBeUndefined();
  });

  it('ausência só 30 min depois do "Cheguei" (D20)', async () => {
    const { service, port, setNow, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    const partner = { uid: 'partner-1', admin: false };
    setNow('2026-11-10T11:10:00.000Z');
    await expect(service.markBookingNoShow(partner, booking.id)).rejects.toMatchObject({
      code: 'NO_SHOW_TOO_EARLY',
    });
    await port.updateBooking(
      booking.id,
      (current) => ({
        ...current,
        arrival: { at: '2026-11-10T11:05:00.000Z', byUid: 'partner-1' },
      }),
      { actorUid: 'partner-1', reason: 'provider_arrived' }
    );
    setNow('2026-11-10T11:34:00.000Z');
    await expect(service.markBookingNoShow(partner, booking.id)).rejects.toMatchObject({
      code: 'NO_SHOW_TOO_EARLY',
    });
    setNow('2026-11-10T11:35:00.000Z');
    await expect(service.markBookingNoShow(partner, booking.id)).resolves.toMatchObject({
      status: 'no_show',
    });
  });

  it('conclusão com check-in por código não pergunta ao comprador', async () => {
    const { service, port, setNow, pay } = setup();
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    await port.recordCheckIns(booking.id, [
      { unit: 0, at: '2026-11-10T11:02:00.000Z', byUid: 'partner-1', method: 'code' },
    ]);
    setNow('2026-11-10T13:00:00.000Z');
    const result = await service.completeFinishedBookings();
    expect(result).toMatchObject({ completed: 1, askedToConfirm: [] });
    // Serviço com prova: convite para avaliar (D25).
    expect(result.reviewInvites.map((b) => b.id)).toEqual([booking.id]);
    expect(port.bookings.get(booking.id)?.serviceConfirmation).toBeUndefined();
  });

  it('entrada de atração não usada até o fechamento vira ausência, sem pergunta (D20, A)', async () => {
    const { service, port, setNow, pay } = setup({ offer: { kind: 'private_entry' } });
    const slot = port.slots.get('slot-1');
    if (slot) port.slots.set('slot-1', { ...slot, endsAt: '2026-11-10T20:00:00.000Z' });
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    await pay(booking.id);
    setNow('2026-11-10T19:00:00.000Z');
    expect((await service.completeFinishedBookings()).completed).toBe(0);
    setNow('2026-11-10T20:01:00.000Z');
    const result = await service.completeFinishedBookings();
    expect(result).toMatchObject({ completed: 1, askedToConfirm: [] });
    expect(port.bookings.get(booking.id)?.status).toBe('no_show');
  });

  it('a reserva guarda o nome do estabelecimento e a unidade de venda (D20)', async () => {
    const { service } = setup({
      offer: { businessName: 'Buggy do Zé', sellingUnit: 'group', groupMaxPeople: 4 },
    });
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    expect(booking.offerSnapshot).toMatchObject({
      businessName: 'Buggy do Zé',
      sellingUnit: 'group',
      groupMaxPeople: 4,
    });
  });

  it('venda por grupo não grava nomes, mesmo com a opção ligada', async () => {
    const { service, port } = setup({
      offer: { sellingUnit: 'group', groupMaxPeople: 4, requiresParticipantNames: true },
    });
    const booking = await service.createPendingBooking(
      BUYER,
      { ...INPUT, participants: [{ name: 'Ana' }, { name: 'Bia' }] },
      FEES
    );
    expect(port.participants.get(booking.id) ?? []).toEqual([]);
    expect(booking.offerSnapshot.requiresParticipantNames).toBeUndefined();
  });

  it('entrada nominal aceita comprar sem os nomes, para informar depois', async () => {
    const { service } = setup({ offer: { requiresParticipantNames: true } });
    const booking = await service.createPendingBooking(BUYER, INPUT, FEES);
    expect(booking.offerSnapshot.requiresParticipantNames).toBe(true);
  });

  describe('contato depois da compra (C2/B37)', () => {
    const SELLER = { uid: 'partner-1', admin: false };

    async function paid() {
      const ctx = setup();
      const booking = await ctx.service.createPendingBooking(BUYER, INPUT, FEES);
      await ctx.pay(booking.id);
      return { ...ctx, booking };
    }

    it('comprador abre o contato do parceiro e parceiro o do comprador, com auditoria', async () => {
      const { service, port, booking } = await paid();
      await expect(service.openContact(BUYER, booking.id)).resolves.toEqual({
        counterpart: 'partner',
        guideItemId: booking.guideItemId,
      });
      await expect(service.openContact(SELLER, booking.id)).resolves.toEqual({
        counterpart: 'buyer',
        phone: '+5588998123456',
      });
      expect(port.audit.map((entry) => entry.reason)).toEqual(
        expect.arrayContaining(['partner_contact_opened', 'buyer_contact_opened'])
      );
    });

    it('sem pagamento confirmado ou depois do serviço, não há contato', async () => {
      const ctx = setup();
      const pending = await ctx.service.createPendingBooking(BUYER, INPUT, FEES);
      await expect(ctx.service.openContact(BUYER, pending.id)).rejects.toMatchObject({
        code: 'CONTACT_UNAVAILABLE',
      });
      const { service, booking, setNow } = await paid();
      setNow('2026-11-11T00:00:00.000Z');
      await expect(service.openContact(BUYER, booking.id)).rejects.toMatchObject({
        code: 'CONTACT_UNAVAILABLE',
      });
    });

    it('outra pessoa não acha a reserva (IDOR)', async () => {
      const { service, booking } = await paid();
      await expect(
        service.openContact({ uid: 'intruso', admin: false }, booking.id)
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
  });
});
