import type { GuidePublication, ListingStep } from '../../../domain/guide';
import type { PaymentAccountDueKind } from '../../../domain/payment';
import type { PartnerFirstSteps } from './buildFirstSteps';
import type { PromoCodesSummary } from '../../../domain/promotions';
/** Leitura do Início do painel do parceiro (D27). Textos ficam no app; aqui só tipo, ids e valores. */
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
  /** Estabelecimentos a que o item pertence; vazio quando não há como saber. */
  establishmentIds: string[];
  title: string | null;
  deadline: string | null;
  amountMinor?: number;
  /** Só em `account_due`: o que falta enviar. */
  dueKind?: PaymentAccountDueKind;
  /** Só em `payout_pix_key`: a venda que o app abre para pedir a chave. */
  sale?: PartnerSaleRef;
}

export interface PartnerSaleRef {
  /** 'ticket_order' ou 'booking'. */
  referenceType: string;
  referenceId: string;
}

export interface PartnerTodayItem {
  kind: 'slot' | 'session';
  id: string;
  /** Oferta (horário) ou evento (sessão). */
  parentId: string;
  establishmentIds: string[];
  title: string;
  offerKind?: string;
  startsAt: string;
  endsAt: string | null;
  sold: number;
  capacity: number;
  /** Só nos horários de reserva; nas sessões a portaria tem a própria contagem. */
  checkedIn: number | null;
  arrivedAt: string | null;
  /** Só nos horários de reserva: "Iniciar serviço" já tocado (C4). */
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

/** Próxima sessão de evento, para o cartão "Próximo evento". */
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

export interface PartnerHomePromoters {
  eventId: string;
  title: string;
  establishmentIds: string[];
  owedMinor: number;
  /** Os três que mais venderam. */
  top: Array<{ username: string | null; tickets: number; owedMinor: number }>;
}

/** Vagas de reserva de um dia (00:00 em Fortaleza) de um estabelecimento, nos próximos 7 dias. */
export interface PartnerWeekDay {
  date: string;
  establishmentIds: string[];
  sold: number;
  capacity: number;
}

export interface PartnerHomeView {
  /** Cartões do Início, na ordem que o parceiro escolheu (ou o padrão). */
  cards: string[];
  /** Fuso do painel (D28): o do primeiro estabelecimento, ou o da plataforma. */
  timeZone: string;
  establishments: Array<{
    id: string;
    name: string;
    category: string;
    location: string;
    rating: number;
    reviewCount: number;
    /** Avaliações ainda sem resposta do estabelecimento. */
    unansweredReviews: number;
    timeZone?: string;
    /** Rascunho fica fora do guia até ser publicado (D34). */
    publication: GuidePublication;
    /** Passos de "Para aparecer no guia": o editor do anúncio mostra o ✓ ou o que falta (F2). */
    setupSteps: ListingStep[];
  }>;
  attention: PartnerAttentionItem[];
  /** O que falta para vender (painel por segmento); `null` quando está tudo pronto. */
  firstSteps?: PartnerFirstSteps | null;
  today: PartnerTodayItem[];
  /** Horários de ontem a amanhã e sessões até amanhã, para os cartões de "Agora" (D27). */
  agora: PartnerTodayItem[];
  numbers: {
    salesTodayMinor: number;
    salesTodayCount: number;
    /** `accounts`: CNPJs que recebem nesse dia. */
    nextPayout: { expectedAt: string; amountMinor: number; count: number; accounts: number } | null;
    /** Vendido no mês corrente e no anterior, de todos os CNPJs. */
    month: { currentMinor: number; previousMinor: number };
  };
  upcomingSessions: PartnerUpcomingSession[];
  /** Sessões com cortesia, de ontem em diante, em ordem de início. */
  guestSessions: PartnerGuestSession[];
  /** Divulgadores do próximo evento que tem algum (cartão "Divulgadores", D27). */
  promoters: PartnerHomePromoters | null;
  /** Cartão "Cupons": `null` sem cupom ativo nem uso na semana. */
  promoCodes: PromoCodesSummary | null;
  /** Tour do painel: `show` quando abre sozinho na entrada; `tipsOff` desliga as dicas. */
  tour: { show: boolean; tipsOff: boolean };
  week: PartnerWeekDay[];
  plans: Array<{ itemId: string; until: string | null }>;
  /** Para as linhas do Mais (p24). */
  summary: { documents: number; pendingVerifications: number };
}

export interface PartnerSessionInput {
  id: string;
  eventId: string;
  eventTitle: string;
  establishmentId: string | null;
  startsAt: string;
  endsAt: string | null;
  /** Fim das vendas pelo app: só depois dele a lista sem internet pode ser baixada (D21). */
  salesEndsAt: string;
  capacity: number;
  sold: number;
  /** Cortesias que ocupam lugar (D27); fora do "vendidos". */
  courtesies: number;
  /** Convidados que já entraram (C7); zero antes de a portaria abrir. */
  courtesiesEntered: number;
}
