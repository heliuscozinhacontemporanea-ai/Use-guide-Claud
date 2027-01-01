import type {
  CaseDetail,
  DisputeDesk,
  OutsideRefundDesk,
  CaseSummary,
  PurchaseRecord,
  PurchaseRow,
  RefundRecoveryDesk,
} from '../types/casework';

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
      expectedAt: '2026-12-23T05:00:00.000Z',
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
    refundRecovery: null,
    dispute: null,
    outsideRefund: null,
    events: [
      { id: 'event-1', type: 'opened', at: '2026-12-09T21:00:00.000Z', staffUid: null, params: {} },
      { id: 'event-2', type: 'cause', at: '2026-12-09T21:00:00.000Z', staffUid: null, params: {} },
    ],
    ...overrides,
  };
}

/** Reembolso recusado pelo banco, com a chave informada e tudo conferido (D56). */
export function refundRecovery(overrides: Partial<RefundRecoveryDesk> = {}): RefundRecoveryDesk {
  return {
    recipient: 'buyer',
    sellerName: null,
    amountMinor: 15_000,
    status: 'key_received',
    cause: 'bank',
    failureReason: 'lost_or_stolen_card',
    requestedAt: '2026-12-08T12:00:00.000Z',
    failedAt: '2026-12-09T19:20:00.000Z',
    pixKey: { kind: 'email', masked: 'a***@exemplo.com', receivedAt: '2026-12-09T21:02:00.000Z' },
    approval: null,
    payment: null,
    checks: {
      alreadyReturnedMinor: 0,
      returnedToBalance: true,
      noOtherRefund: true,
      notDisputed: true,
    },
    ...overrides,
  };
}

/** O caso que o sistema abre no Financeiro quando o reembolso não chega. */
export function refundRecoveryCase(
  recovery: Partial<RefundRecoveryDesk> = {},
  overrides: Partial<CaseDetail> = {}
): CaseDetail {
  return caseDetail({
    topic: 'refund_rejected',
    queue: 'finance',
    cause: null,
    requester: null,
    messages: [],
    readyReplies: [],
    forwardTo: [],
    refundRecovery: refundRecovery(recovery),
    events: [
      { id: 'e1', type: 'opened', at: '2026-12-09T19:20:00.000Z', staffUid: null, params: {} },
      {
        id: 'e2',
        type: 'refund_refused',
        at: '2026-12-09T19:20:00.000Z',
        staffUid: null,
        params: { cause: 'bank' },
      },
      {
        id: 'e3',
        type: 'pix_key_received',
        at: '2026-12-09T21:02:00.000Z',
        staffUid: null,
        params: {},
      },
    ],
    ...overrides,
  });
}

/** A parte do parceiro numa compra devolvida fora do app, com a chave já informada (D57). */
export function partnerPixCase(
  recovery: Partial<RefundRecoveryDesk> = {},
  overrides: Partial<CaseDetail> = {}
): CaseDetail {
  return refundRecoveryCase(
    {
      recipient: 'partner',
      sellerName: 'Duna Eventos Ltda.',
      amountMinor: 8_000,
      cause: 'outside_refund',
      failureReason: null,
      ...recovery,
    },
    {
      topic: 'partner_pix',
      events: [
        { id: 'e1', type: 'opened', at: '2026-12-09T19:20:00.000Z', staffUid: null, params: {} },
        {
          id: 'e2',
          type: 'pix_key_asked',
          at: '2026-12-09T19:20:00.000Z',
          staffUid: null,
          params: { cause: 'outside_refund' },
        },
        {
          id: 'e3',
          type: 'pix_key_received',
          at: '2026-12-09T21:02:00.000Z',
          staffUid: null,
          params: {},
        },
      ],
      ...overrides,
    }
  );
}

/** Compra contestada no cartão, com a defesa por enviar. */
export function disputeDesk(overrides: Partial<DisputeDesk> = {}): DisputeDesk {
  return {
    method: 'card',
    amountMinor: 12_000,
    reason: 'fraudulent',
    inquiry: false,
    status: 'open',
    openedAt: '2026-12-02T12:00:00.000Z',
    responseDueAt: '2026-12-13T02:59:00.000Z',
    partnerReplyDueAt: '2026-12-12T02:59:00.000Z',
    usedAt: '2026-11-29T01:41:00.000Z',
    defense: null,
    accepted: null,
    bankDecision: null,
    outcome: null,
    seller: { amountMinor: 10_800, paidOut: false },
    terms: { version: '2026-11-07', acceptedAt: '2026-11-20T17:03:00.000Z' },
    purchaseEmailSentAt: '2026-11-20T17:04:00.000Z',
    partnerNotifiedAt: '2026-12-02T12:00:00.000Z',
    partnerRepliedAt: null,
    coverLimitMinor: 20_000,
    ...overrides,
  };
}

/** O caso que o sistema abre no Financeiro quando o comprador contesta no banco (D56). */
export function disputeCase(
  dispute: Partial<DisputeDesk> = {},
  overrides: Partial<CaseDetail> = {}
): CaseDetail {
  return caseDetail({
    topic: 'dispute',
    queue: 'finance',
    cause: null,
    messages: [],
    readyReplies: [],
    forwardTo: ['financeApprover'],
    dispute: disputeDesk(dispute),
    events: [
      { id: 'e1', type: 'opened', at: '2026-12-02T12:00:00.000Z', staffUid: null, params: {} },
      {
        id: 'e2',
        type: 'dispute_opened',
        at: '2026-12-02T12:00:00.000Z',
        staffUid: null,
        params: { amountMinor: 12_000 },
      },
    ],
    ...overrides,
  });
}

