import type { TicketCheckoutTranslation } from './ticketCheckoutResources';

export const ticketCheckoutEn: TicketCheckoutTranslation = {
  title: 'Tickets and registration',
  limit: 'Up to {{count}} per person for this date',
  loading: 'Loading tickets…',
  loadError: 'Could not load the tickets for this date.',
  free: 'Free',
  decrease: 'Decrease quantity of {{name}}',
  increase: 'Increase quantity of {{name}}',
  sessionsLabel: 'Event dates',
  status: {
    soldOut: 'Sold out',
    notStarted: 'Sales start soon',
    ended: 'Sales closed',
    available_one: '{{count}} available',
    available_other: '{{count}} available',
  },
  feeIncluded: 'includes a {{amount}} service fee',
  buyer: {
    name: 'Full name',
  },
  holder: 'Name on ticket {{number}}',
  holderOfLot: 'Name on ticket {{number}} · {{lot}}',
  policy: {
    title: '{{name}} policy',
  },
  registerFree: 'Register for free',
  errors: {
    loginRequired: 'Sign in to your Use Guide account to reserve or buy tickets.',
    emailNotVerified: 'Confirm your email to buy tickets.',
    selectSession: 'Select an event date.',
    selectTicket: 'Select at least 1 ticket.',
    buyerRequired: 'Fill in the buyer name.',
    createFailed: 'Could not reserve the tickets. Try again.',
  },
  issued: {
    freeTitle: 'Registration confirmed',
    paidTitle: 'Tickets issued',
    qrAlt: 'QR code of ticket {{number}}',
    defaultType: 'Ticket',
    buyMore: 'Buy more tickets',
  },
};
