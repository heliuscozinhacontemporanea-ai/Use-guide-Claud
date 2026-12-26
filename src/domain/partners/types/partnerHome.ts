/** Início do painel (D27), como a rota `/api/partner-home` devolve. Textos ficam no i18n. */
export type PartnerAttentionKind =
  | 'provider_absence'
  | 'sale_claim'
  | 'payout_pix_key'
  | 'debt'
  | 'payment_account'
  | 'account_due'
  | 'deposit_refused'
  | 'verification_rejected'
  | 'plan_expiring'
  | 'partner_terms';

export interface PartnerAttentionItem {
  kind: PartnerAttentionKind;
  refId: string;
  establishmentIds: string[];
  title: string | null;
  deadline: string | null;
  amountMinor?: number;
  /** Só em `account_due`: o que falta enviar. */
  dueKind?: 'person_document' | 'company_document' | 'bank_account' | 'details';
  /** Só em `payout_pix_key`: a venda que pede a chave. */
  sale?: PartnerSaleRef;
}

/** Venda que abre na folha dela (domínio payment, montada pela composição). */
export interface PartnerSaleRef {
  referenceType: 'ticket_order' | 'booking';
  referenceId: string;
}

export interface PartnerTodayItem {
  kind: 'slot' | 'session';
  id: string;
  parentId: string;
  establishmentIds: string[];
  title: string;
  offerKind?: string;
  startsAt: string;
  endsAt: string | null;
  sold: number;
  capacity: number;
  checkedIn: number | null;
  arrivedAt: string | null;
  /** Só nos horários de reserva: quando o prestador tocou "Iniciar serviço" (C4). */
  startedAt?: string | null;
  /** Só nas sessões: fim das vendas pelo app, quando a lista sem internet fica disponível (D21). */
  salesEndsAt?: string;
  /** Só nas sessões: cortesias que ocupam lugar (D27). */
  courtesies?: number;
  /** Só nos horários de reserva, para os cartões de "Agora" (D27). */
  bookings?: number;
  waitingBookings?: number;
  meetingPoint?: string | null;
  serviceEndsAt?: string;
}

export interface PartnerEstablishment {
  id: string;
  name: string;
  category: string;
  location: string;
  rating: number;
  reviewCount: number;
  unansweredReviews: number;
  timeZone?: string;
  /** Rascunho fica fora do guia até ser publicado (D34). */
  publication: 'draft' | 'published';
  /** Passos de "Para aparecer no guia", com o que falta (editor do anúncio, F2). */
  setupSteps: ListingStep[];
}

export interface PartnerUpcomingSession {
  id: string;
  eventId: string;
  title: string;
  establishmentIds: string[];
  startsAt: string;
  sold: number;
  capacity: number;
  courtesies: number;
}

/** Sessão com convidados, para o cartão Convidados (C7). */
export interface PartnerGuestSession {
  id: string;
  eventId: string;
  title: string;
  establishmentIds: string[];
  startsAt: string;
  endsAt: string | null;
  courtesies: number;
  /** Convidados que já passaram pela portaria; zero antes de ela abrir. */
  entered: number;
}

/** Divulgadores do próximo evento que tem algum (D27). */
export interface PartnerHomePromoters {
  eventId: string;
  title: string;
  establishmentIds: string[];
  owedMinor: number;
  top: Array<{ username: string | null; tickets: number; owedMinor: number }>;
}

/** Vagas de reserva de um dia (00:00 no fuso do painel, D28) de um estabelecimento. */
export interface PartnerWeekDay {
  date: string;
  establishmentIds: string[];
  sold: number;
  capacity: number;
}

export type FirstStepSegment =
  'tours' | 'rentals' | 'transfers' | 'events' | 'attraction' | 'lodging' | 'restaurant';

export interface PartnerFirstStep {
  id: 'verify' | 'account' | 'offer' | 'slots' | 'event';
  done: boolean;
  /** `pending`: verificação em análise; `locked`: depende do passo anterior. */
  state?: 'pending' | 'locked';
  itemId: string;
  /** Horários: a oferta que o passo abre (F3). */
  offerId?: string;
}

