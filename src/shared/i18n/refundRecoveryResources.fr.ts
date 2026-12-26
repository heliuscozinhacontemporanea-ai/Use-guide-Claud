import type { RefundRecoveryTranslation } from './refundRecoveryResources';

export const refundRecoveryFr: RefundRecoveryTranslation = {
  title: 'Remboursement',
  title_partner: 'Paiement par Pix',
  inform: 'Indiquer une clé Pix',
  card: {
    needs_key: {
      title: 'La banque a refusé le remboursement',
      title_partner: 'Il nous faut votre clé Pix',
      text: 'Vos {{amount}} sont revenus chez Use Guide, sans doute parce que la carte a été annulée ou le compte clôturé. Dites-nous où les envoyer par Pix.',
      text_partner:
        'Stripe ne peut plus verser cette vente, mais l’argent est toujours à vous. Dites-nous où envoyer {{amount}} par Pix.',
    },
    key_again: {
      title: 'Il nous faut une autre clé Pix',
      text: 'La clé indiquée n’existe pas ou n’est pas à votre nom. Indiquez-en une autre pour recevoir {{amount}}.',
      text_partner:
        'La clé indiquée n’existe pas ou n’est pas au nom de votre entreprise. Indiquez-en une autre pour recevoir {{amount}}.',
    },
    pix_on_way: {
      title: 'Votre Pix est en route',
      text: 'Nous enverrons {{amount}} à {{key}} sous 2 jours ouvrés.',
    },
    retrying: {
      title: 'Nous avons renvoyé le remboursement',
      text: 'Vos {{amount}} sont repartis vers la banque. Le résultat s’affichera ici.',
    },
    delayed: {
      title: 'Le remboursement prend du retard',
      title_partner: 'Le paiement prend du retard',
      text: 'Vos {{amount}} ne sont pas encore partis. L’équipe s’en occupe, vous n’avez rien à faire.',
    },
    paid_by_pix: {
      title: 'Remboursement payé par Pix',
      title_partner: 'Vente payée par Pix',
      text: '{{amount}} envoyés à {{key}}.',
    },
    refunded: {
      title: 'Le remboursement est parti',
      text: 'La banque a accepté le retour de {{amount}} vers le moyen de paiement utilisé.',
    },
    settled_by_dispute: {
      title: 'La banque a déjà rendu l’argent',
      text: 'Vous avez reçu {{amount}} grâce à la contestation de cet achat. Il ne reste aucun remboursement à envoyer.',
    },
  },
  row: {
    needs_key: 'Indiquez une clé Pix',
    in_progress: 'Remboursement en cours',
    paid_by_pix: 'Remboursé par Pix',
  },
  timeline: {
    source_ticket: 'Achat annulé',
    source_booking: 'Achat annulé',
    source_late_payment: 'Paiement reçu hors délai',
    source_claim: 'Problème signalé accepté',
    source_partner_share: 'Vente passée au Pix',
    sent: 'Remboursement envoyé à la banque',
    refused: 'Refusé par la banque',
    stuck: 'Le remboursement n’est pas parti',
    keyAgain: 'Nous avons demandé une autre clé Pix',
    keyReceived: 'Clé Pix reçue',
    pixSent: 'Pix envoyé',
    code: 'Code {{code}}',
    accepted: 'Remboursement accepté par la banque',
    settled: 'Montant rendu par la banque',
  },
  sheet: {
    title: 'Recevoir par Pix',
    refundOf: 'Remboursement de {{title}}',
    refundOf_partner: 'Vente de {{title}}',
    kindLabel: 'Type de clé',
    kinds: { email: 'E-mail', phone: 'Téléphone', random: 'Clé aléatoire' },
    hint: 'Le compte doit être à votre nom. Nous n’acceptons pas le CPF comme clé, pour garder le moins de données possible.',
    hint_partner:
      'Le compte doit être au nom de l’entreprise qui a vendu. Nous n’acceptons ni CPF ni CNPJ comme clé, pour garder le moins de données possible.',
    privacy:
      'Seule la personne qui effectue le paiement voit la clé. Elle est effacée 30 jours après l’envoi.',
    deadline: 'Le Pix part sous 2 jours ouvrés.',
    submit: 'Envoyer la clé',
    sending: 'Envoi…',
    emailInvalid: 'Vérifiez l’adresse e-mail.',
    phoneInvalid: 'Vérifiez le numéro, avec l’indicatif régional.',
    randomInvalid: 'Vérifiez la clé. Elle compte 32 lettres et chiffres, avec des tirets.',
    documentRefused:
      'Nous n’acceptons ni CPF ni CNPJ. Utilisez un e-mail, un téléphone ou une clé aléatoire.',
  },
  errors: {
    PIX_KEY_INVALID: 'Vérifiez la clé Pix.',
    RECOVERY_NOT_FOUND: 'Remboursement introuvable.',
    RECOVERY_NOT_FOUND_partner: 'Paiement introuvable.',
    RECOVERY_WRONG_STEP:
      'Ce remboursement est déjà à une autre étape. Fermez pour voir où il en est.',
    RECOVERY_WRONG_STEP_partner:
      'Ce paiement est déjà à une autre étape. Fermez pour voir où il en est.',
    RATE_LIMITED: 'Trop de tentatives. Réessayez dans un moment.',
    UNAVAILABLE: 'Envoi impossible pour le moment. Réessayez.',
  },
};
