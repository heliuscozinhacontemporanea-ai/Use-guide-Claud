import type { PurchaseOutcomeTranslation } from './purchaseOutcomeResources';

export const purchaseOutcomeFr: PurchaseOutcomeTranslation = {
  confirming: {
    title: 'Confirmation du paiement…',
    text: 'Cela prend en général quelques secondes. Cette page se met à jour toute seule.',
  },
  slow: {
    title: 'Le paiement n’est pas encore confirmé',
    text: 'La banque met du temps à répondre. Vous pouvez quitter cette page : nous vous préviendrons quand le paiement sera confirmé.',
    action: 'Voir mes achats',
  },
  confirmedTitle: 'Paiement confirmé',
  declinedTitle: 'Paiement refusé',
  declinedAction: 'Réessayer',
  expiredTitle: 'Le temps pour payer est écoulé',
  lateRefundTitle: 'Le paiement est arrivé après le délai',
  loadErrorTitle: 'Impossible de vérifier le paiement',
  loadErrorText: 'Vérifiez votre connexion et réessayez.',
  payErrorTitle: 'Impossible d’ouvrir le paiement',
  payErrorText: 'Réessayez dans quelques instants.',
  total: 'Total',
  payTotal: 'Total : {{amount}}',
  pay: 'Payer {{amount}}',
  payLoading: 'Chargement du paiement…',
  close: 'Fermer',
  signIn: {
    title: 'Connectez-vous pour voir votre paiement',
    text: 'Utilisez le compte de l’achat.',
  },
  tickets: {
    item: 'Événement',
    order: 'Commande',
    confirmedText: 'Vos billets sont dans le menu, sous Billets.',
    confirmedAction: 'Voir les billets',
    declinedText:
      'La banque a refusé le paiement et rien n’a été débité. Vos billets sont réservés jusqu’à {{time}}.',
    expiredText: 'Rien n’a été débité, et les billets sont de nouveau en vente.',
    expiredAction: 'Choisir à nouveau des billets',
    lateRefundText:
      'Les billets avaient déjà été vendus. Le remboursement de {{amount}} a été demandé et arrivera par le même moyen de paiement.',
    lateRefundAction: 'Voir l’événement',
    payTitle: 'Finaliser le paiement de la commande n° {{id}}',
    hold: 'Vos billets sont réservés jusqu’à {{time}}.',
  },
  booking: {
    item: 'Réservation',
    order: 'Code',
    confirmedText: 'Votre réservation est dans le menu, sous Mes réservations.',
    confirmedAction: 'Voir mes réservations',
    declinedText:
      'La banque a refusé le paiement et rien n’a été débité. Votre place est réservée jusqu’à {{time}}.',
    expiredText: 'Rien n’a été débité, et la place est de nouveau en vente.',
    expiredAction: 'Réserver à nouveau',
    lateRefundText:
      'La place avait déjà été vendue. Le remboursement de {{amount}} a été demandé et arrivera par le même moyen de paiement.',
    lateRefundAction: 'Voir l’annonce',
    payTitle: 'Finaliser le paiement de la réservation n° {{id}}',
    hold: 'Votre place est réservée jusqu’à {{time}}.',
  },
};
