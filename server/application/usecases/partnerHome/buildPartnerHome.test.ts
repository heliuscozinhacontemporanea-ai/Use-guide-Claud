import { describe, expect, it } from 'vitest';
import type { PayoutEntryView } from '../../../domain/payment';
import { buildPartnerHome, type PartnerHomeInput } from './buildPartnerHome';

// 10:00 em Fortaleza (UTC−3) de 8 de novembro.
const NOW = '2026-11-08T13:00:00.000Z';

function entry(overrides: Partial<PayoutEntryView>): PayoutEntryView {
  const row = {
    id: 'e1',
    referenceType: 'booking',
    referenceId: 'b1',
    code: 'UG-7K4M-9XWR',
    title: 'Passeio de buggy',
    accountKey: 'acc1',
    grossMinor: 36000,
    buyerFeesMinor: 0,
    refundedMinor: 0,
    platformFeeMinor: 5400,
    partnerAmountMinor: 30600,
    offsetMinor: 0,
    status: 'pending' as const,
    holdReasons: [],
    serviceStartsAt: '2026-11-03T13:00:00.000Z',
    timeZone: 'America/Fortaleza',
    units: 2,
    method: 'card' as const,
    serviceEndsAt: NOW,
    releaseAt: '2026-11-10T15:00:00.000Z',
    releasedAt: null,
    pixPayment: null,
    canceledReason: null,
    createdAt: NOW,
    ...overrides,
  };
  return {
    expectedAt: row.releasedAt ?? row.releaseAt,
    arrived: row.status === 'released',
    ...row,
  };
}

function input(overrides: Partial<PartnerHomeInput> = {}): PartnerHomeInput {
  return {
    timeZone: 'America/Fortaleza',
    nowIso: NOW,
    cards: ['today'],
    unansweredReviews: { buggy: 2 },
    establishments: [
      {
        id: 'buggy',
        name: 'Buggy do Preá',
        category: 'tour',
        location: 'Preá',
        rating: 4.8,
        reviewCount: 96,
        publication: 'published',
        setupSteps: [{ id: 'details', done: false, missing: ['luggage'] }],
      },
      {
        id: 'pousada',
        name: 'Pousada Vento Leste',
        category: 'lodging',
        location: 'Preá',
        rating: 0,
        reviewCount: 0,
        publication: 'published',
        setupSteps: [],
      },
    ],
    documents: [{ accountKey: 'acc1', maskedDocument: '**.***.***/0001-81', itemIds: ['buggy'] }],
    slots: [],
    openAbsences: [],
    sessions: [],
    debts: [],
    accounts: [],
    verifications: [],
    planUntil: [],
    recentEntries: [],
    openEntries: [],
    pixShares: [],
    ...overrides,
  };
}

