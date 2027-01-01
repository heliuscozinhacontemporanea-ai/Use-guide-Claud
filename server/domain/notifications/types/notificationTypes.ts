/**
 * Catálogo de avisos (D25). O aviso é gravado como tipo + dados; o texto sai no idioma de quem lê
 * (AGENTS.md §12.5). O assunto define o ícone, para onde o toque leva e o que a pessoa pode desligar.
 */
export const NOTIFICATION_TYPES = {
  purchase_ticket_paid: 'purchases',
  purchase_booking_paid: 'purchases',
  purchase_waiting_tickets: 'purchases',
  purchase_waiting_booking: 'purchases',
  purchase_expired: 'purchases',
  purchase_late_refund: 'purchases',
  purchase_unmatched_refund: 'purchases',
  refund_refused: 'purchases',
  refund_pix_key_again: 'purchases',
  refund_pix_sent: 'purchases',
  refund_accepted: 'purchases',
  purchase_disputed: 'purchases',
  purchase_dispute_kept: 'purchases',
  purchase_dispute_returned: 'purchases',
  ticket_reminder_day: 'tickets',
  ticket_reminder_soon: 'tickets',
  booking_reminder_day: 'bookings',
  booking_reminder_soon: 'bookings',
  review_request: 'reviews',
  review_reply_received: 'reviews',
  review_report_decided: 'reviews',
  account_username_changed: 'account',
  terms_updated_buyer: 'account',
  terms_updated_partner: 'account',
  ticket_received: 'tickets',
  ticket_returned: 'tickets',
  ticket_link_accepted: 'tickets',
  courtesy_received: 'tickets',
  promoter_invited: 'tickets',
  gate_staff_invited: 'tickets',
  courtesy_canceled: 'tickets',
  ticket_qr_replaced: 'tickets',
  ticket_return_requested: 'tickets',
  ticket_returned_by_team: 'tickets',
  case_reply: 'messages',
  purchase_refunded_app_failure: 'purchases',
  purchase_canceled_by_team: 'purchases',
  event_canceled: 'tickets',
  event_postponed: 'tickets',
  booking_canceled: 'purchases',
  booking_rescheduled: 'bookings',
  booking_provider_arrived: 'bookings',
  booking_no_show_marked: 'bookings',
  booking_absence_in_review: 'bookings',
  booking_absence_refunded_buyer: 'purchases',
  booking_confirmation_asked: 'bookings',
  sale_ticket: 'sales',
  sale_booking: 'sales',
  sale_claim_opened: 'operations',
  sale_disputed: 'operations',
  sale_dispute_won: 'operations',
  sale_dispute_penalty: 'operations',
  sale_dispute_covered: 'operations',
  sale_dispute_lost: 'operations',
  sale_refunded_app_failure: 'operations',
  sale_canceled_by_team: 'operations',
  courtesy_link_accepted: 'operations',
  promoter_accepted: 'operations',
  promoter_declined: 'operations',
  booking_absence_reported: 'operations',
  booking_absence_refunded_partner: 'operations',
  booking_confirmation_denied: 'operations',
  booking_confirmation_refunded_partner: 'operations',
  booking_confirmation_expired_partner: 'operations',
  partner_day_summary: 'operations',
  partner_slot_soon: 'operations',
  partner_rental_day: 'operations',
  partner_gate_soon: 'operations',
  partner_entries_soon: 'operations',
  review_received: 'partnerReviews',
  review_updated: 'partnerReviews',
  account_due_document: 'finance',
  account_due_bank: 'finance',
  account_due_details: 'finance',
  deposit_refused: 'finance',
  payout_refused: 'finance',
  payout_pix_key: 'finance',
  payout_pix_key_again: 'finance',
  payout_pix_sent: 'finance',
  plan_expiring: 'finance',
  plan_renewal_failed: 'finance',
  sale_daily_digest: 'sales',
  listing_claim_approved: 'account',
  listing_claim_rejected: 'account',
  listing_claim_returned: 'account',
  admin_message: 'messages',
} as const;

export type NotificationType = keyof typeof NOTIFICATION_TYPES;
export type NotificationCategory = (typeof NOTIFICATION_TYPES)[NotificationType] | 'news';

/** Dados que entram no texto traduzido. Nada de PII além do que a pessoa já vê no app. */
export type NotificationParams = Record<string, string | number>;

/** Para onde o toque leva. O app monta a rota; o servidor não conhece URLs. */
export interface NotificationLink {
  screen:
    | 'tickets'
    | 'bookings'
    | 'purchases'
    | 'reviews'
    | 'account'
    | 'partner'
    | 'item'
    | 'event'
    | 'promotions'
    | 'gate'
    | 'terms'
    | 'partner_terms'
    | 'partner_agenda'
    | 'partner_slot'
    | 'partner_gate'
    | 'partner_offer_bookings'
    | 'partner_sale'
    | 'partner_account'
    | 'support_case';
  /**
   * `partner_slot`: o horário; `partner_gate`: `session:<sessão>` ou `slot:<horário>`;
   * `partner_offer_bookings`: a oferta; `partner_sale`: `ticket_order:<pedido>` ou `booking:<reserva>`;
   * `partner_account`: a conta de recebimento; `support_case`: o atendimento; `purchases`: a compra que espera o pagamento, como em `partner_sale`.
   */
  id?: string;
  /** Dia da Agenda do painel ("AAAA-MM-DD", na hora do estabelecimento). */
  date?: string;
}

export interface NewNotification {
  recipientUid: string;
  type: NotificationType;
  params?: NotificationParams;
  link?: NotificationLink;
  /** Mesmo aviso não é gravado duas vezes (vira o id do documento). */
  dedupeKey?: string;
}

/** Escolhas da pessoa (D25, revisão). O resto chega sempre. */
export interface NotificationPreferences {
  /** Aviso de que a vaga vai voltar à venda sem o pagamento (D56). */
  purchaseReminders: boolean;
  reviewRequests: boolean;
  news: boolean;
  salesAlerts: 'each' | 'daily';
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  purchaseReminders: true,
  reviewRequests: true,
  news: false,
  salesAlerts: 'each',
};

/** Avisos somem da central depois de 90 dias (TTL do Firestore em `expiresAt`). */
export const NOTIFICATION_RETENTION_DAYS = 90;

/**
 * Tipos opcionais (D25, revisão): só saem com a escolha ligada e nunca das 23h30 às 5h30 (Fortaleza).
 * Novidades entram aqui quando existirem.
 */
export const OPTIONAL_TYPES: Partial<
  Record<NotificationType, 'purchaseReminders' | 'reviewRequests' | 'news'>
> = {
  purchase_waiting_tickets: 'purchaseReminders',
  purchase_waiting_booking: 'purchaseReminders',
  review_request: 'reviewRequests',
};

/**
 * Ficam só na central, sem push: a compra por terminar toca o celular uma vez só, antes de a vaga
 * voltar à venda (D56).
 */
export const CENTER_ONLY_TYPES: ReadonlySet<NotificationType> = new Set(['purchase_expired']);
