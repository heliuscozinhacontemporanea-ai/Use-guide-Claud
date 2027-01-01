import type { SupportCasesTranslation } from './supportCasesResources';

export const supportCasesFr: SupportCasesTranslation = {
  menuTitle: 'Vos demandes d’aide',
  menuHint: 'Demandes d’aide et réponses',
  askHelp: 'Demander de l’aide',
  helpTitle: 'Aide',
  whatHappened: 'Que s’est-il passé ?',
  ofPurchase: 'Demandes d’aide pour cet achat',
  loading: 'Chargement des demandes d’aide…',
  loadError: 'Impossible de charger vos demandes d’aide.',
  empty:
    'Aucune demande d’aide pour l’instant. Pour en faire une, ouvrez l’achat et touchez « Demander de l’aide ».',
  topics: {
    ticket_missing: 'Le billet n’apparaît pas',
    payment: 'Paiement ou débit',
    refund: 'Annulation ou remboursement',
    partner_problem: 'Problème avec le partenaire',
    partner_problem_event: 'Problème avec l’organisateur',
    payout: 'Versement non reçu',
    other: 'Autre sujet',
    app_failure: 'Panne de l’app',
    dispute: 'Vente contestée auprès de la banque',
    deposit_refused: 'Dépôt refusé par la banque',
    payout_refused: 'Versement bloqué',
  },
  choose: { title: 'Quel billet n’apparaît pas ?', another: 'Choisir un autre billet' },
  searching: 'Recherche de la cause…',
  searchError: 'Impossible de chercher la cause. Vous pouvez contacter l’assistance.',
  otherPerson: 'L’autre personne',
  transfer: 'Transférer le billet {{position}}',
  viewTicket: 'Voir le billet {{position}}',
  contact: 'Contacter l’assistance',
  write: {
    label: 'Racontez ce qui s’est passé',
    hint: 'Le numéro d’achat est déjà joint.',
    claimHint:
      'Déjà commencé et pas comme convenu ? Utilisez « Signaler » dans l’achat, jusqu’à 48 h après la fin : le montant est retenu jusqu’à la décision.',
    send: 'Envoyer la demande',
    sending: 'Envoi…',
  },
  progress: { received: 'Reçue', answered: 'Répondue', resolved: 'Résolue' },
  conversation: {
    loading: 'Chargement de la conversation…',
    loadError: 'Impossible de charger la conversation.',
    aboutPurchase: 'Numéro de la demande d’aide, sur l’achat {{code}}',
    aboutTicket: 'Numéro de la demande d’aide, sur le billet {{code}}',
    aboutAccount: 'Numéro de la demande d’aide, sur votre compte de versement',
    you: 'Vous',
    team: 'Use Guide',
    teamPerson: '{{name}}, de Use Guide',
    received: 'Nous avons reçu votre demande. La réponse arrive ici, avec une notification.',
    disputeStart:
      'L’acheteur a contesté cette vente auprès de la banque. Racontez ce qui s’est passé : s’il en a profité, quand et qui l’a accueilli.',
    disputeReceived:
      'Nous avons bien reçu votre message. Le résultat arrive avec une notification.',
    depositStart:
      'La banque a refusé votre dépôt. Corrigez le compte bancaire dans Gains, Comptes de versement. Besoin d’aide ? Écrivez ici.',
    payoutStart:
      'Stripe n’a pas accepté votre versement. Voyez ce qu’il manque dans Gains, Comptes de versement. Besoin d’aide ? Écrivez ici.',
    field: 'Écrivez un message',
    send: 'Envoyer le message',
    reopens: 'Résolue. Si vous écrivez ici avant le {{date}}, la demande est rouverte.',
    closed: 'Cette demande est terminée. Au besoin, demandez de l’aide à nouveau depuis l’achat.',
  },
  giveBack: {
    title: 'On vous demande de rendre ce billet',
    text: 'Rendez-le ou dites-nous comment vous l’avez reçu avant le {{date}}.',
    action: 'Rendre le billet',
    confirmTitle: 'Rendre le billet ?',
    confirmText: 'Il quitte votre compte et revient à la personne qui l’a acheté.',
    confirm: 'Rendre',
  },
  causes: {
    ticket_with_you: {
      title: 'Le billet {{position}} est encore avec vous',
      text: 'Le nom indiqué à l’achat ne transfère pas le billet. {{name}} ne voit le billet dans l’app qu’après votre transfert par @ ou par un lien. Transfert possible jusqu’au {{date}}.',
    },
    ticket_link_pending: {
      title: 'Le lien du billet {{position}} est encore valable',
      text: 'L’autre personne doit ouvrir le lien et accepter avec son propre compte avant le {{date}}.',
    },
    ticket_link_expired: {
      title: 'Le lien du billet {{position}} a expiré',
      text: 'Le lien est valable 30 minutes et personne n’a accepté à temps. Transférez par @ ou créez un nouveau lien.',
    },
    ticket_transfer_closed: {
      title: 'Le délai de transfert est passé',
      text: 'Votre entrée reste garantie : montrez vous-même le QR code du billet {{position}} à l’entrée.',
    },
    ticket_transfer_not_allowed: {
      title: 'Cet événement n’autorise pas le transfert',
      text: 'Votre entrée reste garantie : montrez vous-même le QR code du billet {{position}} à l’entrée.',
    },
    ticket_with_other: {
      title: 'Le billet {{position}} est avec @{{username}}',
      text: 'Si la personne ne trouve pas le billet, elle est peut-être connectée avec un autre compte. Envoyé à la mauvaise personne ? Contactez l’assistance : l’équipe demande qu’il soit rendu.',
    },
    ticket_with_other_hidden: {
      title: 'Le billet {{position}} est sur un autre compte',
      text: 'Si la personne ne trouve pas le billet, elle est peut-être connectée avec un autre compte. Envoyé à la mauvaise personne ? Contactez l’assistance : l’équipe demande qu’il soit rendu.',
    },
    ticket_used: {
      title: 'Le billet {{position}} a déjà été utilisé',
      text: 'L’entrée a été enregistrée le {{date}}.',
    },
    data_mismatch: {
      title: 'Nous avons trouvé une panne de notre côté',
      text: 'L’achat est payé, mais il manque un billet. Envoyez la demande : l’équipe corrige et, faute de temps avant l’événement, rembourse la totalité.',
    },
    payment_confirming: {
      title: 'Le paiement est encore en cours de confirmation',
      text: 'Dès la réponse de la banque, l’achat apparaît ici et vous recevez une notification. Pas besoin de payer à nouveau.',
    },
    payment_declined: {
      title: 'Le paiement n’a pas été accepté',
      text: 'Rien n’a été débité. Si votre place est encore réservée, vous pouvez payer à nouveau depuis l’achat.',
    },
    payment_expired: {
      title: 'Le délai de paiement est passé',
      text: 'L’achat n’a pas abouti et rien n’a été débité. Si vous voulez toujours y aller, achetez à nouveau.',
    },
    payment_late_refund: {
      title: 'Le paiement est arrivé après le délai',
      text: 'Votre place n’était plus réservée. Le montant de {{amount}} vous est rendu automatiquement.',
    },
    payment_confirmed: {
      title: 'Le paiement est confirmé',
      text: 'Montant : {{amount}}, le {{date}}. S’il y a un autre débit ou si vous ne reconnaissez pas celui-ci, contactez l’assistance.',
    },
    refund_none: {
      title: 'Cet achat est toujours valable',
      text: 'Aucun remboursement n’a été demandé. Si l’annulation est encore possible, le bouton est dans l’achat et indique le montant rendu.',
    },
    refund_pending: {
      title: 'Le remboursement est en route',
      text: 'Montant : {{amount}}, demandé le {{date}}. Le Pix revient en général le jour même ; par carte, cela dépend de la banque et peut figurer sur le prochain relevé.',
    },
    refund_done: {
      title: 'Le remboursement est parti',
      text: 'Montant : {{amount}}, le {{date}}. Par carte, il figure sur le relevé selon la banque.',
    },
    refund_failed: {
      title: 'Le remboursement n’a pas abouti',
      text: 'La banque n’a pas accepté le retour de {{amount}}. Envoyez la demande : l’équipe réessaie ou trouve une autre solution.',
    },
    purchase_canceled: {
      title: 'Cet achat a été annulé',
      text: 'Ce que vous avez acheté n’est plus valable et a quitté l’app. Si ce n’était pas vous, contactez l’assistance.',
    },
    deposit_refused: {
      title: 'La banque a refusé votre dépôt',
      text: '{{amount}} sont revenus sur votre compte Stripe. Corrigez le compte bancaire dans Gains, Comptes de versement.',
    },
    payout_waiting: {
      title: 'Le versement arrive le {{date}}',
      text: 'Montant : {{amount}}. Le versement part 48 h après le service, le délai dont dispose l’acheteur pour réclamer. Pour une vente par carte, l’argent n’est disponible que 30 jours après l’achat.',
    },
    payout_claim: {
      title: 'Une réclamation est en cours d’examen',
      text: 'Le versement de {{amount}} attend la décision, sous 5 jours.',
    },
    payout_dispute: {
      title: 'L’acheteur a contesté auprès de la banque',
      text: 'Le versement de {{amount}} dépend de la banque. Si l’entrée est enregistrée dans l’app, Use Guide conteste et assume la perte.',
    },
    payout_proof: {
      title: 'Il manque la preuve du service',
      text: 'Le versement de {{amount}} attend le check-in ou la confirmation de l’acheteur.',
    },
    payout_refund: {
      title: 'Le remboursement de l’acheteur est en cours',
      text: 'Le versement de {{amount}} reprend, déduction faite, quand l’acheteur a reçu l’argent.',
    },
    payout_account: {
      title: 'Votre compte de versement est incomplet',
      text: 'Complétez le compte dans Gains pour recevoir {{amount}}.',
    },
    payout_blocked: {
      title: 'Stripe n’a pas encore validé votre compte',
      text: 'Il ne manque rien de votre côté. Les {{amount}} partiront quand Stripe aura validé le compte.',
    },
    payout_delayed: {
      title: 'Le versement est en retard',
      text: 'Stripe n’a pas accepté l’envoi de {{amount}}. La correction nous revient, et l’application réessaie toutes les heures.',
    },
    payout_ready: {
      title: 'Le versement est libéré',
      text: 'Le montant de {{amount}} part au prochain envoi.',
    },
    payout_sent: {
      title: 'Le versement est parti',
      text: 'Montant : {{amount}}, le {{date}}. Le délai jusqu’à votre compte dépend de Stripe et de la banque.',
    },
    payout_refunded: {
      title: 'Cette vente a été remboursée',
      text: 'Le montant est revenu à l’acheteur, et il n’y a pas de versement.',
    },
  },
  errors: {
    CASE_NOT_FOUND: 'Cette demande n’est pas sur votre compte.',
    CASE_REOPEN_ENDED:
      'Cette demande est terminée. Demandez de l’aide à nouveau pour en ouvrir une autre.',
    CASE_RESOLVED: 'Cette demande est déjà terminée.',
    SUBJECT_NOT_FOUND: 'Cet achat n’est pas sur votre compte.',
    RETURN_NOT_ASKED: 'Ce billet n’est plus attendu en retour.',
    RETURN_TOO_LATE: 'L’événement a commencé, et le billet ne peut plus être rendu.',
    RATE_LIMITED: 'Trop de tentatives. Attendez quelques minutes et réessayez.',
    failed: 'Envoi impossible. Réessayez.',
  },
};