describe('buildPartnerHome', () => {
  it('põe os prazos em "Resolva agora", do mais próximo para o sem prazo', () => {
    const home = buildPartnerHome(
      input({
        openAbsences: [
          {
            bookingId: 'b9',
            offerId: 'o1',
            guideItemId: 'buggy',
            title: { 'pt-BR': 'Passeio de buggy' },
            startsAt: '2026-11-08T12:00:00.000Z',
            respondBy: '2026-11-08T14:40:00.000Z',
          },
        ],
        debts: [
          {
            id: 'd1',
            accountKey: 'acc1',
            reason: 'cancellation_penalty',
            referenceType: 'booking',
            amountMinor: 5000,
            remainingMinor: 5000,
            status: 'open',
            dueAt: '2026-11-09T13:00:00.000Z',
            overdue: false,
            createdAt: NOW,
          },
        ],
        verifications: [{ itemId: 'pousada', status: 'rejected' }],
        planUntil: [
          { itemId: 'pousada', until: '2026-11-11T03:00:00.000Z' },
          { itemId: 'buggy', until: '2027-03-12T03:00:00.000Z' },
        ],
      })
    );
    expect(home.attention.map((item) => item.kind)).toEqual([
      'provider_absence',
      'debt',
      'plan_expiring',
      'verification_rejected',
    ]);
    expect(home.establishments[0]).toMatchObject({
      id: 'buggy',
      unansweredReviews: 2,
      // O editor do anúncio mostra o ✓ ou o que falta de cada bloco (F2).
      setupSteps: [{ id: 'details', done: false, missing: ['luggage'] }],
    });
    expect(home.establishments[1]).toMatchObject({ id: 'pousada', unansweredReviews: 0 });
    expect(home.attention[1]).toMatchObject({
      establishmentIds: ['buggy'],
      title: 'Buggy do Preá',
      amountMinor: 5000,
    });
  });

  it('mostra a conta de recebimento que ainda não vende e a venda retida por reclamação', () => {
    const home = buildPartnerHome(
      input({
        accounts: [{ accountKey: 'acc1', maskedDocument: 'x', itemIds: ['buggy'], account: null }],
        openEntries: [entry({ id: 'held', status: 'on_hold', holdReasons: ['claim'] })],
      })
    );
    expect(home.attention.map((item) => [item.kind, item.establishmentIds])).toEqual([
      ['sale_claim', ['buggy']],
      ['payment_account', ['buggy']],
    ]);
  });

  it('venda que vai por Pix pede a chave só enquanto ela falta (B148)', () => {
    const share = {
      referenceType: 'ticket_order',
      referenceId: 'ord_1',
      title: 'Luau na Duna',
      amountMinor: 8000,
    };
    const home = buildPartnerHome(
      input({
        openEntries: [
          entry({ status: 'on_hold', holdReasons: ['refund'], ...share, partnerAmountMinor: 9000 }),
        ],
        pixShares: [
          { ...share, status: 'needs_key' },
          { ...share, referenceId: 'ord_2', status: 'in_progress' },
        ],
      })
    );
    expect(home.attention).toEqual([
      {
        kind: 'payout_pix_key',
        refId: 'ord_1',
        establishmentIds: ['buggy'],
        title: 'Luau na Duna',
        deadline: null,
        amountMinor: 8000,
        sale: { referenceType: 'ticket_order', referenceId: 'ord_1' },
      },
    ]);
  });

  it('conta que vende: o que enviar com prazo e o depósito recusado (D56)', () => {
    const ready = {
      accountKey: 'acc1',
      status: 'enabled' as const,
      chargesEnabled: true,
      payoutsEnabled: true,
      detailsSubmitted: true,
      requirementsDueCount: 0,
      requirementsDueKind: null,
      requirementsSendBy: null,
      refusedDepositMinor: null,
      legalName: 'Duna Eventos Ltda.',
      readyForSales: true,
    };
    const attention = (account: Partial<Omit<typeof ready, never>> | Record<string, unknown>) =>
      buildPartnerHome(
        input({
          accounts: [
            {
              accountKey: 'acc1',
              maskedDocument: 'x',
              itemIds: ['buggy'],
              account: { ...ready, ...account } as PartnerHomeInput['accounts'][number]['account'],
            },
          ],
        })
      ).attention.map(({ kind, deadline, amountMinor, dueKind, refId }) => ({
        kind,
        refId,
        ...(deadline ? { deadline } : {}),
        ...(amountMinor ? { amountMinor } : {}),
        ...(dueKind ? { dueKind } : {}),
      }));
    const sendBy = '2027-01-15T09:00:00.000Z';
    const document = { requirementsDueKind: 'person_document', requirementsDueCount: 1 };
    const refused = { refusedDepositMinor: 124000 };

    expect(attention({})).toEqual([]);
    const due = {
      kind: 'account_due',
      refId: 'acc1',
      dueKind: 'person_document',
      deadline: sendBy,
    };
    expect(attention({ ...document, requirementsSendBy: sendBy })).toEqual([due]);
    const deposit = { kind: 'deposit_refused', refId: 'acc1', amountMinor: 124000 };
    expect(attention({ ...refused, ...document, requirementsSendBy: sendBy })).toEqual([
      due,
      deposit,
    ]);
    // Corrigir a conta bancária já é a pendência: não repete.
    expect(attention({ ...refused, requirementsDueKind: 'bank_account' })).toEqual([deposit]);
    expect(attention({ readyForSales: false, ...document })).toEqual([
      { kind: 'payment_account', refId: 'acc1' },
    ]);
  });

  it('repasse que saiu e ainda não chegou é o próximo repasse (D56)', () => {
    const home = buildPartnerHome(
      input({
        recentEntries: [
          entry({
            id: 'e9',
            status: 'released',
            releasedAt: NOW,
            expectedAt: '2026-11-12T03:00:00.000Z',
            arrived: false,
          }),
        ],
      })
    );
    expect(home.numbers.nextPayout).toMatchObject({
      expectedAt: '2026-11-12T03:00:00.000Z',
      amountMinor: 30600,
      count: 1,
    });
  });

  it('lista só o que começa hoje no fuso de Fortaleza, em ordem de horário', () => {
    const home = buildPartnerHome(
      input({
        slots: [
          {
            slotId: 'ontem',
            offerId: 'o1',
            guideItemId: 'buggy',
            kind: 'tour',
            title: { 'pt-BR': 'Passeio' },
            startsAt: '2026-11-08T02:00:00.000Z',
            status: 'open',
            capacityTotal: 8,
            capacitySold: 6,
            bookingsCount: 3,
            unitsCount: 6,
            checkedInUnits: 0,
            serviceEndsAt: '2026-11-08T04:00:00.000Z',
            meetingPoint: null,
            waitingBookings: 0,
          },
          {
            slotId: 'manha',
            offerId: 'o1',
            guideItemId: 'buggy',
            kind: 'tour',
            title: { 'pt-BR': 'Passeio' },
            startsAt: '2026-11-08T12:00:00.000Z',
            status: 'open',
            capacityTotal: 8,
            capacitySold: 6,
            bookingsCount: 3,
            unitsCount: 6,
            checkedInUnits: 4,
            serviceEndsAt: '2026-11-08T14:00:00.000Z',
            meetingPoint: 'Praça Principal',
            waitingBookings: 1,
          },
        ],
        sessions: [
          {
            id: 's1',
            eventId: 'ev1',
            eventTitle: 'Luau na Duna',
            establishmentId: null,
            startsAt: '2026-11-08T23:00:00.000Z',
            endsAt: null,
            capacity: 300,
            sold: 128,
            courtesies: 0,
            courtesiesEntered: 0,
            salesEndsAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      })
    );
    expect(home.today.map((item) => item.id)).toEqual(['manha', 's1']);
    expect(home.today[0]).toMatchObject({
      sold: 6,
      capacity: 8,
      checkedIn: 4,
      bookings: 3,
      waitingBookings: 1,
      meetingPoint: 'Praça Principal',
      serviceEndsAt: '2026-11-08T14:00:00.000Z',
    });
    // "Agora" também leva o horário de ontem à noite: o código vale até 12 h depois do fim.
    expect(home.agora.map((item) => item.id)).toEqual(['ontem', 'manha', 's1']);
  });

  it('soma as vendas de hoje e o próximo repasse do mesmo dia', () => {
    const home = buildPartnerHome(
      input({
        recentEntries: [
          // R$ 100,00 de ingresso + R$ 14,58 de taxas pagas pelo comprador, que não são venda do parceiro.
          entry({ id: 'a', grossMinor: 11458, buyerFeesMinor: 1458 }),
          entry({ id: 'b', grossMinor: 5000, status: 'canceled' }),
          entry({ id: 'c', grossMinor: 7000, createdAt: '2026-11-08T02:59:00.000Z' }),
        ],
        openEntries: [
          entry({ id: 'p1', partnerAmountMinor: 1000, releaseAt: '2026-11-10T15:00:00.000Z' }),
          entry({ id: 'p2', partnerAmountMinor: 2000, releaseAt: '2026-11-10T20:00:00.000Z' }),
          entry({ id: 'p3', partnerAmountMinor: 4000, releaseAt: '2026-11-12T15:00:00.000Z' }),
        ],
      })
    );
    expect(home.numbers.salesTodayMinor).toBe(10000);
    expect(home.numbers.salesTodayCount).toBe(1);
    expect(home.numbers.nextPayout).toEqual({
      expectedAt: '2026-11-10T15:00:00.000Z',
      amountMinor: 3000,
      count: 2,
      accounts: 1,
    });
  });

  it('monta os dados dos cartões: próximas sessões, semana e vendas do mês', () => {
    const slot = (id: string, startsAt: string, unitsCount: number) => ({
      slotId: id,
      offerId: 'o1',
      guideItemId: 'buggy',
      kind: 'tour' as const,
      title: { 'pt-BR': 'Passeio' },
      startsAt,
      status: 'open' as const,
      capacityTotal: 8,
      capacitySold: unitsCount,
      bookingsCount: 0,
      unitsCount,
      checkedInUnits: 0,
      serviceEndsAt: startsAt,
      meetingPoint: null,
      waitingBookings: 0,
    });
    const home = buildPartnerHome(
      input({
        slots: [
          slot('a', '2026-11-08T12:00:00.000Z', 6),
          slot('b', '2026-11-08T17:00:00.000Z', 2),
          slot('c', '2026-11-10T12:00:00.000Z', 4),
          slot('fora', '2026-11-15T12:00:00.000Z', 8),
        ],
        sessions: [
          {
            id: 'passou',
            eventId: 'ev',
            eventTitle: 'Luau',
            establishmentId: 'buggy',
            startsAt: '2026-11-08T03:00:00.000Z',
            endsAt: null,
            capacity: 300,
            sold: 10,
            courtesies: 0,
            courtesiesEntered: 0,
            salesEndsAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'proxima',
            eventId: 'ev',
            eventTitle: 'Luau',
            establishmentId: 'buggy',
            startsAt: '2026-12-20T23:00:00.000Z',
            endsAt: null,
            capacity: 300,
            sold: 128,
            courtesies: 0,
            courtesiesEntered: 0,
            salesEndsAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        recentEntries: [
          entry({
            id: 'nov',
            grossMinor: 1800,
            buyerFeesMinor: 300,
            refundedMinor: 500,
            createdAt: '2026-11-01T03:00:00.000Z',
          }),
          entry({ id: 'out', grossMinor: 500, createdAt: '2026-11-01T02:59:00.000Z' }),
          entry({ id: 'set', grossMinor: 900, createdAt: '2026-09-30T12:00:00.000Z' }),
        ],
      })
    );
    expect(home.cards).toEqual(['today']);
    expect(home.upcomingSessions.map((session) => session.id)).toEqual(['proxima']);
    expect(home.week).toEqual([
      { date: '2026-11-08T03:00:00.000Z', establishmentIds: ['buggy'], sold: 8, capacity: 16 },
      { date: '2026-11-10T03:00:00.000Z', establishmentIds: ['buggy'], sold: 4, capacity: 8 },
    ]);
    expect(home.numbers.month).toEqual({ currentMinor: 1000, previousMinor: 500 });
  });
});