/** Depósito que o banco do parceiro devolveu: sem compra nem número (D56). */
export function depositCase(overrides: Partial<CaseDetail> = {}): CaseDetail {
  return caseDetail({
    topic: 'deposit_refused',
    queue: 'finance',
    subject: {
      ...caseDetail().subject,
      type: 'payment_account',
      id: 'key-1',
      code: '',
      title: 'Duna Eventos Ltda.',
      startsAt: null,
    },
    purchase: null,
    cause: { code: 'deposit_refused', facts: { amountMinor: 124_000 } },
    messages: [],
    readyReplies: [],
    forwardTo: ['financeApprover'],
    events: [
      { id: 'e1', type: 'opened', at: '2026-12-09T12:00:00.000Z', staffUid: null, params: {} },
      {
        id: 'e2',
        type: 'deposit_refused',
        at: '2026-12-09T12:00:00.000Z',
        staffUid: null,
        params: { amountMinor: 124_000, reason: 'account_closed' },
      },
    ],
    ...overrides,
  });
}

const STUCK = { amountMinor: 45_000, sales: 2, since: '2026-12-08T12:00:00.000Z' };
const STUCK_EVENT = {
  id: 'e2',
  type: 'payout_refused',
  at: '2026-12-09T12:00:00.000Z',
  staffUid: null,
  params: { amountMinor: 45_000, cause: 'payout_refused_account' },
};

/** Repasse que o Stripe recusa há mais de 24 h porque a conta do parceiro não recebe (D57). */
export function stuckPayoutCase(overrides: Partial<CaseDetail> = {}): CaseDetail {
  const [opened] = depositCase().events;
  return depositCase({
    topic: 'payout_refused',
    cause: { code: 'payout_refused_account', facts: { ...STUCK, sale: 'UG-7K4M-9XWR' } },
    events: [...(opened ? [opened] : []), STUCK_EVENT],
    ...overrides,
  });
}

/** O mesmo assunto quando a correção é nossa: o caso é do próprio app, sem parceiro. */
export function platformPayoutCase(reason: 'balance' | 'other'): CaseDetail {
  const code = `payout_refused_${reason}`;
  return stripeAlertCase({
    topic: 'payout_refused',
    queue: 'finance',
    cause: {
      code,
      facts: { ...STUCK, sales: 1, sale: 'UG-7K4M-9XWR', reason: 'transfers_not_allowed' },
    },
    requester: null,
  });
}

/** Valor devolvido pelo painel do Stripe, com a compra ainda valendo no app (D56). */
export function outsideRefundCase(
  refund: Partial<OutsideRefundDesk> = {},
  overrides: Partial<CaseDetail> = {}
): CaseDetail {
  const outsideRefund: OutsideRefundDesk = {
    refundedMinor: 8_300,
    paidMinor: 8_300,
    cancelBlock: null,
    canDecide: true,
    keepBlock: 'transfer',
    partnerPix: { amountMinor: 8_000, from: '2027-01-05T23:00:00.000Z', block: 'early' },
    ...refund,
  };
  const { refundedMinor: amountMinor, paidMinor } = outsideRefund;
  return caseDetail({
    topic: 'refund_outside_app',
    queue: 'finance',
    cause: { code: 'refund_outside_app', facts: { amountMinor, paidMinor } },
    requester: null,
    messages: [],
    readyReplies: [],
    forwardTo: ['financeApprover'],
    outsideRefund,
    events: [
      { id: 'e1', type: 'opened', at: '2026-12-24T09:10:00.000Z', staffUid: null, params: {} },
      {
        id: 'e2',
        type: 'outside_refund_found',
        at: '2026-12-24T09:10:00.000Z',
        staffUid: null,
        params: { amountMinor },
      },
    ],
    ...overrides,
  });
}

/** Pago no Stripe sem compra que o aceite (D56). */
export function unmatchedPaymentCase(overrides: Partial<CaseDetail> = {}): CaseDetail {
  return outsideRefundCase(
    {},
    {
      topic: 'payment_unmatched',
      cause: { code: 'payment_unmatched_late', facts: { amountMinor: 8_300 } },
      outsideRefund: null,
      ...overrides,
    }
  );
}

/** A tarifa do Stripe não bate com a configuração (D57). */
export function stripeFeeCase(): CaseDetail {
  const facts = { amountMinor: 230, chargedMinor: 2_140, expectedMinor: 1_910, payments: 2 };
  return stripeAlertCase({
    topic: 'stripe_fees',
    queue: 'finance',
    cause: { code: 'stripe_fee_card', facts },
  });
}

/** Alerta da vigia dos avisos: o assunto é o próprio app (D56). */
export function stripeAlertCase(overrides: Partial<CaseDetail> = {}): CaseDetail {
  return outsideRefundCase(
    {},
    {
      topic: 'stripe_events',
      queue: 'ops',
      subject: {
        ...caseDetail().subject,
        type: 'system',
        id: 'stripe_events',
        code: '',
        title: 'Stripe',
        startsAt: null,
      },
      purchase: null,
      cause: { code: 'stripe_silent', facts: { since: '2026-12-24T13:07:00.000Z' } },
      forwardTo: [],
      outsideRefund: null,
      ...overrides,
    }
  );
}
