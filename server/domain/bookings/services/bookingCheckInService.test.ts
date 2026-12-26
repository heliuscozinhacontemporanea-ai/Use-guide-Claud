import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { InMemoryBookingsAdapter } from '../adapters/inMemoryBookingsAdapter';
import type { BookableOffer, Booking } from '../types/bookingTypes';
import { deriveCheckInCode } from '../utils/checkInCode';
import { BookingCheckInService } from './bookingCheckInService';

const STARTS_AT = '2026-11-10T11:00:00.000Z';
const PARTNER = { uid: 'partner-1', admin: false };
const BUYER = { uid: 'buyer-1', admin: false };

function offer(overrides: Partial<BookableOffer> = {}): BookableOffer {
  return {
    id: 'offer-1',
    guideItemId: 'item-1',
    ownerId: 'partner-1',
    partnerId: 'partner-1',
    kind: 'tour',
    title: { 'pt-BR': 'Buggy' },
    serviceFeeMode: 'absorb',
    status: 'published',
    pricing: { currency: 'BRL', priceOptions: [] },
    durationMinutes: 120,
    cancellationPolicy: 'moderate',
    maxParticipantsPerBooking: 6,
    requiresParticipantNames: false,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

function booking(id: string, overrides: Partial<Booking> = {}): Booking {
  return {
    id,
    code: 'UG-7K4M-9XWR',
    offerId: 'offer-1',
    slotId: 'slot-1',
    guideItemId: 'item-1',
    buyerId: 'buyer-1',
    sellerPartnerId: 'partner-1',
    kind: 'tour',
    status: 'confirmed',
    lines: [],
    participantsCount: 2,
    subtotalMinor: 40000,
    discountMinor: 0,
    serviceFeeMinor: 0,
    paymentFeeMinor: 0,
    platformFeeMinor: 6000,
    totalMinor: 40000,
    expiresAt: null,
    offerSnapshot: {
      title: 'Buggy',
      startsAt: STARTS_AT,
      durationMinutes: 120,
      cancellationPolicy: 'moderate',
    },
    locale: 'pt-BR',
    idempotencyKey: `key-${id}`,
    createdAt: '2026-11-01T12:00:00.000Z',
    updatedAt: '2026-11-01T12:00:00.000Z',
    ...overrides,
  };
}

function setup(now = '2026-11-10T11:05:00.000Z', offerOverrides: Partial<BookableOffer> = {}) {
  const port = new InMemoryBookingsAdapter();
  port.offers.set('offer-1', offer(offerOverrides));
  port.offers.set(
    'offer-2',
    offer({ id: 'offer-2', ownerId: 'partner-2', partnerId: 'partner-2' })
  );
  port.slots.set('slot-1', {
    id: 'slot-1',
    offerId: 'offer-1',
    startsAt: STARTS_AT,
    capacityTotal: 10,
    capacityReserved: 0,
    capacitySold: 5,
    status: 'open',
    createdAt: '',
    updatedAt: '',
  });
  port.bookings.set('booking-1', booking('booking-1'));
  port.bookings.set(
    'booking-2',
    booking('booking-2', { buyerId: 'buyer-2', participantsCount: 1 })
  );
  let current = new Date(now);
  const service = new BookingCheckInService(port, () => current);
  return {
    port,
    service,
    setNow: (iso: string) => {
      current = new Date(iso);
    },
  };
}

const checkIn = (code: string, extra: Record<string, unknown> = {}) => ({
  offerId: 'offer-1',
  slotId: 'slot-1',
  code,
  ...extra,
});

describe('BookingCheckInService (D20)', () => {
  beforeEach(() => {
    process.env.BOOKING_CHECKIN_CODE_SECRET = 's'.repeat(32);
  });
  afterEach(() => {
    delete process.env.BOOKING_CHECKIN_CODE_SECRET;
  });

  it('o cliente vê um código por unidade, só a partir das 00:00 de Fortaleza do dia', async () => {
    const { service, setNow } = setup('2026-11-10T02:59:00.000Z');
    const before = await service.getCheckInCode(BUYER, 'booking-1');
    expect(before.visibleFrom).toBe('2026-11-10T03:00:00.000Z');
    expect(before.codes.map((item) => item.code)).toEqual([null, null]);
    setNow('2026-11-10T03:00:00.000Z');
    const view = await service.getCheckInCode(BUYER, 'booking-1');
    expect(view.codes.map((item) => item.code)).toEqual([
      deriveCheckInCode('booking-1', undefined, 0),
      deriveCheckInCode('booking-1', undefined, 1),
    ]);
    expect(view.codes[0]?.code).not.toBe(view.codes[1]?.code);
    expect(view.validUntil).toBe('2026-11-11T01:00:00.000Z');
  });

  it('outra pessoa não vê os códigos: responde como inexistente (IDOR)', async () => {
    const { service } = setup();
    await expect(service.getCheckInCode(PARTNER, 'booking-1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('entrada de atração privada não usa este código', async () => {
    const { service, port } = setup();
    port.bookings.set('booking-3', booking('booking-3', { kind: 'private_entry' }));
    await expect(service.getCheckInCode(BUYER, 'booking-3')).rejects.toMatchObject({
      code: 'CHECK_IN_NOT_APPLICABLE',
    });
  });

  it('o dono da oferta faz check-in da unidade do código; repetir avisa que já entrou', async () => {
    const { service, port, setNow } = setup();
    const code = deriveCheckInCode('booking-1', undefined, 1);
    const first = await service.checkInByCode(
      PARTNER,
      checkIn(`pass:${code.slice(0, 3).toLowerCase()}-${code.slice(3)}`)
    );
    expect(first).toMatchObject({ unit: 1, alreadyCheckedIn: false, name: null });
    expect(first.booking.checkIns).toEqual([
      { unit: 1, at: '2026-11-10T11:05:00.000Z', byUid: 'partner-1', method: 'code' },
    ]);
    expect(port.audit.at(-1)).toEqual({ bookingId: 'booking-1', reason: 'checked_in' });
    setNow('2026-11-10T11:09:00.000Z');
    const again = await service.checkInByCode(PARTNER, checkIn(code));
    expect(again).toMatchObject({
      alreadyCheckedIn: true,
      checkedInAt: '2026-11-10T11:05:00.000Z',
    });
    expect(again.booking.checkIns).toHaveLength(1);
  });

  it('depois do check-in de uma unidade, o cliente só vê o código das outras', async () => {
    const { service } = setup();
    await service.checkInByCode(PARTNER, checkIn(deriveCheckInCode('booking-1', undefined, 0)));
    const view = await service.getCheckInCode(BUYER, 'booking-1');
    expect(view.codes[0]).toMatchObject({ code: null, checkedInAt: '2026-11-10T11:05:00.000Z' });
    expect(view.codes[1]?.code).toBe(deriveCheckInCode('booking-1', undefined, 1));
  });

  it('na entrada nominal o check-in devolve o nome da pessoa para conferir', async () => {
    const { service, port } = setup();
    port.participants.set('booking-1', [
      { name: 'Ana Souza', isLeadContact: true },
      { name: 'Bruno Lima', isLeadContact: false },
    ]);
    const result = await service.checkInByCode(
      PARTNER,
      checkIn(deriveCheckInCode('booking-1', undefined, 1))
    );
    expect(result.name).toBe('Bruno Lima');
  });

  it('outro parceiro e o admin não fazem check-in na oferta (IDOR)', async () => {
    const { service } = setup();
    const code = deriveCheckInCode('booking-1');
    await expect(
      service.checkInByCode({ uid: 'partner-2', admin: false }, checkIn(code))
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      service.checkInByCode({ uid: 'admin-1', admin: true }, checkIn(code))
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      service.checkInByCode(PARTNER, { ...checkIn(code), offerId: 'offer-2' })
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('código errado conta tentativa e trava o horário depois de 5 erros em 15 min', async () => {
    const { service, port, setNow } = setup();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(service.checkInByCode(PARTNER, checkIn('ZZZZZZ'))).rejects.toMatchObject({
        code: 'INVALID_CHECK_IN_CODE',
      });
    }
    expect(port.checkInFailures).toHaveLength(5);
    const code = deriveCheckInCode('booking-1');
    await expect(service.checkInByCode(PARTNER, checkIn(code))).rejects.toMatchObject({
      code: 'CHECK_IN_LOCKED',
    });
    setNow('2026-11-10T11:21:00.000Z');
    await expect(service.checkInByCode(PARTNER, checkIn(code))).resolves.toMatchObject({
      unit: 0,
    });
  });

  it('reserva contestada no banco não passa, e o código certo não conta como erro', async () => {
    const { service, port } = setup();
    port.bookings.set('booking-1', booking('booking-1', { status: 'disputed' }));
    const code = deriveCheckInCode('booking-1');
    await expect(service.checkInByCode(PARTNER, checkIn(code))).rejects.toMatchObject({
      code: 'BOOKING_DISPUTED',
      statusCode: 422,
    });
    await expect(
      service.checkInByEstablishmentCode(PARTNER, { guideItemId: 'item-1', code })
    ).rejects.toMatchObject({ code: 'BOOKING_DISPUTED' });
    expect(port.checkInFailures).toHaveLength(0);
    expect(port.bookings.get('booking-1')?.checkIns).toBeUndefined();
  });

  it('contestação que chega durante o check-in também trava', async () => {
    const { port } = setup();
    port.bookings.set('booking-1', booking('booking-1', { status: 'disputed' }));
    await expect(
      port.recordCheckIns('booking-1', [
        { unit: 0, at: '2026-11-10T11:05:00.000Z', byUid: 'partner-1', method: 'code' },
      ])
    ).rejects.toMatchObject({ code: 'BOOKING_DISPUTED' });
  });

  it('texto que nem é código também conta como tentativa', async () => {
    const { service, port } = setup();
    await expect(service.checkInByCode(PARTNER, checkIn('abc 01'))).rejects.toMatchObject({
      code: 'INVALID_CHECK_IN_CODE',
    });
    expect(port.checkInFailures).toHaveLength(1);
  });

  it('fora da janela (antes de 2 h do início ou 12 h depois do fim) recusa', async () => {
    const code = deriveCheckInCode('booking-1');
    const early = setup('2026-11-10T08:59:00.000Z');
    await expect(early.service.checkInByCode(PARTNER, checkIn(code))).rejects.toMatchObject({
      code: 'CHECK_IN_WINDOW_CLOSED',
    });
    const late = setup('2026-11-11T01:01:00.000Z');
    await expect(late.service.checkInByCode(PARTNER, checkIn(code))).rejects.toMatchObject({
      code: 'CHECK_IN_WINDOW_CLOSED',
    });
  });

  it('check-in feito sem internet vale pela hora do aparelho e registra quando sincronizou', async () => {
    const { service } = setup('2026-11-10T15:00:00.000Z');
    const result = await service.checkInByCode(
      PARTNER,
      checkIn(deriveCheckInCode('booking-1'), { capturedAt: '2026-11-10T11:02:00.000Z' })
    );
    expect(result.booking.checkIns?.[0]).toMatchObject({
      at: '2026-11-10T11:02:00.000Z',
      syncedAt: '2026-11-10T15:00:00.000Z',
    });
  });

  it('recusa hora do aparelho no futuro ou com mais de 24 h', async () => {
    const { service } = setup('2026-11-10T15:00:00.000Z');
    const code = deriveCheckInCode('booking-1');
    await expect(
      service.checkInByCode(PARTNER, checkIn(code, { capturedAt: '2026-11-10T15:05:00.000Z' }))
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(
      service.checkInByCode(PARTNER, checkIn(code, { capturedAt: '2026-11-09T14:00:00.000Z' }))
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('código de unidade que não existe na reserva não vale', async () => {
    const { service } = setup();
    // booking-2 tem 1 unidade: o código da unidade 1 não existe.
    await expect(
      service.checkInByCode(PARTNER, checkIn(deriveCheckInCode('booking-2', undefined, 1)))
    ).rejects.toMatchObject({ code: 'INVALID_CHECK_IN_CODE' });
  });

  it('reserva cancelada não aceita check-in: o código não é encontrado', async () => {
    const { service, port } = setup();
    port.bookings.set('booking-1', booking('booking-1', { status: 'canceled' }));
    await expect(
      service.checkInByCode(PARTNER, checkIn(deriveCheckInCode('booking-1')))
    ).rejects.toMatchObject({ code: 'INVALID_CHECK_IN_CODE' });
  });

  it('reserva reembolsada porque o parceiro não veio não aceita mais o código', async () => {
    const { service, port } = setup();
    port.bookings.set(
      'booking-1',
      booking('booking-1', {
        providerAbsence: {
          reportedAt: '2026-11-10T11:31:00.000Z',
          respondBy: '2026-11-10T13:31:00.000Z',
          claimId: 'claim_1',
          resolution: 'refunded',
        },
      })
    );
    await expect(
      service.checkInByCode(PARTNER, checkIn(deriveCheckInCode('booking-1')))
    ).rejects.toMatchObject({ code: 'INVALID_CHECK_IN_CODE' });
  });

  it('serviceProofAt diz quando o serviço ficou provado', async () => {
    const { service } = setup();
    expect(await service.serviceProofAt('booking-1')).toBeNull();
    await service.checkInByCode(PARTNER, checkIn(deriveCheckInCode('booking-1')));
    expect(await service.serviceProofAt('booking-1')).toEqual(expect.any(String));
  });
});
