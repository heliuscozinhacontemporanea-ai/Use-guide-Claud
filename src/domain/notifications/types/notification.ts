export interface TimestampLike {
  seconds?: number;
  nanoseconds?: number;
  toDate?: () => Date;
}

export type NotificationDate = string | number | Date | TimestampLike | null;

/** Para onde o toque leva (definido pelo servidor). */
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
   * `partner_account`: a conta de recebimento; `support_case`: o atendimento.
   */
  id?: string;
  /** Dia da Agenda do painel ("AAAA-MM-DD", na hora do estabelecimento). */
  date?: string;
}

/** Aviso como está no Firestore (D25): tipo + dados, sem texto pronto. */
export interface StoredNotification {
  id: string;
  recipientUid: string;
  type: string;
  params?: Record<string, string | number>;
  link?: NotificationLink | null;
  read: boolean;
  createdAt: NotificationDate;
}

export interface SendAdminNotificationPayload {
  recipientIds: string[] | 'all';
  title: string;
  message: string;
}
