import type { TicketCheckoutTranslation } from './ticketCheckoutResources';

export const ticketCheckoutFr: TicketCheckoutTranslation = {
  title: 'Billets et inscriptions',
  limit: 'Jusqu’à {{count}} par personne pour cette date',
  loading: 'Chargement des billets…',
  loadError: 'Impossible de charger les billets de cette date.',
  free: 'Gratuit',
  decrease: 'Diminuer la quantité de {{name}}',
  increase: 'Augmenter la quantité de {{name}}',
  sessionsLabel: 'Dates de l’événement',
  status: {
    soldOut: 'Complet',
    notStarted: 'Ventes bientôt ouvertes',
    ended: 'Ventes terminées',
    available_one: '{{count}} disponible',
    available_other: '{{count}} disponibles',
  },
  feeIncluded: 'frais de service de {{amount}} inclus',
  buyer: {
    name: 'Nom complet',
  },
  holder: 'Nom sur le billet {{number}}',
  holderOfLot: 'Nom sur le billet {{number}} · {{lot}}',
  policy: {
    title: 'Politique {{name}}',
  },
  registerFree: 'S’inscrire gratuitement',
  errors: {
    loginRequired: 'Connectez-vous à votre compte Use Guide pour réserver ou acheter des billets.',
    emailNotVerified: 'Confirmez votre e-mail pour acheter des billets.',
    selectSession: 'Sélectionnez une date de l’événement.',
    selectTicket: 'Sélectionnez au moins 1 billet.',
    buyerRequired: 'Renseignez le nom de l’acheteur.',
    createFailed: 'Impossible de réserver les billets. Réessayez.',
  },
  issued: {
    freeTitle: 'Inscription confirmée',
    paidTitle: 'Billets émis',
    qrAlt: 'QR code du billet {{number}}',
    defaultType: 'Billet',
    buyMore: 'Acheter d’autres billets',
  },
};
