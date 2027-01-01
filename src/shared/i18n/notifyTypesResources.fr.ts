import type { NotificationTypeTexts } from './notifyTypesResources';

export const notifyTypesFr: NotificationTypeTexts = {
  terms_updated_partner: {
    title: 'Les conditions du partenaire ont changé',
    body: 'Les changements s’appliquent 15 jours après cet avis. Touchez pour lire et accepter la nouvelle version.',
  },
  terms_updated_buyer: {
    title: 'Les conditions d’utilisation ont changé',
    body: 'Les changements s’appliquent 15 jours après cet avis. Touchez pour lire.',
  },
  gate_staff_invited: {
    title: 'Invitation à l’accueil',
    body: '{{business}} vous invite à valider les entrées de {{event}}.',
    bodyGeneric: 'Vous avez reçu une invitation pour l’accueil d’un événement.',
  },
  promoter_invited: {
    title: 'Invitation à promouvoir',
    body: '{{business}} veut que vous fassiez la promotion de {{event}}. Voyez combien vous gagnez.',
    bodyGeneric: 'Vous avez reçu une invitation à promouvoir un événement.',
  },
  promoter_accepted: {
    title: 'Promoteur accepté',
    body: '{{username}} a accepté de promouvoir {{event}}.',
    bodyGeneric: 'Un promoteur a accepté votre invitation.',
  },
  promoter_declined: {
    title: 'Invitation refusée',
    body: '{{username}} a refusé de promouvoir {{event}}.',
    bodyGeneric: 'Une invitation à promouvoir a été refusée.',
  },
  courtesy_received: {
    title: 'Vous avez reçu un billet',
    body: '{{business}} vous a invité à {{event}}. Le billet est dans votre portefeuille.',
    bodyGeneric: 'Un billet offert est dans votre portefeuille.',
  },
  courtesy_canceled: {
    title: 'Billet offert annulé',
    body: 'Le billet offert pour {{event}} a été annulé par l’organisateur.',
    bodyGeneric: 'Un de vos billets offerts a été annulé par l’organisateur.',
  },
  courtesy_link_accepted: {
    title: 'Invitation acceptée',
    body: '{{username}} a reçu le billet offert de votre lien d’invitation.',
    bodyGeneric: 'Le billet offert de votre lien d’invitation a été reçu.',
  },
  ticket_received: {
    title: 'Vous avez reçu un billet',
    body: 'Un billet pour {{event}} est dans votre portefeuille.',
    bodyGeneric: 'Un nouveau billet est dans votre portefeuille.',
  },
  ticket_returned: {
    title: 'Billet rendu',
    body: 'Le billet pour {{event}} est revenu dans votre portefeuille.',
    bodyGeneric: 'Un billet est revenu dans votre portefeuille.',
  },
  ticket_return_requested: {
    title: 'On vous demande de rendre un billet',
    body: 'La personne qui a acheté le billet pour {{event}} dit qu’il a été envoyé à la mauvaise personne. Rendez-le ou répondez avant le {{due}}.',
    bodyGeneric:
      'La personne qui a acheté un billet que vous avez reçu demande à le récupérer. Rendez-le ou répondez avant le {{due}}.',
  },
  ticket_returned_by_team: {
    title: 'Le billet a quitté votre compte',
    body: 'Le billet pour {{event}} est revenu à la personne qui l’a acheté. Touchez pour voir la demande.',
    bodyGeneric: 'Un billet est revenu à la personne qui l’a acheté. Touchez pour voir la demande.',
  },
  case_reply: {
    title: 'L’assistance a répondu',
    body: 'Vous avez une réponse au sujet de {{event}}. Touchez pour la lire.',
    bodyGeneric: 'Vous avez une réponse de l’assistance. Touchez pour la lire.',
  },
  purchase_refunded_app_failure: {
    title: 'Nous avons tout remboursé',
    body: 'Nous avons eu un problème avec {{event}} et avons annulé l’achat. {{amount}} vous reviennent, frais compris.',
    bodyGeneric:
      'Nous avons eu un problème et avons annulé l’achat. {{amount}} vous reviennent, frais compris.',
  },
  sale_refunded_app_failure: {
    title: 'Vente annulée à cause d’un problème de l’app',
    body: 'Un achat pour {{event}} a été remboursé à cause d’un problème de notre part. Vous ne payez aucune pénalité et la place est de nouveau en vente.',
    bodyGeneric:
      'Une vente a été remboursée à cause d’un problème de notre part. Vous ne payez aucune pénalité et la place est de nouveau en vente.',
  },
  purchase_canceled_by_team: {
    title: 'Achat annulé et remboursé',
    body: 'L’équipe Use Guide a remboursé {{amount}} et annulé l’achat pour {{event}}.',
    bodyGeneric: 'L’équipe Use Guide a remboursé {{amount}} et annulé un de vos achats.',
  },
  sale_canceled_by_team: {
    title: 'Vente annulée et remboursée',
    body: 'L’équipe Use Guide a annulé un achat pour {{event}} et remboursé l’acheteur. Vous ne payez aucune pénalité et la place est de nouveau en vente.',
    bodyGeneric:
      'L’équipe Use Guide a annulé une vente et remboursé l’acheteur. Vous ne payez aucune pénalité et la place est de nouveau en vente.',
  },
  ticket_link_accepted: {
    title: 'Billet remis',
    body: '{{username}} a reçu le billet que vous avez envoyé.',
    bodyGeneric: 'Le billet que vous avez envoyé a été reçu.',
  },
  ticket_qr_replaced: {
    title: 'QR code remplacé',
    body: 'L’ancien QR code et l’ancien code ne sont plus valables. Si ce n’était pas vous, contactez-nous.',
  },
  event_canceled: {
    title: 'Événement annulé',
    body: '{{event}} a été annulé. Votre remboursement est en cours.',
    bodyGeneric: 'Un de vos événements a été annulé. Votre remboursement est en cours.',
  },
  event_postponed: {
    title: 'Nouvelle date pour l’événement',
    body: '{{event}} est reporté au {{date}}. Votre billet est valable à la nouvelle date. Si vous ne pouvez pas venir, demandez le remboursement sous 7 jours.',
    bodyGeneric:
      'Un de vos événements est reporté au {{date}}. Votre billet est valable à la nouvelle date. Si vous ne pouvez pas venir, demandez le remboursement sous 7 jours.',
  },
  booking_canceled: {
    title: 'Réservation annulée',
    body: 'Le partenaire a annulé {{offer}}. {{amount}} vous sont remboursés.',
    bodyGeneric: 'Le partenaire a annulé une de vos réservations. {{amount}} vous sont remboursés.',
  },
  booking_rescheduled: {
    title: 'Nouvelle date pour la réservation',
    body: '{{offer}} est reporté au {{date}}. Votre réservation est valable à la nouvelle date. Si vous ne pouvez pas venir, annulez sous 7 jours et le montant total vous est remboursé.',
    bodyGeneric:
      'Une de vos réservations est reportée au {{date}}. Elle est valable à la nouvelle date. Si vous ne pouvez pas venir, annulez sous 7 jours et le montant total vous est remboursé.',
  },
  booking_provider_arrived: {
    title: '{{business}} est arrivé',
    titleGeneric: 'Votre guide est arrivé',
    body: 'On vous attend au point de rendez-vous. Montrez le code de sécurité.',
  },
  booking_no_show_marked: {
    title: 'Absence enregistrée',
    body: '{{business}} a indiqué que vous n’êtes pas venu. Si vous étiez là, dites-le-nous dans Achats.',
    bodyGeneric:
      'Le prestataire a indiqué que vous n’êtes pas venu. Si vous étiez là, dites-le-nous dans Achats.',
  },
  booking_absence_in_review: {
    title: 'Nous examinons la situation',
    body: '{{business}} affirme avoir été sur place. Nous répondons sous 5 jours.',
    bodyGeneric: 'Le prestataire affirme avoir été sur place. Nous répondons sous 5 jours.',
  },
  booking_absence_refunded_buyer: {
    title: 'Remboursement en cours',
    body: 'Vous récupérez le montant payé, frais compris.',
  },
  booking_confirmation_asked: {
    title: 'Tout s’est bien passé ?',
    body: 'Dites-nous dans Achats si la prestation a eu lieu, sous 72 heures.',
  },
  sale_ticket: {
    title: 'Nouvelle vente',
    body_one: '{{count}} billet vendu.',
    body_other: '{{count}} billets vendus.',
  },
  sale_booking: {
    title: 'Nouvelle réservation',
    body_one: '{{offer}} pour {{count}} personne.',
    body_other: '{{offer}} pour {{count}} personnes.',
  },
  sale_claim_opened: {
    title: 'Un client a ouvert une réclamation',
    body: 'Le montant de cette vente est retenu jusqu’à la décision, sous 5 jours.',
  },
  booking_absence_reported: {
    title: 'Le client dit que vous n’êtes pas venu',
    body: 'Répondez sous 2 heures dans les réservations de votre espace. Sans réponse, le client est remboursé et la pénalité de 20 % s’applique.',
  },
  booking_absence_refunded_partner: {
    title: 'Client remboursé',
    body: 'Aucune réponse dans le délai. Le client a été remboursé et la pénalité de 20 % s’applique.',
  },
  booking_confirmation_denied: {
    title: 'Un client a ouvert une réclamation',
    body: 'Le client dit que la prestation n’a pas eu lieu. Le montant est retenu jusqu’à la décision, sous 5 jours.',
  },
  booking_confirmation_refunded_partner: {
    title: 'Client remboursé',
    body: 'L’arrivée n’a pas été confirmée avec le code et le client dit que la prestation n’a pas eu lieu.',
  },
  booking_confirmation_expired_partner: {
    title: 'Client remboursé',
    body: 'L’arrivée n’a pas été confirmée avec le code et le client n’a pas répondu sous 72 heures.',
  },
  partner_day_summary: {
    title: 'Agenda de demain · {{business}}',
    titleGeneric: 'Agenda de demain',
    body: '{{summary}}. Touchez pour voir l’agenda de demain.',
    tours_one: '{{count}} excursion',
    tours_other: '{{count}} excursions',
    transfers_one: '{{count}} transfert',
    transfers_other: '{{count}} transferts',
    rentals_one: '{{count}} location',
    rentals_other: '{{count}} locations',
    entries_one: '{{count}} entrée',
    entries_other: '{{count}} entrées',
    events_one: '{{count}} événement',
    events_other: '{{count}} événements',
    people_one: '{{count}} personne',
    people_other: '{{count}} personnes',
    tickets_one: '{{count}} billet',
    tickets_other: '{{count}} billets',
    withDetail: '{{part}} ({{detail}})',
  },
  partner_slot_soon: {
    title: '{{offer}} à {{time}}',
    body_one:
      '{{count}} personne confirmée · rendez-vous : {{meetingPoint}}. Touchez pour le check-in.',
    body_other:
      '{{count}} personnes confirmées · rendez-vous : {{meetingPoint}}. Touchez pour le check-in.',
    bodyGeneric_one: '{{count}} personne confirmée. Touchez pour le check-in.',
    bodyGeneric_other: '{{count}} personnes confirmées. Touchez pour le check-in.',
  },
  partner_rental_day: {
    title: 'Retraits de location aujourd’hui',
    body_one: '{{offer}} : {{count}} retrait à {{time}}. Touchez pour voir les réservations.',
    body_other:
      '{{offer}} : {{count}} retraits à partir de {{time}}. Touchez pour voir les réservations.',
  },
  partner_gate_soon: {
    title: '{{event}} à {{time}}',
    body_one: 'L’accueil ouvre à {{gateTime}} · {{count}} billet. Touchez pour ouvrir l’accueil.',
    body_other:
      'L’accueil ouvre à {{gateTime}} · {{count}} billets. Touchez pour ouvrir l’accueil.',
  },
  partner_entries_soon: {
    title: '{{offer}} à partir de {{time}}',
    body_one: 'L’accueil ouvre à {{gateTime}} · {{count}} entrée. Touchez pour ouvrir l’accueil.',
    body_other:
      'L’accueil ouvre à {{gateTime}} · {{count}} entrées. Touchez pour ouvrir l’accueil.',
  },
  review_received: {
    title: 'Nouvel avis',
    body_one: '{{user}} a donné {{count}} étoile à {{item}}.',
    body_other: '{{user}} a donné {{count}} étoiles à {{item}}.',
  },
  review_updated: {
    title: 'Avis modifié',
    body_one: '{{user}} a changé sa note pour {{item}} : {{count}} étoile.',
    body_other: '{{user}} a changé sa note pour {{item}} : {{count}} étoiles.',
  },
  plan_expiring: {
    title: 'Votre formule se termine bientôt',
    body_one:
      'La formule de {{listing}} se termine dans {{count}} jour. Renouvelez-la pour garder le badge.',
    body_other:
      'La formule de {{listing}} se termine dans {{count}} jours. Renouvelez-la pour garder le badge.',
  },
  listing_claim_approved: {
    title: 'Annonce approuvée',
    body: '{{listing}} est maintenant à vous. Voyez dans le tableau de bord ce qu’il manque pour vendre.',
  },
  listing_claim_rejected: {
    title: 'Demande refusée',
    body: 'Votre demande de reprise de {{listing}} a été refusée. Voyez le motif dans le tableau de bord.',
  },
  listing_claim_returned: {
    title: 'Annonce rendue à Use Guide',
    body: '{{listing}} est revenue à Use Guide. Contactez le support si vous avez des questions.',
  },
  plan_renewal_failed: {
    title: 'Impossible de renouveler votre formule',
    body: 'La carte a été refusée. Mettez à jour votre moyen de paiement pour garder le badge.',
  },
  sale_daily_digest: {
    title: 'Vos ventes du jour',
    body_one: '{{count}} vente ou réservation aujourd’hui. Voir le détail dans votre espace.',
    body_other: '{{count}} ventes ou réservations aujourd’hui. Voir le détail dans votre espace.',
  },
  purchase_ticket_paid: {
    title: 'Achat confirmé',
    body_one: 'Votre billet pour {{event}} est dans Billets.',
    body_other: 'Vos {{count}} billets pour {{event}} sont dans Billets.',
  },
  purchase_booking_paid: {
    title: 'Réservation confirmée',
    body: '{{offer}}, {{date}}. Le code de sécurité apparaît le jour même.',
  },
  purchase_waiting_tickets: {
    title_one: 'Votre billet vous attend jusqu’à {{until}}',
    title_other: 'Vos billets vous attendent jusqu’à {{until}}',
    body_one: '{{event}} · {{count}} billet. Touchez pour terminer le paiement.',
    body_other: '{{event}} · {{count}} billets. Touchez pour terminer le paiement.',
    bodyGeneric: 'Touchez pour terminer le paiement.',
  },
  purchase_waiting_booking: {
    title: 'Votre réservation vous attend jusqu’à {{until}}',
    body: '{{offer}}. Touchez pour terminer le paiement.',
    bodyGeneric: 'Touchez pour terminer le paiement.',
  },
  purchase_expired: {
    title: 'Achat non finalisé',
    body: 'Le paiement de {{offer}} n’est pas arrivé à temps et la place a été libérée. Vous pouvez acheter à nouveau.',
    bodyGeneric:
      'Le paiement n’est pas arrivé à temps et la place a été libérée. Vous pouvez acheter à nouveau.',
  },
  purchase_late_refund: {
    title: 'Le paiement est arrivé après le délai',
    body: 'Le remboursement de {{amount}} pour {{offer}} a été demandé et arrivera par le même moyen de paiement.',
    bodyGeneric:
      'Le remboursement de {{amount}} a été demandé et arrivera par le même moyen de paiement.',
  },
  purchase_unmatched_refund: {
    title: 'Paiement rendu',
    body: 'Nous avons reçu un montant qui ne correspondait pas à votre achat de {{offer}} et nous avons rendu {{amount}}, par le même moyen de paiement.',
    bodyGeneric:
      'Nous avons reçu un montant qui ne correspondait pas à cet achat et nous avons rendu {{amount}}, par le même moyen de paiement.',
  },
  refund_refused: {
    title: 'La banque a refusé le remboursement',
    body: 'Les {{amount}} de {{offer}} sont revenus chez Use Guide. Touchez pour indiquer où les recevoir par Pix.',
    bodyGeneric:
      'Les {{amount}} de votre remboursement sont revenus chez Use Guide. Touchez pour indiquer où les recevoir par Pix.',
  },
  refund_pix_key_again: {
    title: 'Il nous faut une autre clé Pix',
    body: 'La clé indiquée n’existe pas ou n’est pas à votre nom. Touchez pour en indiquer une autre et recevoir {{amount}} pour {{offer}}.',
    bodyGeneric:
      'La clé indiquée n’existe pas ou n’est pas à votre nom. Touchez pour en indiquer une autre et recevoir {{amount}}.',
  },
  refund_pix_sent: {
    title: 'Remboursement payé par Pix',
    body: '{{amount}} pour {{offer}} ont été envoyés à la clé que vous avez indiquée.',
    bodyGeneric: '{{amount}} ont été envoyés à la clé que vous avez indiquée.',
  },
  refund_accepted: {
    title: 'Le remboursement est parti',
    body: 'Nous avons renvoyé {{amount}} pour {{offer}} et la banque a accepté. La clé Pix n’est plus nécessaire.',
    bodyGeneric:
      'Nous avons renvoyé {{amount}} et la banque a accepté. La clé Pix n’est plus nécessaire.',
  },
  purchase_disputed: {
    title: 'Achat contesté',
    body: '{{offer}} : vous ou le titulaire de la carte avez contesté cet achat auprès de la banque. Il est suspendu jusqu’à la décision.',
    bodyGeneric:
      'Vous ou le titulaire de la carte avez contesté cet achat auprès de la banque. Il est suspendu jusqu’à la décision.',
  },
  purchase_dispute_kept: {
    title: 'Votre achat est de nouveau valable',
    body: 'La banque a clos la contestation de {{offer}}. Tout est comme avant.',
    bodyGeneric: 'La banque a clos la contestation. Tout est comme avant.',
  },
  purchase_dispute_returned: {
    title: 'La banque a remboursé votre achat',
    body: '{{amount}} pour {{offer}} vous ont été rendus par la banque, et l’achat est clos.',
    bodyGeneric: '{{amount}} vous ont été rendus par la banque, et l’achat est clos.',
  },
  sale_disputed: {
    title: 'Vente contestée auprès de la banque',
    body: '{{offer}} · {{amount}}. Voyez ce qui se passe maintenant.',
    bodyGeneric: '{{amount}}. Voyez ce qui se passe maintenant.',
  },
  sale_dispute_won: {
    title: 'La banque a tranché en votre faveur',
    body: 'La vente de {{offer}} est de nouveau valable, et les {{amount}} sont à vous.',
    bodyGeneric: 'La vente est de nouveau valable, et les {{amount}} sont à vous.',
  },
  sale_dispute_penalty: {
    title: 'Pénalité pour une date annulée',
    body: 'La banque a maintenu la vente de {{offer}}. Comme vous avez annulé la date, la pénalité de 20 %, {{amount}}, a été facturée.',
    bodyGeneric:
      'La banque a maintenu la vente. Comme vous avez annulé la date, la pénalité de 20 %, {{amount}}, a été facturée.',
  },
  sale_dispute_covered: {
    title: 'Use Guide a couvert la vente contestée',
    body: 'Les {{amount}} de {{offer}} restent à vous : l’utilisation était prouvée.',
    bodyGeneric: 'Les {{amount}} restent à vous : l’utilisation était prouvée.',
  },
  sale_dispute_lost: {
    title: 'Contestation perdue',
    body: 'Les {{amount}} de {{offer}} sont retournés à l’acheteur. Touchez pour voir la vente.',
    bodyGeneric: 'Les {{amount}} sont retournés à l’acheteur. Touchez pour voir la vente.',
  },
  account_due_document: {
    title: 'Document à envoyer d’ici le {{day}}',
    body: 'Sans lui, {{business}} ne pourra plus vendre. Touchez pour l’envoyer.',
    bodyGeneric: 'Sans lui, les ventes s’arrêtent. Touchez pour l’envoyer.',
  },
  account_due_bank: {
    title: 'Compte bancaire à ajouter d’ici le {{day}}',
    body: 'Sans lui, {{business}} ne pourra plus vendre. Touchez pour l’ajouter.',
    bodyGeneric: 'Sans lui, les ventes s’arrêtent. Touchez pour l’ajouter.',
  },
  account_due_details: {
    title: 'Compte à compléter d’ici le {{day}}',
    body: 'Sinon, {{business}} ne pourra plus vendre. Touchez pour le compléter.',
    bodyGeneric: 'Sinon, les ventes s’arrêtent. Touchez pour le compléter.',
  },
  deposit_refused: {
    title: 'Dépôt refusé par la banque',
    body: '{{amount}}. Corrigez le compte bancaire pour être payé.',
  },
  payout_refused: {
    title: 'Votre versement est bloqué',
    body: '{{amount}}. Il manque des informations à votre compte de versement. Touchez pour le compléter.',
  },
  payout_pix_key: {
    title: 'Nous avons besoin de votre clé Pix',
    body: 'La vente de {{offer}} sera payée par Pix : {{amount}}. Touchez pour indiquer la clé.',
    bodyGeneric: 'Une vente sera payée par Pix : {{amount}}. Touchez pour indiquer la clé.',
  },
  payout_pix_key_again: {
    title: 'Nous avons besoin d’une autre clé Pix',
    body: 'La clé indiquée n’existe pas ou n’est pas au nom de votre entreprise. Touchez pour en indiquer une autre et recevoir {{amount}} de {{offer}}.',
    bodyGeneric:
      'La clé indiquée n’existe pas ou n’est pas au nom de votre entreprise. Touchez pour en indiquer une autre et recevoir {{amount}}.',
  },
  payout_pix_sent: {
    title: 'Vente payée par Pix',
    body: '{{amount}} de {{offer}} ont été envoyés à la clé que vous avez indiquée.',
    bodyGeneric: '{{amount}} ont été envoyés à la clé que vous avez indiquée.',
  },
  ticket_reminder_day: {
    title: 'Votre événement, c’est demain',
    body: '{{event}}, {{date}}. Le code de sécurité apparaît à partir de minuit.',
  },
  ticket_reminder_soon: {
    title: 'Ça commence bientôt',
    body: '{{event}} commence dans moins de 2 heures. Votre billet est dans Billets.',
  },
  booking_reminder_day: {
    title: 'Votre réservation, c’est demain',
    body: '{{offer}}, {{date}}. Le code de sécurité apparaît à partir de minuit.',
  },
  booking_reminder_soon: {
    title: 'C’est bientôt',
    body: '{{offer}} commence dans moins de 2 heures. Le code de sécurité est dans Réservations.',
  },
  review_request: {
    title: 'C’était comment ?',
    body: 'Racontez-nous comment s’est passé {{offer}}. Votre avis aide les autres voyageurs.',
    bodyGeneric: 'Racontez-nous comment ça s’est passé. Votre avis aide les autres voyageurs.',
  },
  review_reply_received: {
    title: 'On a répondu à votre avis',
    body: '{{business}} a répondu à ce que vous avez écrit.',
    bodyGeneric: 'L’établissement a répondu à ce que vous avez écrit.',
  },
  review_report_decided: {
    title: 'Nous avons examiné votre signalement',
    body: 'Merci de nous avoir prévenus. L’examen est terminé.',
  },
  account_username_changed: {
    title: 'Votre @ a changé',
    body: 'Vous êtes maintenant {{username}}. Si ce n’était pas vous, contactez-nous.',
  },
  admin_message: {
    title: '{{title}}',
    body: '{{message}}',
  },
};
