import type { TicketManagerTranslation } from './ticketManagerResources';

export const ticketManagerFr: TicketManagerTranslation = {
  tabsLabel: 'Sections de l’événement',
  tabs: {
    lots: 'Billets ({{total}})',
    sales: 'Ventes',
    attendees: 'Commandes ({{total}})',
    checkin: 'Check-in ({{total}})',
    refunds: 'Remboursements ({{total}})',
    finance: 'Finances',
  },
  sales: {
    empty: 'Aucune vente à cette date pour le moment.',
    gross: 'Recette brute',
    discounts: 'Remises',
    platformFee: 'Commission Use Guide',
    paymentFee: 'Frais Stripe',
    refunds: 'Remboursements',
    net: 'Recette nette',
    paidTickets: 'Billets payés',
    freeTickets: 'Inscriptions gratuites',
    checkIns: 'Check-ins effectués',
    paidOrders: 'Commandes confirmées',
  },
  orders: {
    empty: 'Aucune commande pour cet événement pour le moment.',
    ref: 'Commande #{{id}}',
    status: {
      pending_payment: 'En attente de paiement',
      payment_processing: 'Paiement en cours',
      paid: 'Payée',
      payment_failed: 'Paiement refusé',
      expired: 'Expirée',
      canceled: 'Annulée',
      refund_pending: 'Remboursement en cours',
      partially_refunded: 'Remboursement partiel',
      refunded: 'Remboursée',
      disputed: 'En litige',
    },
  },
  refunds: {
    empty: 'Aucun remboursement pour cet événement.',
    status: {
      requested: 'Remboursement demandé',
      pending_provider: 'Remboursement en cours',
      approved: 'Remboursement effectué',
      failed: 'Échec du remboursement',
      rejected: 'Remboursement refusé',
    },
  },
};
