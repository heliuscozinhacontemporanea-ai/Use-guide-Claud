import type { SalesPolicyTranslation } from './salesPolicyResources';

export const salesPolicyEn: SalesPolicyTranslation = {
  named: '{{policy}}:',
  policies: {
    event: {
      flexible: { title: 'Flexible', description: 'Full refund up to 24 h before the start.' },
      moderate: { title: 'Moderate', description: 'Full refund up to 7 days before the start.' },
      strict: { title: 'Strict', description: 'Full refund up to 30 days before the start.' },
      none: { title: 'No refund', description: 'No refund outside the right of withdrawal.' },
    },
    booking: {
      flexible: { title: 'Flexible', description: 'Full refund up to 24 h before the start.' },
      moderate: {
        title: 'Moderate',
        description: 'Full refund up to 5 days before the start; 50% up to 24 h before.',
      },
      strict: { title: 'Strict', description: '50% refund up to 7 days before the start.' },
      none: { title: 'No refund', description: 'No refund outside the right of withdrawal.' },
    },
    transfer: {
      transfer_flexible: {
        title: 'Flexible transfer',
        description: 'Full refund up to 24 h before departure.',
      },
      transfer_standard: {
        title: 'Standard transfer',
        description: '95% refund up to 24 h before departure.',
      },
    },
  },
  policyLegend: 'Cancellation policy',
  lockedHint: 'After publishing, you can only switch to a more flexible policy.',
  withdrawal:
    'Right of withdrawal: full refund, fees included, if you cancel within 7 days of purchase and at least 48 h before the start.',
  withdrawalNoFee:
    'Right of withdrawal: full refund if you cancel within 7 days of purchase and at least 48 h before the start.',
  noShow: 'No-shows are not refunded.',
  serviceFee: {
    legend: 'Who pays the service fee',
    passToBuyer: {
      title: 'The buyer',
      description: 'The fee is added to the price. You receive the full price.',
    },
    absorb: {
      title: 'You',
      description: 'The buyer pays less, and the fee comes out of what you receive.',
    },
    summary: { pass_to_buyer: 'fee paid by the buyer', absorb: 'fee paid by you' },
    note: {
      tickets:
        '{{unit}} per ticket up to {{upTo}}, or {{percent}} from {{from}}. The transaction fee (Pix or card) is always paid by the buyer.',
      services:
        '{{unit}} per person, group or vehicle up to {{upTo}}, or {{percent}} from {{from}}. The transaction fee (Pix or card) is always paid by the buyer.',
    },
    tooLow: 'The price must be {{amount}} or more',
  },
  net: {
    title: {
      ticket: 'You receive per ticket',
      entry: 'You receive per entry',
      person: 'You receive per person',
      group: 'You receive per group',
      vehicle: 'You receive per vehicle',
    },
    price: 'Price',
    line: '{{label}}: {{amount}}',
    feeByBuyer: 'Fee, paid by the buyer',
    feeByPartner: 'Fee, paid by you',
    buyerPays: { pix: 'The buyer pays with Pix', card: 'The buyer pays by card' },
  },
  details: {
    lotLabel: 'What this ticket tier offers (optional)',
    offerLabel: 'What the offer includes (optional)',
    placeholder: 'E.g. what’s included, stops along the way, what to bring',
    hint: 'Shown under Details in the listing and saved with the purchase.',
    counter: '{{count}} of {{max}}',
    translation:
      'You are viewing the translation. If you change and save it, this text becomes the original and the other languages are translated again.',
    untranslated:
      'This is the original text, not translated yet. If you change it, write in English: what you save becomes the original.',
  },
};
