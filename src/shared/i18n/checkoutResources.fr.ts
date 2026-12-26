import type { CheckoutTranslation } from './checkoutResources';

export const checkoutFr: CheckoutTranslation = {
  detailsTitle: 'Vos informations',
  payTitle: 'Payer',
  resultTitle: 'Paiement',
  continue: 'Continuer',
  units: {
    ticket_one: '{{count}} billet',
    ticket_other: '{{count}} billets',
    person_one: '{{count}} personne',
    person_other: '{{count}} personnes',
    group_one: '{{count}} groupe',
    group_other: '{{count}} groupes',
    vehicle_one: '{{count}} véhicule',
    vehicle_other: '{{count}} véhicules',
  },
  details: {
    show: 'Détails',
    hide: 'Moins de détails',
    label: '{{action}} : {{name}}',
    lotTitle: 'Ce que comprend le billet {{name}}',
    offerTitle: 'Ce qui est inclus',
    translated: 'Traduit automatiquement par Google',
    untranslated: 'Texte original, pas encore traduit',
    seeOriginal: 'Voir l’original',
    seeTranslation: 'Voir la traduction',
  },
  price: {
    main: { pix: '{{amount}} <s>avec Pix</s>', card: '{{amount}} <s>par carte</s>' },
    plain: { pix: '{{amount}} avec Pix', card: '{{amount}} par carte' },
    fees: 'dont {{amount}} de frais',
    counted: { pix: '{{units}} avec Pix', card: '{{units}} par carte' },
    loading: 'Chargement du prix…',
    unavailable: 'Le prix n’a pas pu être chargé.',
  },
  totals: {
    line: '{{count}} × {{label}}',
    discount: 'Code promo',
    promo: 'Code promo {{code}}',
    serviceFee: 'Frais de service',
    transactionFee: {
      pix: 'Frais de transaction avec Pix',
      card: 'Frais de transaction par carte',
    },
    total: 'Total',
    or: { pix: 'ou {{amount}} avec Pix', card: 'ou {{amount}} par carte' },
  },
  method: {
    legend: 'Moyen de paiement',
    pix: {
      title: 'Pix',
      description_one: 'Le code est valable {{count}} minute',
      description_other: 'Le code est valable {{count}} minutes',
    },
    card: { title: 'Carte bancaire', description: 'Paiement en une fois' },
    wallet: {
      title: 'Apple Pay ou Google Pay',
      description: 'Avec la carte enregistrée sur le téléphone',
    },
  },
  foreignCard: {
    title: 'Carte émise hors du Brésil',
    text: 'Le paiement coûte plus cher avec cette carte. Les frais de transaction passent de {{from}} à {{to}}.',
    other: 'Autre moyen de paiement',
  },
  totalChanged: {
    title: 'Le total a changé',
    text: 'Rien n’a été débité. Le nouveau total est de {{amount}}, avec les frais actuels.',
  },
  declined: {
    generic: 'La banque n’a pas accepté le paiement. Essayez une autre carte ou payez avec Pix.',
    funds:
      'Le plafond ou le solde de la carte est insuffisant. Essayez une autre carte ou payez avec Pix.',
    expired: 'Cette carte a expiré. Utilisez une autre carte ou payez avec Pix.',
    details:
      'Les données de la carte ne correspondent pas. Vérifiez le numéro, la date d’expiration et le code de sécurité.',
    limit:
      'La carte a été refusée après trop de tentatives. Utilisez une autre carte ou réessayez plus tard.',
    authentication:
      'La banque n’a pas pu confirmer votre identité. Réessayez ou utilisez une autre carte.',
    pixUnavailable: 'Pix n’est pas disponible pour cet achat. Payez par carte.',
    notStarted: 'Le paiement doit être rouvert. Fermez cette page et touchez Payer.',
  },
  cancel: {
    full: '<b>Annulez jusqu’au {{time}}</b> et recevez un remboursement intégral',
    withoutFee: {
      ticket: '<b>Annulez jusqu’au {{time}}</b> et récupérez le prix des billets',
      booking: '<b>Annulez jusqu’au {{time}}</b> et récupérez le prix de la réservation',
    },
    feeUntil: 'Les frais ne sont remboursés que jusqu’au {{time}}.',
    feeKept: 'Les frais ne sont pas remboursés.',
    partialOnly: '<b>Annulez jusqu’au {{time}}</b> et récupérez {{percent}} % du prix',
    thenPartial: 'Ensuite, {{percent}} % jusqu’au {{time}}.',
    none: 'Si vous annulez cet achat, il n’est pas remboursé.',
  },
  seller: 'Vendu par <b>{{name}}</b>',
  cnpj: 'CNPJ {{number}}',
  hold: {
    tickets: 'Billets réservés pendant {{time}}',
    booking: 'Places réservées pendant {{time}}',
    secure: 'Paiement sécurisé par Stripe',
  },
  promo: {
    open: 'J’ai un code promo',
    field: 'Code promo',
    apply: 'Appliquer',
    checking: 'Vérification du code promo…',
    remove: 'Retirer',
    removeLabel: 'Retirer le code promo {{code}}',
    percentTickets: '{{percent}} % sur les billets',
    percentBooking: '{{percent}} % sur la réservation',
    failed: 'Impossible de vérifier le code promo. Réessayez.',
    errors: {
      PROMO_INVALID: 'Code promo invalide. Vérifiez le code.',
      PROMO_NOT_STARTED: 'Ce code promo n’est pas encore valable.',
      PROMO_EXPIRED: 'Ce code promo a expiré.',
      PROMO_EXHAUSTED: 'Ce code promo est épuisé.',
      PROMO_ALREADY_USED: 'Vous avez déjà utilisé ce code promo.',
      PROMO_NOT_FOR_CHOICE: 'Ce code promo ne s’applique pas à votre choix.',
    },
  },
};
