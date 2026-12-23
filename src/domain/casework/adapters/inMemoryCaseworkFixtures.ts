import type { CaseDetail, CaseSummary, PurchaseRecord, PurchaseRow } from '../types/casework';

/** A compra dos testes: três ingressos pagos, um deles com outra conta. */
export function purchaseRow(overrides: Partial<PurchaseRow> = {}): PurchaseRow {
  return {
    type: 'ticket_order',
    id: 'order-1',
    code: 'UG-7K4M-9XWR',
    title: 'Sunset na Duna',
    startsAt: '2026-12-20T23:00:00.000Z',
    timeZone: 'America/Fortaleza',
    status: 'paid',
    units: 3,
    matchedTicket: null,
    cases: [],
    ...overrides,
  };
}

const ANA = { uid: 'user-ana', username: 'ana.souza', shortName: 'Ana S.' };
const BIA = { uid: 'user-bia', username: 'bia.souza', shortName: 'Bia S.' };

export function purchaseRecord(overrides: Partial<PurchaseRecord> = {}): PurchaseRecord {
  const ticket = { owner: ANA, status: 'issued', transferred: false, linkExpiresAt: null };
  return {
    ...purchaseRow(),
    city: 'Jericoacoara',
    boughtAt: '2026-12-02T17:00:00.000Z',
    buyer: ANA,
    payment: { method: 'pix', totalMinor: 36_900 },
    refunds: [],
    payout: {
      status: 'pending',
      amountMinor: 32_400,
      releaseAt: '2026-12-23T05:00:00.000Z',
      holdReasons: [],
    },
    tickets: [
      { ...ticket, position: 1, holderName: 'Ana S.', since: '2026-12-02T17:00:00.000Z' },
      { ...ticket, position: 2, holderName: 'Rafael C.', since: '2026-12-02T17:00:00.000Z' },
      {
        ...ticket,
        position: 3,
        holderName: 'Bia S.',
        owner: BIA,
        transferred: true,
        since: '2026-12-06T17:00:00.000Z',
      },
    ],
    transfer: { allowed: true, until: '2026-12-20T21:00:00.000Z' },
    ...overrides,
  };
}

export function caseSummary(overrides: Partial<CaseSummary> = {}): CaseSummary {
  return {
    id: 'case-1',
    code: 'AT-4CVH-6P2F',
    topic: 'ticket_missing',
    subject: {
      type: 'ticket_order',
      id: 'order-1',
      code: 'UG-7K4M-9XWR',
      title: 'Sunset na Duna',
      startsAt: '2026-12-20T23:00:00.000Z',
      timeZone: 'America/Fortaleza',
      city: 'Jericoacoara',
    },
    queue: 'support1',
    previousQueue: null,
    state: 'claimed',
    waitingFor: null,
    assigneeUid: 'staff-lia',
    cause: { code: 'ticket_with_you', facts: { position: 2, date: '2026-12-20T21:00:00.000Z' } },
    dueAt: '2026-12-10T21:00:00.000Z',
    firstReplyAt: null,
    returnRequest: null,
    refundApproval: null,
    outcome: null,
    resolvedAt: null,
    reopenUntil: null,
    incidentId: null,
    parentId: null,
    createdAt: '2026-12-09T21:00:00.000Z',
    ...overrides,
  };
}

/** Atendimento com a pessoa, aberto por quem comprou, com a causa já encontrada. */
export function caseDetail(overrides: Partial<CaseDetail> = {}): CaseDetail {
  return {
    ...caseSummary(),
    purchase: { totalMinor: 36_900, buyer: ANA, transferred: [{ position: 3, owner: BIA }] },
    requester: ANA,
    receiver: null,
    staffNames: { 'staff-lia': 'Lia S.' },
    readyReplies: [
      { id: 'ticket_with_you', text: 'Oi, Ana. O ingresso 2 ainda está com você.' },
      { id: 'other', text: 'Oi, Ana. Vamos olhar o seu caso.' },
    ],
    mine: true,
    canClaim: false,
    forwardTo: ['support2'],
    messages: [
      {
        id: 'message-1',
        from: 'person',
        teamName: null,
        text: 'O Rafael não recebeu o ingresso dele.',
        at: '2026-12-09T21:00:00.000Z',
      },
    ],
    receiverMessages: [],
    events: [
      { id: 'event-1', type: 'opened', at: '2026-12-09T21:00:00.000Z', staffUid: null, params: {} },
      { id: 'event-2', type: 'cause', at: '2026-12-09T21:00:00.000Z', staffUid: null, params: {} },
    ],
    ...overrides,
  };
}
