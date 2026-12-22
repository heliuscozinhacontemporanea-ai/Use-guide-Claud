import type { PurchaseOutcomeTranslation } from './purchaseOutcomeResources';

export const purchaseOutcomeEn: PurchaseOutcomeTranslation = {
  confirming: {
    title: 'Confirming your payment…',
    text: 'This usually takes a few seconds. This page updates by itself.',
  },
  slow: {
    title: 'Your payment isn’t confirmed yet',
    text: 'The bank is taking a while to respond. You can leave this page: we’ll let you know when the payment is confirmed.',
    action: 'View my purchases',
  },
  confirmedTitle: 'Payment confirmed',
  declinedTitle: 'Payment declined',
  declinedAction: 'Try again',
  expiredTitle: 'Time to pay has run out',
  lateRefundTitle: 'Your payment arrived too late',
  loadErrorTitle: 'We couldn’t check your payment',
  loadErrorText: 'Check your connection and try again.',
  payErrorTitle: 'We couldn’t open the payment',
  payErrorText: 'Try again in a few moments.',
  total: 'Total',
  payTotal: 'Total: {{amount}}',
  pay: 'Pay {{amount}}',
  payLoading: 'Loading payment…',
  close: 'Close',
  signIn: {
    title: 'Sign in to see your payment',
    text: 'Use the same account you bought with.',
  },
  tickets: {
    item: 'Event',
    order: 'Order',
    confirmedText: 'Your tickets are in the menu, under Tickets.',
    confirmedAction: 'View tickets',
    declinedText:
      'The bank declined the payment and you weren’t charged. Your tickets are held until {{time}}.',
    expiredText: 'You weren’t charged, and the tickets are back on sale.',
    expiredAction: 'Choose tickets again',
    lateRefundText:
      'The tickets had already been sold. A refund of {{amount}} has been requested and will go back to the same payment method.',
    lateRefundAction: 'View event',
    payTitle: 'Complete payment for order #{{id}}',
    hold: 'Your tickets are held until {{time}}.',
  },
  booking: {
    item: 'Booking',
    order: 'Code',
    confirmedText: 'Your booking is in the menu, under My bookings.',
    confirmedAction: 'View my bookings',
    declinedText:
      'The bank declined the payment and you weren’t charged. Your spot is held until {{time}}.',
    expiredText: 'You weren’t charged, and the spot is back on sale.',
    expiredAction: 'Book again',
    lateRefundText:
      'The spot had already been sold. A refund of {{amount}} has been requested and will go back to the same payment method.',
    lateRefundAction: 'View listing',
    payTitle: 'Complete payment for booking #{{id}}',
    hold: 'Your spot is held until {{time}}.',
  },
};
