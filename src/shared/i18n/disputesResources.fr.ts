import type { DisputesTranslation } from './disputesResources';

export const disputesFr: DisputesTranslation = {
  purchase: {
    row: 'Remboursé par la banque',
    openTitle: 'Achat en litige',
    open: {
      card: {
        ticket_order:
          'Vous ou le titulaire de la carte avez contesté cet achat auprès de la banque. Les billets sont suspendus jusqu’à la décision, qui prend en général jusqu’à 3 mois.',
        booking:
          'Vous ou le titulaire de la carte avez contesté cet achat auprès de la banque. La réservation est suspendue jusqu’à la décision, qui prend en général jusqu’à 3 mois.',
      },
      pix: {
        ticket_order:
          'Vous ou le titulaire du compte avez contesté ce Pix auprès de la banque. Les billets sont suspendus jusqu’à la décision.',
        booking:
          'Vous ou le titulaire du compte avez contesté ce Pix auprès de la banque. La réservation est suspendue jusqu’à la décision.',
      },
    },
    mistake: 'C’était une erreur ? Demandez à la banque de retirer la contestation.',
    returnedTitle: 'La banque vous a remboursé',
    returnedText: 'La banque vous a rendu {{amount}} le {{date}}, et l’achat est clos.',
  },
  sale: {
    title: 'Vente',
    see: 'Voir la contestation',
    loading: 'Chargement de la vente…',
    loadError: 'Impossible de charger la vente.',
    missing:
      'Nous n’avons pas trouvé de contestation pour cette vente. Consultez le Relevé, dans Gains.',
    units: {
      ticket_order_one: '{{count}} billet · {{amount}}',
      ticket_order_other: '{{count}} billets · {{amount}}',
      booking_one: '{{count}} personne · {{amount}}',
      booking_other: '{{count}} personnes · {{amount}}',
    },
    card: {
      open: 'Contestée auprès de la banque',
      deciding: 'La banque a donné raison à l’acheteur',
      won: 'La banque a tranché en votre faveur',
      covered: 'Use Guide a couvert cette vente',
      lost: 'Contestation perdue',
    },
    reason: {
      fraudulent: 'L’acheteur a dit à la banque qu’il ne reconnaît pas l’achat.',
      duplicate: 'L’acheteur a dit à la banque qu’il a été débité deux fois.',
      product_not_received: 'L’acheteur a dit à la banque qu’il n’a pas reçu ce qu’il a acheté.',
      product_unacceptable: 'L’acheteur a dit à la banque que ce n’était pas conforme à l’annonce.',
      credit_not_processed: 'L’acheteur a dit à la banque qu’il manque un remboursement.',
      general: 'L’acheteur a contesté cet achat auprès de la banque.',
    },
    payoutWaits: 'Le versement de {{amount}} attend la décision.',
    payoutDone: 'Le versement de {{amount}} a déjà été fait, et la décision peut changer cela.',
    returned: 'La banque a rendu {{amount}} à l’acheteur.',
    decidingWaits: 'Il reste à décider si les {{amount}} sont retirés de votre versement.',
    decidingPaid: 'Il reste à décider si les {{amount}} déjà reçus deviennent une dette.',
    wonText: 'La contestation est terminée. Retrouvez cette vente dans le Relevé, dans Gains.',
    coveredText:
      'La banque a rendu l’argent à l’acheteur, et les {{amount}} de votre versement restent à vous.',
    lostPayout:
      'La banque a rendu l’argent à l’acheteur. Sans preuve d’utilisation, les {{amount}} ont été retirés de votre versement.',
    lostDebt:
      'La banque a rendu l’argent à l’acheteur. Sans preuve d’utilisation, les {{amount}} déjà reçus sont devenus une dette. Consultez Dettes, dans Gains.',
    proof: {
      entered: 'L’entrée a-t-elle été enregistrée ?',
      used: 'L’utilisation a-t-elle été enregistrée ?',
      yes: 'Oui, le {{date}}',
      yesDetail:
        'Avec cette preuve, l’argent est à vous même si la banque donne raison à l’acheteur.',
      no: 'Non',
      noPayout:
        'Sans cette preuve, l’argent est retiré de votre versement si la banque donne raison à l’acheteur.',
      noDebt:
        'Sans cette preuve, l’argent devient une dette si la banque donne raison à l’acheteur.',
      noDeciding:
        'Si vous avez une autre preuve que l’acheteur en a profité, dites-le dans la conversation.',
    },
    deadline: {
      defense:
        'Use Guide s’occupe de la défense. Si vous savez quelque chose d’utile, vous avez jusqu’au {{date}} pour le dire.',
      defenseOver:
        'Use Guide s’occupe de la défense. Le délai pour nous dire quelque chose s’est terminé le {{date}}.',
      decided:
        'Vous avez jusqu’au {{date}} pour raconter ce qui s’est passé. Ensuite, l’équipe décide.',
      decidedOver:
        'Le délai pour raconter ce qui s’est passé s’est terminé le {{date}}. L’équipe va décider.',
      pixDecided:
        'Avec Pix, la banque décide sans entendre la défense. Vous avez jusqu’au {{date}} pour raconter ce qui s’est passé. Ensuite, l’équipe décide.',
      pixDecidedOver:
        'Le délai pour raconter ce qui s’est passé s’est terminé le {{date}}. L’équipe va décider.',
    },
    tell: 'Raconter ce qui s’est passé',
    seeConversation: 'Voir la conversation',
  },
};
