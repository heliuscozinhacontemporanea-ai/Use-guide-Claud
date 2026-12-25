import { accountFr } from './accountResources.fr';
import { adminFinanceFr } from './adminFinanceResources.fr';
import { adminPanelFr } from './adminPanelResources.fr';
import { appAboutFr } from './appAboutResources.fr';
import { arrivalNoticeFr } from './arrivalNoticeResources.fr';
import { authFr } from './authResources.fr';
import { bookingsFr } from './bookingsResources.fr';
import { claimFr } from './claimResources.fr';
import { courtesyFr } from './courtesyResources.fr';
import { emailVerificationFr } from './emailVerificationResources.fr';
import { eventSessionsFr } from './eventSessionsResources.fr';
import { exploreFr } from './exploreResources.fr';
import { fleetFr } from './fleetResources.fr';
import { gateModeFr } from './gateModeResources.fr';
import { gateStaffFr } from './gateStaffResources.fr';
import { helpFr } from './helpResources.fr';
import { insightsFr } from './insightsResources.fr';
import { legalFr } from './legalResources.fr';
import { listingDetailFr } from './listingDetailResources.fr';
import { listingPlanFr } from './listingPlanResources.fr';
import { notifyFr } from './notifyResources.fr';
import { partnerAddSegmentFr } from './partnerAddSegmentResources.fr';
import { partnerAgoraFr } from './partnerAgoraResources.fr';
import { partnerCatalogFr } from './partnerCatalogResources.fr';
import { partnerEarningsFr } from './partnerEarningsResources.fr';
import { partnerFirstStepsFr } from './partnerFirstStepsResources.fr';
import { partnerGuideFr } from './partnerGuideResources.fr';
import { partnerPanelFr } from './partnerPanelResources.fr';
import { partnerSignupFr } from './partnerSignupResources.fr';
import { partnersFr } from './partnersResources.fr';
import { partnerTourFr } from './partnerTourResources.fr';
import { paymentAccountsFr } from './paymentAccountsResources.fr';
import { placeTimeFr } from './placeTimeResources.fr';
import { myReviewsFr, profileFr } from './profileResources.fr';
import { promoCodeFr } from './promoCodeResources.fr';
import { promoterFr } from './promoterResources.fr';
import { checkoutFr } from './checkoutResources.fr';
import { purchaseOutcomeFr } from './purchaseOutcomeResources.fr';
import { purchasesFr } from './purchasesResources.fr';
import { receivablesFr } from './receivablesResources.fr';
import type { TranslationResource } from './resources';
import { reviewReportsFr } from './reviewReportsResources.fr';
import { reviewsUiFr } from './reviewsUiResources.fr';
import { disputesFr } from './disputesResources.fr';
import { refundRecoveryFr } from './refundRecoveryResources.fr';
import { saleClaimsFr } from './saleClaimsResources.fr';
import { salesPolicyFr } from './salesPolicyResources.fr';
import { searchFr } from './searchResources.fr';
import { serviceProofFr } from './serviceProofResources.fr';
import { supportCasesFr } from './supportCasesResources.fr';
import { ticketCheckoutFr } from './ticketCheckoutResources.fr';
import { ticketErrorsFr } from './ticketErrorsResources.fr';
import { ticketGateFr } from './ticketGateResources.fr';
import { ticketLotsFr } from './ticketLotsResources.fr';
import { ticketManagerFr } from './ticketManagerResources.fr';
import { ticketSessionsFr } from './ticketSessionsResources.fr';
import { ticketWalletFr } from './ticketWalletResources.fr';
import { usernameFr } from './usernameResources.fr';
import { verificationFr } from './verificationResources.fr';
import { windFr } from './windResources.fr';