/** Passo de "Para aparecer no guia" (D34), com os campos que faltam. */
export type ListingStepId = 'name' | 'photos' | 'about' | 'where' | 'details' | 'contacts';

export interface ListingStep {
  id: ListingStepId;
  done: boolean;
  missing: string[];
}

/** O guia de passos do Início (D34), como `/api/partner-home` devolve. */
export interface PartnerFirstSteps {
  segment: FirstStepSegment;
  title: 'prepare' | 'start' | 'complete';
  /** O anúncio que o cartão acompanha. */
  listing: {
    itemId: string;
    name: string;
    publication: 'draft' | 'published';
    steps: ListingStep[];
  };
  /** O que falta para vender (ou o selo, na vitrine). */
  steps: PartnerFirstStep[];
}

export interface PartnerHomeView {
  cards: string[];
  /** Fuso do painel (D28): o do primeiro estabelecimento, ou o da plataforma. */
  timeZone: string;
  establishments: PartnerEstablishment[];
  attention: PartnerAttentionItem[];
  firstSteps?: PartnerFirstSteps | null;
  today: PartnerTodayItem[];
  /** Horários de ontem a amanhã e sessões até amanhã; o aparelho escolhe os cartões de "Agora". */
  agora: PartnerTodayItem[];
  numbers: {
    salesTodayMinor: number;
    salesTodayCount: number;
    nextPayout: { expectedAt: string; amountMinor: number; count: number; accounts: number } | null;
    month: { currentMinor: number; previousMinor: number };
  };
  upcomingSessions: PartnerUpcomingSession[];
  /** Sessões com cortesia, de ontem em diante, em ordem de início. */
  guestSessions: PartnerGuestSession[];
  promoters: PartnerHomePromoters | null;
  /** Cartão "Cupons": `null` sem cupom ativo nem uso na semana. */
  promoCodes: PartnerHomePromoCodes | null;
  /** Tour do painel: `show` quando abre sozinho na entrada; `tipsOff` desliga as dicas. */
  tour: { show: boolean; tipsOff: boolean };
  week: PartnerWeekDay[];
  plans: Array<{ itemId: string; until: string | null }>;
  summary: { documents: number; pendingVerifications: number };
}

export type PartnerCatalogEventStatus = 'published' | 'draft' | 'paused' | 'ended';

/** Linha de evento no Catálogo (p09), como `/api/partner-home/catalog` devolve. */
export interface PartnerCatalogEvent {
  id: string;
  title: string;
  establishmentIds: string[];
  status: PartnerCatalogEventStatus;
  missing: 'cover' | 'sessions' | null;
  sessions: number;
  nextStartsAt: string | null;
  lastStartsAt: string | null;
  sold: number;
}

export type PartnerOrderStatus =
  'paid' | 'refund_requested' | 'partially_refunded' | 'refunded' | 'disputed';

/** Pedido na página do evento (p11, p12): sem e-mail nem documento do comprador. */
export interface PartnerEventOrder {
  id: string;
  code: string;
  buyerName: string | null;
  /** @ do divulgador do link usado na compra (D27). */
  promoterUsername: string | null;
  occurrenceId: string;
  tickets: number;
  createdAt: string;
  status: PartnerOrderStatus;
  lines: Array<{ name: string; unitPriceMinor: number; quantity: number }>;
  /** Taxas pagas pelo comprador, além do preço dos ingressos. */
  buyerFeesMinor: number;
  paymentMethod: 'card' | 'pix' | 'other' | null;
  refund: {
    state: 'in_progress' | 'done' | 'failed' | 'rejected';
    amountMinor: number;
    full: boolean;
    at: string;
  } | null;
}

/** Resumo dos cupons para o cartão do Início. */
export interface PartnerHomePromoCodes {
  active: number;
  weekUses: number;
  top: { code: string; uses: number } | null;
  alert:
    | { code: string; kind: 'ending'; endsAt: string }
    | { code: string; kind: 'running_out'; used: number; max: number }
    | null;
}

