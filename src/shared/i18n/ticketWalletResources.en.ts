import type { TicketWalletTranslation } from './ticketWalletResources';

export const ticketWalletEn: TicketWalletTranslation = {
  title: 'Tickets',
  tabsLabel: 'Tickets by date',
  loadError: "Couldn't load your tickets.",
  loading: 'Loading your tickets…',
  tabs: { upcoming: 'Upcoming ({{count}})', past: 'Past ({{count}})' },
  emptyUpcoming: 'No upcoming tickets. Tickets you buy show up here.',
  emptyPast: 'No tickets for past events.',
  session: 'Date and time: {{date}}',
  pass: {
    title: 'Ticket',
    position: 'Ticket {{number}} of {{total}}',
    name: 'Name',
    date: 'Date',
    loading: 'Loading the QR code…',
  },
  code: {
    title: 'Security code',
    label: 'Security code {{code}}',
    warning: 'Show it only at the entrance. Don’t send this code to anyone.',
    notYet: 'The security code appears on the day of the event, from {{date}}.',
  },
  order: 'Purchase {{number}}',
  actions: {
    showQr: 'Show QR',
    transfer: 'Transfer',
    return: 'Give back',
  },
  swap: {
    action: 'Problem with the QR code?',
    title: 'Replace the QR code?',
    message:
      'Use this if someone saw or copied your QR code. The current QR and code stop working, and you can only do this once. If the entrance is offline, the old QR may still pass until it updates: arrive early and show your ID if needed.',
    confirm: 'Replace QR code',
  },
  ticketStatus: {
    reserved: 'Reserved',
    issued: 'Issued',
    checked_in: 'Used',
    transferred: 'Transferred',
    disputed: 'Disputed',
    refund_pending: 'Refund in progress',
    refunded: 'Refunded',
    canceled: 'Canceled',
    void: 'Invalid',
    expired: 'Expired',
  },
  feedback: {
    qrSwapped: 'QR code replaced. The previous one and the old code no longer work.',
    refundRequested: 'Ticket given back. The refund goes back to the same payment method.',
  },
  errors: {
    qr: 'Could not generate the QR code.',
    qrSwap: 'Could not replace the QR code.',
    refund: 'Could not give back the ticket. Try again.',
  },
};