export const fr: TranslationResource = {
  bookings: bookingsFr,
  insights: insightsFr,
  listingPlan: listingPlanFr,
  partners: partnersFr,
  paymentAccounts: paymentAccountsFr,
  receivables: receivablesFr,
  refundRecovery: refundRecoveryFr,
  disputes: disputesFr,
  saleClaims: saleClaimsFr,
  supportCases: supportCasesFr,
  purchases: purchasesFr,
  checkout: checkoutFr,
  purchaseOutcome: purchaseOutcomeFr,
  profile: profileFr,
  account: accountFr,
  myReviews: myReviewsFr,
  reviewReports: reviewReportsFr,
  adminPanel: adminPanelFr,
  serviceProof: serviceProofFr,
  adminFinance: adminFinanceFr,
  ticketSessions: ticketSessionsFr,
  salesPolicy: salesPolicyFr,
  ticketCheckout: ticketCheckoutFr,
  ticketWallet: ticketWalletFr,
  ticketGate: ticketGateFr,
  username: usernameFr,
  claims: claimFr,
  appAbout: appAboutFr,
  notify: notifyFr,
  help: helpFr,
  eventSessions: eventSessionsFr,
  gateStaff: gateStaffFr,
  ticketLots: ticketLotsFr,
  ticketManager: ticketManagerFr,
  placeTime: placeTimeFr,
  search: searchFr,
  gateMode: gateModeFr,
  partnerPanel: partnerPanelFr,
  partnerCatalog: partnerCatalogFr,
  partnerEarnings: partnerEarningsFr,
  partnerFirstSteps: partnerFirstStepsFr,
  partnerGuide: partnerGuideFr,
  partnerAddSegment: partnerAddSegmentFr,
  listingDetail: listingDetailFr,
  auth: authFr,
  wind: windFr,
  explore: exploreFr,
  reviewsUi: reviewsUiFr,
  partnerSignup: partnerSignupFr,
  partnerAgora: partnerAgoraFr,
  courtesy: courtesyFr,
  promoters: promoterFr,
  promoCodes: promoCodeFr,
  partnerTour: partnerTourFr,
  arrivalNotice: arrivalNoticeFr,
  fleet: fleetFr,
  legal: legalFr,
  verification: verificationFr,
  emailVerification: emailVerificationFr,
  common: {
    language: 'Langue',
    loading: 'Chargement…',
    cancel: 'Annuler',
    retry: 'Réessayer',
    offline: 'Pas de connexion internet',
    share: {
      action: 'Partager {{name}}',
      message: 'Découvrez {{name}} sur Use Guide',
      copied: 'Lien copié',
      copyFailed: 'Impossible de copier le lien',
    },
    confirm: 'Confirmer',
    close: 'Fermer',
    notificationsArea: 'Notifications',
    phone: {
      countryCode: 'Indicatif du pays',
      chooseCountry: 'Choisir le pays',
      countryOption: '{{country}} ({{code}})',
      placeholder: 'Téléphone',
      required: 'Indiquez votre téléphone ou WhatsApp.',
      invalid: 'Vérifiez l’indicatif et le numéro de téléphone.',
    },
    seal: {
      label: 'Voir ce que signifie le badge Use Guide Vérifié',
      title: 'Use Guide Vérifié',
      explanation: 'Responsable vérifié par Use Guide · abonné à la formule Use Guide Vérifié.',
    },
    locales: {
      ptBR: 'Português (Brasil)',
      en: 'English',
      fr: 'Français',
    },
  },
  header: {
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    openSearch: 'Ouvrir la recherche',
    openManagementPanel: 'Ouvrir le panneau de gestion',
    openMyPanel: 'Ouvrir mon espace',
    back: 'Retour',
  },
  menu: {
    closeMenu: 'Fermer le menu',
    profileTitle: 'Profil',
    changeProfilePhoto: 'Changer la photo de profil',
    uploadingPhoto: 'Envoi de la photo…',
    userFallback: 'Utilisateur',
    signInOrRegister: 'Se connecter ou créer un compte',
    partnerInvite:
      'Vous avez un établissement ? <invite>Créez votre compte pour l’annoncer</invite>',
    continueEmail: 'Continuer avec l’e-mail',
    orUse: 'ou',
    continueGoogle: 'Continuer avec Google',
    managementPanel: 'Panneau de gestion',
    myPanel: 'Mon panneau',
    authErrors: {
      popupBlocked:
        'Le navigateur a bloqué la fenêtre Google. Autorisez les fenêtres pour continuer.',
      unauthorizedDomain:
        'Cette adresse n’est pas autorisée à se connecter. Essayez l’app officielle.',
      generic:
        'Impossible de se connecter avec Google. Réessayez ou connectez-vous avec e-mail et mot de passe.',
    },
  },
  navigation: {
    label: 'Navigation principale',
    explore: 'Explorer',
    experiences: 'Expériences',
    services: 'Services',
    allExperiences: 'Toutes',
    allServices: 'Tous',
    events: 'Événements',
    tours: 'Excursions',
    transfers: 'Transferts',
    rentals: 'Locations',
    accommodations: 'Hébergement',
    restaurants: 'Restaurants',
    attractions: 'Attractions',
    tips: 'Conseils',
  },
  errors: {
    ticketing: ticketErrorsFr,
    appCheck: {
      APP_CHECK_REQUIRED: 'Impossible de vérifier cet appareil. Rechargez la page et réessayez.',
      APP_CHECK_INVALID: 'Impossible de vérifier cet appareil. Rechargez la page et réessayez.',
    },
    media: {
      IMAGE_TOO_LARGE: "L'image dépasse 6 Mo. Choisissez une image plus légère.",
      INVALID_IMAGE: 'Format non pris en charge. Envoyez une image JPEG, PNG ou WebP.',
      UPLOAD_FAILED: 'Impossible d’envoyer l’image. Réessayez.',
      STORAGE_UNAVAILABLE:
        'Impossible d’envoyer l’image pour le moment. Réessayez dans un instant.',
    },
    payment: {
      SUBSCRIPTION_ALREADY_ACTIVE: 'Vous avez déjà un abonnement actif.',
      SUBSCRIPTION_NOT_FOUND: 'Aucun abonnement actif trouvé.',
      PLAN_INACTIVE: 'Cette formule n’est pas disponible pour le moment.',
      VALIDATION_ERROR: 'Une information est incorrecte. Vérifiez et réessayez.',
      FORBIDDEN: 'Terminez votre inscription de partenaire avant de vous abonner.',
      BILLING_UNAVAILABLE:
        'Les paiements sont indisponibles pour le moment. Réessayez dans un instant.',
      PAYMENT_FAILED:
        'Le paiement n’a pas été approuvé. Vérifiez les informations ou utilisez un autre moyen de paiement.',
      NOT_FOUND: 'Établissement introuvable.',
      LISTING_PENDING_VERIFICATION: "L'équipe doit vérifier l'établissement avant la formule.",
      PLAN_ALREADY_ACTIVE: 'Cet établissement a déjà une formule active.',
      PARTNER_SUSPENDED: 'Votre compte est suspendu. Contactez l’Assistance, dans Paramètres.',
      SUBSCRIPTION_PAST_DUE: 'Mettez à jour votre moyen de paiement avant de changer de période.',
    },
  },
  payment: {
    checkout: {
      title: 'Paiement sécurisé',
      close: 'Fermer le paiement',
      totalLabel: 'Total',
      retry: 'Réessayer',
      preparing: 'Préparation du paiement…',
      processingTitle: 'Paiement en cours',
      processingDescription:
        'En attente de la confirmation du paiement pour activer votre formule.',
      secureFooter:
        'Paiement traité par Stripe. Les données de carte ne passent jamais par Use Guide.',
      methodLegend: 'Moyen de paiement',
      methodSubscription: 'Carte, avec renouvellement automatique',
      methodSubscriptionHint:
        'Prélèvement récurrent sur la carte. Résiliable à tout moment ; la formule reste active jusqu’à la fin de la période payée.',
      methodOneTime: 'Paiement unique, par Pix ou carte',
      methodOneTimeHint:
        'Sans renouvellement automatique. Pour garder le badge, payez à nouveau à la fin de la période.',
      continue: 'Continuer',
      subscribeButton: 'S’abonner pour {{amount}} {{period}}',
      payButton: 'Payer {{amount}}',
      trialNotice:
        'Votre période actuelle est déjà payée. Enregistrez votre carte maintenant ; le premier prélèvement aura lieu à la fin de cette période.',
      activatingTitle: 'Confirmation de votre abonnement',
      activatingDescription: 'Confirmation du paiement. Cela prend quelques secondes.',
      activationDelayed:
        'La confirmation prend plus de temps que d’habitude. Votre formule est activée dès que le paiement est confirmé ; vous pouvez fermer cette fenêtre.',
      successTitle: 'Abonnement actif',
      successDescription: 'Votre formule {{plan}} est active et se renouvelle automatiquement.',
      oneTimeTitle: 'Paiement confirmé',
      oneTimeDescription: 'Votre formule {{plan}} est active, sans renouvellement automatique.',
    },
    period: {
      monthly: 'par mois',
      'semi-annual': 'tous les 6 mois',
      annual: 'par an',
    },
    element: {
      unavailable: 'Les paiements en ligne sont indisponibles pour le moment.',
      processing: 'Traitement…',
      payNow: 'Payer maintenant',
      saveCard: 'Enregistrer la carte',
      paymentFailed: 'Le paiement n’a pas pu être traité.',
      confirmFailed: 'Le paiement n’a pas pu être confirmé.',
      loading: 'Chargement du paiement…',
      loadFailedTitle: 'Le paiement n’a pas pu être chargé',
      loadFailedBody:
        'Vérifiez votre connexion Internet et réessayez. Aucun montant n’a été débité.',
      retry: 'Réessayer',
      holdKept: 'Votre place reste réservée jusqu’à la fin du délai.',
    },
    subscription: {
      title: 'Abonnement à la formule',
      loading: 'Chargement de l’abonnement…',
      statusActive: 'Actif. Prochain prélèvement le {{date}}.',
      statusTrialing: 'Actif. Premier prélèvement le {{date}}.',
      statusCancelScheduled: 'Renouvellement annulé. La formule est valable jusqu’au {{date}}.',
      statusPastDue:
        'Nous n’avons pas pu débiter votre carte. Mettez à jour votre moyen de paiement pour garder le badge.',
      statusCanceled: 'Abonnement terminé.',
      statusIncomplete: 'Paiement de l’abonnement en attente.',
      manageCard: 'Gérer la carte et les factures',
      cancelRenewal: 'Annuler le renouvellement',
      resumeRenewal: 'Reprendre le renouvellement',
      confirmCancel:
        'Annuler le renouvellement automatique ? La formule reste active jusqu’au {{date}}.',
      loadFailed: 'Impossible de charger l’abonnement.',
      retry: 'Réessayer',
      changePeriod: 'Changer de période',
      changeTitle: 'Nouvelle période à partir du prochain renouvellement',
      changeHint:
        "La période actuelle court jusqu'au {{date}}. Les avantages sont les mêmes ; seuls le cycle et le montant de la facturation changent.",
      changeConfirm: 'Changer au prochain renouvellement ({{date}})',
      changeBack: 'Retour',
      currentPeriod: 'Actuelle',
      pendingChange: 'À partir du {{date}}, la formule passe à {{plan}} ({{amount}}).',
      keepCurrent: 'Garder la période actuelle',
    },
  },
  seo: {
    routes: {
      explore: {
        title: 'Use Guide : sorties, événements, hébergement, restaurants',
        description:
          'Réservez des excursions, achetez des billets et trouvez où dormir et où manger, avec des avis vérifiés. Commencez par Jericoacoara, Preá et Barrinha.',
      },
      experiences: {
        title: 'Excursions, événements et attractions | Use Guide',
        description:
          'Excursions, événements et attractions à Jericoacoara, Preá et Barrinha, avec les prix, des avis vérifiés et la réservation dans l’app.',
      },
      services: {
        title: 'Hébergement, restaurants, transferts, locations | Use Guide',
        description:
          'Hébergements, restaurants, transferts et locations à Jericoacoara, Preá et Barrinha, avec des avis vérifiés.',
      },
      events: {
        title: 'Événements et billets | Use Guide',
        description:
          'Fêtes, couchers de soleil, compétitions de kitesurf et événements culturels à Jericoacoara et dans la région.',
      },
      tours: {
        title: 'Excursions à réserver dans l’app | Use Guide',
        description:
          'Excursions en buggy et en quad, lagunes cristallines et itinéraires incontournables autour de Jericoacoara.',
      },
      transfers: {
        title: 'Transferts : véhicules, capacité, réservation | Use Guide',
        description:
          'Transferts entre Fortaleza, Jijoca, Jericoacoara, Preá et Barrinha : véhicules, capacité et réservation.',
      },
      rentals: {
        title: 'Location de quads, buggys et vélos | Use Guide',
        description:
          'Location de quads, buggys, vélos et équipements à Jericoacoara et dans la région.',
      },
      stays: {
        title: 'Hôtels et maisons d’hôtes | Use Guide',
        description:
          'Une sélection des meilleures pousadas, hôtels boutique et resorts en bord de mer à Jeri, Preá et Barrinha.',
      },
      restaurants: {
        title: 'Restaurants et bars | Use Guide',
        description:
          'Les meilleurs restaurants, bars de plage, fruits de mer frais et la haute gastronomie de Jeri et Preá.',
      },
      attractions: {
        title: 'Attractions et sites touristiques | Use Guide',
        description:
          'Pedra Furada, la Dune du Coucher de Soleil, les lagunes et les cartes postales du Parc National de Jericoacoara.',
      },
      guide: {
        title: 'Conseils de voyage | Use Guide',
        description:
          "Tout ce qu'il faut savoir : taxe touristique, comment venir, meilleure saison, transferts et conseils essentiels.",
      },
    },
    destination: {
      title: '{{name}} : que faire, où dormir et où manger | Use Guide',
      description:
        'Excursions, événements, hébergements, restaurants, transferts et locations à {{name}}, avec des avis vérifiés et la réservation dans l’app.',
    },
    destinations: {
      title: 'Choisissez votre destination | Use Guide',
      description:
        'Choisissez une destination et découvrez ses excursions, événements, hébergements, restaurants, transferts et locations, avec des avis vérifiés et la réservation dans l’app.',
    },
    item: {
      title: '{{name}} | Use Guide',
      description: 'Toutes les informations sur {{name}} sur Use Guide.',
    },
    admin: {
      title: 'Espace administrateur',
      description: 'Gestion et modération des contenus de Use Guide.',
    },
    partners: {
      title: 'Devenir partenaire',
      description:
        'Inscrivez votre établissement et touchez des milliers de voyageurs à Jericoacoara, Preá et Barrinha.',
    },
  },
  pages: {
    notFoundTitle: 'Page introuvable',
    notFoundDescription: 'L’adresse que vous avez ouverte n’existe pas ou a changé.',
    itemUnavailable: 'Cet élément n’est plus disponible.',
    backHome: 'Retour à l’accueil',
    checkoutResultMissing: 'Nous n’avons pas trouvé la commande de ce paiement.',
    planPaymentTitle: 'Paiement de la formule en cours',
    planPaymentDescription:
      'Dès que le paiement est confirmé, le badge apparaît dans votre espace partenaire.',
    openPartnerArea: 'Ouvrir l’espace partenaire',
    debtPaymentTitle: 'Paiement de la dette en cours',
    debtPaymentDescription:
      'Dès que le paiement est confirmé, la dette apparaît comme payée dans Versements et les ventes reprennent.',
    partnerAreaTitle: 'Espace partenaire',
    partnerLoginRequired:
      'Connectez-vous à votre compte partenaire pour ouvrir le tableau de bord.',
    signIn: 'Se connecter',
    partnerOnly: 'Ce tableau de bord est réservé aux partenaires inscrits.',
    adminAreaTitle: 'Accès restreint',
    adminOnly: 'Ce tableau de bord est réservé à l’équipe Use Guide.',
    partnerProfileNotFound: 'Nous n’avons pas trouvé votre inscription de partenaire.',
    partnerProfileLoadError: 'Impossible de charger votre inscription de partenaire.',
    crashTitle: 'Un problème est survenu',
    crashDescription: 'Cet écran a cessé de fonctionner. Rechargez l’application pour continuer.',
    crashReload: 'Recharger',
    partnerSuspendedTitle: 'Compte partenaire suspendu',
    partnerSuspended:
      'Votre accès au tableau de bord a été suspendu par l’équipe Use Guide. Contactez le support pour savoir comment le réactiver.',
  },
  localeSuggestion: {
    label: 'Suggestion de langue',
    message: 'Cette page est aussi disponible en français.',
    switch: 'Voir en français',
    keep: 'Continuer en portugais',
  },
  settings: {
    title: 'Paramètres',
    back: 'Retour',
    appearance: 'Apparence',
    language: 'Langue du guide',
    support: 'Assistance',
    about: 'À propos de l’app',
    theme: { light: 'Clair', dark: 'Sombre', system: 'Système' },
    themeDescription: {
      light: 'Thème aux tons clairs',
      dark: "Thème sombre, celui de l'app par défaut",
      system: 'Suit le réglage de votre appareil',
    },
  },
  favorites: {
    title: 'Mes favoris',
    add: 'Ajouter aux favoris',
    remove: 'Retirer des favoris',
    saved: 'Enregistré',
    loginPrompt: 'Connectez-vous pour enregistrer dans vos favoris.',
    loginAction: 'Se connecter',
    emptyTitle: 'Aucun favori enregistré',
    emptyDescription: 'Touchez le cœur d’une annonce pour garder ici ce qui vous plaît.',
    removeItem: 'Retirer {{name}} des favoris',
  },
};
