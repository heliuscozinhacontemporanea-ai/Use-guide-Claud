import type { TicketManagerTranslation } from './ticketManagerResources';

export const ticketManagerEn: TicketManagerTranslation = {
  tabsLabel: 'Event sections',
  tabs: {
    lots: 'Tickets ({{total}})',
    sales: 'Sales',
    attendees: 'Orders ({{total}})',
    checkin: 'Check-in ({{total}})',
    refunds: 'Refunds ({{total}})',
    finance: 'Finance',
  },
  sales: {
    empty: 'No sales on this date yet.',
    gross: 'Gross revenue',
    discounts: 'Discounts',
    platformFee: 'Use Guide commission',
    paymentFee: 'Stripe fees',
    refunds: 'Refunds',
    net: 'Net revenue',
    paidTickets: 'Paid tickets',
    freeTickets: 'Free registrations',
    checkIns: 'Check-ins done',
    paidOrders: 'Confirmed orders',
  },
  orders: {
    empty: 'No orders for this event yet.',
    ref: 'Order #{{id}}',
    status: {
      pending_payment: 'Awaiting payment',
      payment_processing: 'Payment processing',
      paid: 'Paid',
      payment_failed: 'Payment declined',
      expired: 'Expired',
      canceled: 'Canceled',
      refund_pending: 'Refund in progress',
      partially_refunded: 'Partially refunded',
      refunded: 'Refunded',
      disputed: 'Disputed',
    },
  },
  refunds: {
    empty: 'No refunds for this event.',
    status: {
      requested: 'Refund requested',
      pending_provider: 'Refund processing',
      approved: 'Refund completed',
      failed: 'Refund failed',
      rejected: 'Refund rejected',
    },
  },
};
