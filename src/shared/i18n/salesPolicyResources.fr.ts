import type { SalesPolicyTranslation } from './salesPolicyResources';

export const salesPolicyFr: SalesPolicyTranslation = {
  named: '{{policy}}\u00a0:',
  policies: {
    event: {
      flexible: {
        title: 'Flexible',
        description: 'Remboursement intégral jusqu’à 24 h avant le début.',
      },
      moderate: {
        title: 'Modérée',
        description: 'Remboursement intégral jusqu’à 7 jours avant le début.',
      },
      strict: {
        title: 'Stricte',
        description: 'Remboursement intégral jusqu’à 30 jours avant le début.',
      },
      none: {
        title: 'Sans remboursement',
        description: 'Aucun remboursement en dehors du droit de rétractation.',
      },
    },
    booking: {
      flexible: {
        title: 'Flexible',
        description: 'Remboursement intégral jusqu’à 24 h avant le début.',
      },
      moderate: {
        title: 'Modérée',
        description:
          'Remboursement intégral jusqu’à 5 jours avant le début ; 50 % jusqu’à 24 h avant.',
      },
      strict: {
        title: 'Stricte',
        description: 'Remboursement de 50 % jusqu’à 7 jours avant le début.',
      },
      none: {
        title: 'Sans remboursement',
        description: 'Aucun remboursement en dehors du droit de rétractation.',
      },
    },
    transfer: {
      transfer_flexible: {
        title: 'Transfert flexible',
        description: 'Remboursement intégral jusqu’à 24 h avant le départ.',
      },
      transfer_standard: {
        title: 'Transfert standard',
        description: 'Remboursement de 95 % jusqu’à 24 h avant le départ.',
      },
    },
  },
  policyLegend: 'Politique d’annulation',
  lockedHint: 'Après la publication, vous ne pouvez passer qu’à une politique plus flexible.',
  withdrawal:
    'Droit de rétractation : remboursement intégral, frais compris, si vous annulez dans les 7 jours suivant l’achat et au moins 48 h avant le début.',
  withdrawalNoFee:
    'Droit de rétractation : remboursement intégral si vous annulez dans les 7 jours suivant l’achat et au moins 48 h avant le début.',
  noShow: 'Aucun remboursement en cas d’absence.',
  serviceFee: {
    legend: 'Qui paie les frais de service',
    passToBuyer: {
      title: 'L’acheteur',
      description: 'Les frais s’ajoutent au prix. Vous recevez le prix entier.',
    },
    absorb: {
      title: 'Vous',
      description: 'L’acheteur paie moins, et les frais sont pris sur ce que vous recevez.',
    },
    summary: { pass_to_buyer: 'frais payés par l’acheteur', absorb: 'frais payés par vous' },
    note: {
      tickets:
        '{{unit}} par billet jusqu’à {{upTo}}, ou {{percent}} à partir de {{from}}. Les frais de transaction (Pix ou carte) sont toujours payés par l’acheteur.',
      services:
        '{{unit}} par personne, groupe ou véhicule jusqu’à {{upTo}}, ou {{percent}} à partir de {{from}}. Les frais de transaction (Pix ou carte) sont toujours payés par l’acheteur.',
    },
    tooLow: 'Le prix doit être de {{amount}} ou plus',
  },
  net: {
    title: {
      ticket: 'Vous recevez par billet',
      entry: 'Vous recevez par entrée',
      person: 'Vous recevez par personne',
      group: 'Vous recevez par groupe',
      vehicle: 'Vous recevez par véhicule',
    },
    price: 'Prix',
    line: '{{label}}\u00a0: {{amount}}',
    feeByBuyer: 'Frais, payés par l’acheteur',
    feeByPartner: 'Frais, payés par vous',
    buyerPays: { pix: 'L’acheteur paie avec Pix', card: 'L’acheteur paie par carte' },
  },
  details: {
    lotLabel: 'Ce que ce lot comprend (facultatif)',
    offerLabel: 'Ce que l’offre comprend (facultatif)',
    placeholder: 'Ex. : ce qui est inclus, les étapes du trajet, quoi apporter',
    hint: 'Visible dans Détails, sur l’annonce, et conservé avec l’achat.',
    counter: '{{count}} sur {{max}}',
    translation:
      'Vous voyez la traduction. Si vous la modifiez et l’enregistrez, ce texte devient l’original et les autres langues sont traduites à nouveau.',
    untranslated:
      'C’est le texte original, pas encore traduit. Si vous le modifiez, écrivez en français\u00a0: ce que vous enregistrez devient l’original.',
  },
};
