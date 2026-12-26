import type { PurchasesTranslation } from './purchasesResources';

export const purchasesFr: PurchasesTranslation = {
  menuItem: 'Achats et paiements',
  title: 'Achats',
  tabsLabel: 'Achats',
  tabs: {
    done: 'Terminés',
    pending: 'En attente',
    pendingCount: 'En attente ({{count}})',
    canceled: 'Annulés',
  },
  empty: {
    done: 'Aucun achat terminé.',
    pending: 'Aucun achat en attente de paiement.',
    canceled: 'Aucun achat annulé.',
  },
  loading: 'Chargement de vos achats…',
  service: {
    event: 'Événement le {{date}}',
    tour: 'Excursion le {{date}}',
    private_entry: 'Entrée le {{date}}',
    rental: 'Location le {{date}}',
    transfer: 'Transfert le {{date}}',
  },
  status: {
    paid: 'Payé',
    partiallyRefunded: 'Payé · remboursé en partie',
    awaitingPayment: 'En attente de paiement · jusqu’à {{time}}',
    awaitingPaymentNoTime: 'En attente de paiement',
    processing: 'Paiement en cours de confirmation',
    disputed: 'En litige',
    noShow: 'Absent',
    refunded: 'Remboursé',
    refundedAmount: 'Remboursé {{amount}}',
    notCompleted: 'Paiement non finalisé',
    canceledByPartner: 'Annulé par l’établissement',
  },
  pay: 'Payer',
  resume: {
    expired: 'Le délai de paiement est écoulé et rien n’a été débité.',
    checking: 'Vérification des places restantes…',
    continue: 'Reprendre l’achat',
    booking: {
      soldOut: 'Cet horaire est complet.',
      tooFew: 'Cet horaire n’a plus de place pour tout le monde.',
      others: 'Voir d’autres horaires',
      goneTitle: 'Choisissez un autre horaire',
    },
    tickets: {
      soldOut: 'Ces billets sont épuisés.',
      tooFew: 'Il n’y a plus assez de billets pour tout le monde.',
      others: 'Voir d’autres billets',
    },
  },
  number: {
    label: 'Numéro d’achat',
    copy: 'Copier le numéro {{number}}',
    copied: 'Numéro copié',
    copyFailed: 'Copie impossible',
  },
  receipt: {
    title: 'Achat',
    boughtAt: 'Acheté le {{date}}',
    tickets_one: '{{count}} billet',
    tickets_other: '{{count}} billets',
    participants_one: '{{count}} participant',
    participants_other: '{{count}} participants',
    discount: 'Réduction',
    serviceFee: 'Frais de service',
    transactionFee: 'Frais de transaction',
    total: 'Total payé',
    refund: 'Remboursement',
    finalAmount: 'Montant final',
    policy: 'Politique d’annulation : {{title}}. {{description}}',
    ticketsTitle: 'Billets',
    ticketRow: 'Billet {{number}} · {{name}}',
    transferredTickets_one: '{{count}} billet est avec une autre personne.',
    transferredTickets_other: '{{count}} billets sont avec d’autres personnes.',
    viewBooking: 'Voir la réservation',
    cancel: 'Annuler l’achat',
    cancelEndedTickets:
      'Le délai d’annulation avec remboursement est terminé. Vos billets restent valables.',
    cancelEndedBooking:
      'Le délai d’annulation avec remboursement est terminé. Votre réservation reste valable.',
  },
  cancellation: {
    title: 'Si vous annulez',
    first: {
      all: 'Jusqu’au {{time}}, tout est remboursé : {{amount}}.',
      tickets: 'Jusqu’au {{time}}, le prix des billets est remboursé : {{amount}}.',
      booking: 'Jusqu’au {{time}}, le prix de la réservation est remboursé : {{amount}}.',
      part: 'Jusqu’au {{time}}, {{percent}} % sont remboursés : {{amount}}.',
    },
    next: {
      all: 'Ensuite, jusqu’au {{time}}, tout est remboursé : {{amount}}.',
      tickets: 'Ensuite, jusqu’au {{time}}, le prix des billets est remboursé : {{amount}}.',
      booking: 'Ensuite, jusqu’au {{time}}, le prix de la réservation est remboursé : {{amount}}.',
      part: 'Ensuite, jusqu’au {{time}}, {{percent}} % sont remboursés : {{amount}}.',
    },
  },
  confirm: {
    title: 'Annuler l’achat ?',
    refundLabel: 'Remboursement',
    withdrawal:
      'Vous êtes dans le délai de rétractation et tout vous est remboursé. Valable jusqu’au {{date}}.',
    withdrawalWithFee:
      'Vous êtes dans le délai de rétractation : tout vous est remboursé, frais compris. Valable jusqu’au {{date}}.',
    reschedule: 'La date a changé et tout vous est remboursé. Valable jusqu’au {{date}}.',
    rescheduleWithFee:
      'La date a changé : tout vous est remboursé, frais compris. Valable jusqu’au {{date}}.',
    policy:
      'Selon la politique {{policy}}, vous récupérez {{percent}} % du montant. Valable jusqu’au {{date}}.',
    policyKeepsFee:
      'Selon la politique {{policy}}, vous récupérez {{percent}} % du prix. Les frais ne sont pas remboursés. Valable jusqu’au {{date}}.',
    note: 'Le montant revient sur le même moyen de paiement.',
    confirm: 'Annuler l’achat',
    keep: 'Garder l’achat',
  },
  feedback: {
    canceled: 'Achat annulé. Le remboursement revient sur le même moyen de paiement.',
  },
};
