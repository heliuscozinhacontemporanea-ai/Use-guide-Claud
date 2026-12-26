import type { RefundRecoveryTranslation } from './refundRecoveryResources';

export const refundRecoveryEn: RefundRecoveryTranslation = {
  title: 'Refund',
  title_partner: 'Payment by Pix',
  inform: 'Add a Pix key',
  card: {
    needs_key: {
      title: 'The bank didn’t accept the refund',
      title_partner: 'We need your Pix key',
      text: 'Your {{amount}} came back to Use Guide, probably because the card was canceled or the account was closed. Tell us where to send it by Pix.',
      text_partner:
        'Stripe can’t pay out this sale anymore, but the money is still yours. Tell us where to send {{amount}} by Pix.',
    },
    key_again: {
      title: 'We need another Pix key',
      text: 'The key you gave doesn’t exist or isn’t in your name. Add another one to receive {{amount}}.',
      text_partner:
        'The key you gave doesn’t exist or isn’t in your company’s name. Add another one to receive {{amount}}.',
    },
    pix_on_way: {
      title: 'Your Pix is on the way',
      text: 'We’ll send {{amount}} to {{key}} within 2 business days.',
    },
    retrying: {
      title: 'We sent the refund again',
      text: 'Your {{amount}} went back to the bank. The result will show here.',
    },
    delayed: {
      title: 'Your refund is taking longer',
      title_partner: 'Your payment is taking longer',
      text: 'Your {{amount}} hasn’t left yet. The team is on it, and there’s nothing you need to do.',
    },
    paid_by_pix: {
      title: 'Refund paid by Pix',
      title_partner: 'Sale paid by Pix',
      text: '{{amount}} sent to {{key}}.',
    },
    refunded: {
      title: 'Your refund went through',
      text: 'The bank accepted the return of {{amount}} to the payment method you used.',
    },
    settled_by_dispute: {
      title: 'The bank already returned the money',
      text: 'You received {{amount}} through your dispute of this purchase. There’s no refund left to send.',
    },
  },
  row: {
    needs_key: 'Add a Pix key',
    in_progress: 'Refund in progress',
    paid_by_pix: 'Refunded by Pix',
  },
  timeline: {
    source_ticket: 'Purchase canceled',
    source_booking: 'Purchase canceled',
    source_late_payment: 'Payment received after the deadline',
    source_claim: 'Reported problem accepted',
    source_partner_share: 'Sale switched to Pix',
    sent: 'Refund sent to the bank',
    refused: 'Refused by the bank',
    stuck: 'The refund didn’t go out',
    keyAgain: 'We asked for another Pix key',
    keyReceived: 'Pix key received',
    pixSent: 'Pix sent',
    code: 'Code {{code}}',
    accepted: 'Refund accepted by the bank',
    settled: 'Money returned by the bank',
  },
  sheet: {
    title: 'Receive by Pix',
    refundOf: 'Refund for {{title}}',
    refundOf_partner: 'Sale of {{title}}',
    kindLabel: 'Key type',
    kinds: { email: 'Email', phone: 'Phone', random: 'Random key' },
    hint: 'The account must be in your name. We don’t accept a CPF as the key, so we keep as little of your data as possible.',
    hint_partner:
      'The account must be in the name of the company that made the sale. We don’t accept a CPF or CNPJ as the key, so we keep as little data as possible.',
    privacy:
      'Only the person making the payment sees the key. It’s deleted 30 days after the payment.',
    deadline: 'The Pix goes out within 2 business days.',
    submit: 'Send key',
    sending: 'Sending…',
    emailInvalid: 'Check the email address.',
    phoneInvalid: 'Check the phone number, with the area code.',
    randomInvalid: 'Check the key. It has 32 letters and numbers, with dashes.',
    documentRefused: 'We don’t accept a CPF or CNPJ. Use an email, a phone number or a random key.',
  },
  errors: {
    PIX_KEY_INVALID: 'Check the Pix key.',
    RECOVERY_NOT_FOUND: 'Refund not found.',
    RECOVERY_NOT_FOUND_partner: 'Payment not found.',
    RECOVERY_WRONG_STEP: 'This refund has already moved on. Close to see where it is.',
    RECOVERY_WRONG_STEP_partner: 'This payment has already moved on. Close to see where it is.',
    RATE_LIMITED: 'Too many attempts. Try again in a while.',
    UNAVAILABLE: 'Couldn’t send it now. Try again.',
  },
};
