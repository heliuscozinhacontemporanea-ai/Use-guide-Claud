import type { DisputesTranslation } from './disputesResources';

export const disputesEn: DisputesTranslation = {
  purchase: {
    row: 'Refunded by the bank',
    openTitle: 'Purchase in dispute',
    open: {
      card: {
        ticket_order:
          'You or the cardholder disputed this purchase with the bank. The tickets are suspended until the decision, which usually takes up to 3 months.',
        booking:
          'You or the cardholder disputed this purchase with the bank. The booking is suspended until the decision, which usually takes up to 3 months.',
      },
      pix: {
        ticket_order:
          'You or the account holder disputed this Pix with the bank. The tickets are suspended until the decision.',
        booking:
          'You or the account holder disputed this Pix with the bank. The booking is suspended until the decision.',
      },
    },
    mistake: 'Was it a mistake? Ask the bank to withdraw the dispute.',
    returnedTitle: 'The bank refunded you',
    returnedText: 'The bank refunded {{amount}} on {{date}}, and the purchase was closed.',
  },
  sale: {
    title: 'Sale',
    see: 'See the dispute',
    loading: 'Loading the sale…',
    loadError: "Couldn't load the sale.",
    missing: "We couldn't find a dispute for this sale. See the Statement in Earnings.",
    units: {
      ticket_order_one: '{{count}} ticket · {{amount}}',
      ticket_order_other: '{{count}} tickets · {{amount}}',
      booking_one: '{{count}} person · {{amount}}',
      booking_other: '{{count}} people · {{amount}}',
    },
    card: {
      open: 'Disputed with the bank',
      deciding: 'The bank sided with the buyer',
      won: 'The bank decided in your favor',
      covered: 'Use Guide covered this sale',
      lost: 'Dispute lost',
    },
    reason: {
      fraudulent: "The buyer told the bank they don't recognize the purchase.",
      duplicate: 'The buyer told the bank they were charged twice.',
      product_not_received: "The buyer told the bank they didn't receive what they bought.",
      product_unacceptable: "The buyer told the bank it wasn't as described.",
      credit_not_processed: 'The buyer told the bank a refund is missing.',
      general: 'The buyer disputed this purchase with the bank.',
    },
    payoutWaits: 'Your {{amount}} payout is waiting for the decision.',
    payoutDone: 'Your {{amount}} payout was already made, and the decision may change that.',
    returned: 'The bank returned {{amount}} to the buyer.',
    decidingWaits: 'It remains to be decided whether the {{amount}} come out of your payout.',
    decidingPaid:
      'It remains to be decided whether the {{amount}} you already received become a debt.',
    wonText: 'The dispute is over. See this sale in the Statement, in Earnings.',
    coveredText:
      'The bank returned the money to the buyer, and the {{amount}} of your payout are still yours.',
    lostPayout:
      'The bank returned the money to the buyer. With no proof of use, the {{amount}} came out of your payout.',
    lostDebt:
      'The bank returned the money to the buyer. With no proof of use, the {{amount}} you had already received became a debt. See Debts, in Earnings.',
    proof: {
      entered: 'Was the entry recorded?',
      used: 'Was the use recorded?',
      yes: 'Yes, on {{date}}',
      yesDetail: 'With this proof, the money is yours even if the bank sides with the buyer.',
      no: 'No',
      noPayout:
        'Without this proof, the money comes out of your payout if the bank sides with the buyer.',
      noDebt: 'Without this proof, the money becomes a debt if the bank sides with the buyer.',
      noDeciding: 'If you have other proof that the buyer used it, tell us in the conversation.',
    },
    deadline: {
      defense:
        'Use Guide handles the defense. If you know something that helps, tell us by {{date}}.',
      defenseOver:
        'Use Guide handles the defense. The deadline for you to tell us something was {{date}}.',
      decided: 'Tell us what happened by {{date}}. After that, the team decides.',
      decidedOver: 'The deadline to tell us what happened was {{date}}. The team will decide.',
      pixDecided:
        'With Pix, the bank decides without hearing the defense. Tell us what happened by {{date}}. After that, the team decides.',
      pixDecidedOver: 'The deadline to tell us what happened was {{date}}. The team will decide.',
    },
    tell: 'Tell us what happened',
    seeConversation: 'See the conversation',
  },
};