/** Página do evento · Vendas, como `/api/partner-home/events/:id/sales` devolve. */
/** Vendas de um lote na página do evento (A5): sem cortesias e sem o que já foi reembolsado. */
export interface PartnerEventLot {
  id: string;
  occurrenceId: string;
  name: string;
  priceMinor: number;
  quantity: number;
  sold: number;
  /** Preço dos ingressos vendidos, antes dos cupons. */
  soldMinor: number;
  status: 'on_sale' | 'sold_out' | 'not_started' | 'paused' | 'ended';
  salesStartsAt: string | null;
  salesEndsAt: string | null;
  /** Ingressos por dia (`YYYY-MM-DD` no fuso do evento); só os dias com venda. */
  days: Array<{ day: string; count: number }>;
}

export interface PartnerEventSales {
  event: { id: string; title: string; status: PartnerCatalogEventStatus; sessions: number };
  soldMinor: number;
  ticketsSold: number;
  receiveMinor: number;
  /** A conta de "Você recebe" (A4): ingressos − cupons − reembolsos − taxa − ajustes. */
  breakdown: {
    ticketsMinor: number;
    discountMinor: number;
    refundedMinor: number;
    platformFeeMinor: number;
    adjustmentsMinor: number;
    buyerFeesMinor: number;
  };
  /** CNPJ mascarado da conta que recebe; `null` enquanto não há venda. */
  payoutDocument: string | null;
  lots: PartnerEventLot[];
  /** Fuso do evento: os dias dos lotes estão nele. */
  timeZone: string;
  sessions: Array<{
    id: string;
    startsAt: string;
    sold: number;
    capacity: number;
    courtesies: number;
  }>;
  /** Pedidos mostrados na página; a lista vem por página em `/orders`. */
  ordersTotal: number;
}

export type PartnerEventOrdersFilter = 'all' | 'refunds';

export interface PartnerEventOrdersQuery {
  q?: string;
  filter: PartnerEventOrdersFilter;
  cursor?: string;
}

/** Uma página de `/api/partner-home/events/:id/orders`. */
export interface PartnerEventOrdersPage {
  data: PartnerEventOrder[];
  nextCursor: string | null;
  total: number;
}

/** Venda dentro de um repasse (p21). */
export interface PartnerPayoutLine {
  id: string;
  title: string | null;
  referenceType: string;
  serviceStartsAt: string;
  timeZone: string | null;
  grossMinor: number;
  buyerFeesMinor: number;
  refundedMinor: number;
  platformFeeMinor: number;
  offsetMinor: number;
  netMinor: number;
}

/** Repasse na tela (p20): as vendas do mesmo CNPJ que caem no mesmo dia. */
export interface PartnerPayoutGroup {
  id: string;
  status: 'scheduled' | 'held' | 'paid';
  date: string;
  accountKey: string;
  account: { maskedDocument: string; name: string | null };
  amountMinor: number;
  holdReasons: string[];
  /** Venda paga por Pix, fora do Stripe (D57). */
  pix: (PartnerSaleRef & { status: 'needs_key' | 'in_progress' | 'paid' }) | null;
  lines: PartnerPayoutLine[];
}

/** Ganhos, como `/api/partner-home/earnings` devolve. */
export interface PartnerEarnings {
  toReceiveMinor: number;
  receivedThisMonthMinor: number;
  payouts: PartnerPayoutGroup[];
  accounts: { count: number; ready: number };
}

export type PartnerReportPeriod = '7d' | '30d' | '12m';

/** Relatórios (p23), como `/api/partner-home/reports` devolve. */
export interface PartnerReports {
  period: PartnerReportPeriod;
  soldMinor: number;
  /** Fuso do painel (D28), em que os dias foram contados. */
  timeZone: string;
  buckets: Array<{ start: string; soldMinor: number }>;
  items: Array<{
    key: string;
    title: string | null;
    referenceType: string;
    soldMinor: number;
    sales: number;
    tickets: number;
    promoterTickets: number;
    people: number;
    groups: number;
  }>;
  truncated: boolean;
}
