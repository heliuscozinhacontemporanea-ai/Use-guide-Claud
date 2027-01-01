import type { SupportCasesTranslation } from './supportCasesResources';

export const supportCasesEn: SupportCasesTranslation = {
  menuTitle: 'Your support requests',
  menuHint: 'Help requests and replies',
  askHelp: 'Get help',
  helpTitle: 'Help',
  whatHappened: 'What happened?',
  ofPurchase: 'Support requests for this purchase',
  loading: 'Loading support requests…',
  loadError: 'We could not load your support requests.',
  empty: 'No support requests yet. To get help, open the purchase and tap "Get help".',
  topics: {
    ticket_missing: 'Ticket is not showing',
    payment: 'Payment or charge',
    refund: 'Cancellation or refund',
    partner_problem: 'Problem with the partner',
    partner_problem_event: 'Problem with the organizer',
    payout: 'Payout has not arrived',
    other: 'Something else',
    app_failure: 'App failure',
    dispute: 'Sale disputed at the bank',
    deposit_refused: 'Deposit declined by the bank',
    payout_refused: 'Payout on hold',
  },
  choose: { title: 'Which ticket is not showing?', another: 'Choose another ticket' },
  searching: 'Looking for the cause…',
  searchError: 'We could not look for the cause. You can contact support.',
  otherPerson: 'The other person',
  transfer: 'Transfer ticket {{position}}',
  viewTicket: 'View ticket {{position}}',
  contact: 'Contact support',
  write: {
    label: 'Tell us what happened',
    hint: 'The purchase number is already included.',
    claimHint:
      'Already started and not as agreed? Use "Report" on the purchase, up to 48 h after it ends: the amount is held until the decision.',
    send: 'Send request',
    sending: 'Sending…',
  },
  progress: { received: 'Received', answered: 'Answered', resolved: 'Resolved' },
  conversation: {
    loading: 'Loading the conversation…',
    loadError: 'We could not load the conversation.',
    aboutPurchase: 'Support request number, about purchase {{code}}',
    aboutTicket: 'Support request number, about ticket {{code}}',
    aboutAccount: 'Support request number, about your payout account',
    you: 'You',
    team: 'Use Guide',
    teamPerson: '{{name}}, from Use Guide',
    received: 'We got your request. The reply arrives here, with a notification in the app.',
    disputeStart:
      'The buyer disputed this sale with the bank. Tell us what happened: whether they used it, when and who served them.',
    disputeReceived: 'We got what you told us. The result comes with a notification in the app.',
    depositStart:
      'The bank declined your deposit. Fix your bank account in Earnings, Payout accounts. If you need help, write here.',
    payoutStart:
      'Stripe did not accept your payout. See what is missing in Earnings, Payout accounts. If you need help, write here.',
    field: 'Write a message',
    send: 'Send message',
    reopens: 'Resolved. If you write here by {{date}}, the request reopens.',
    closed: 'This request has ended. If you need to, get help again from the purchase.',
  },
  giveBack: {
    title: 'You were asked to return this ticket',
    text: 'Return it or tell us how you got it by {{date}}.',
    action: 'Return ticket',
    confirmTitle: 'Return the ticket?',
    confirmText: 'It leaves your account and goes back to the buyer.',
    confirm: 'Return',
  },
  causes: {
    ticket_with_you: {
      title: 'Ticket {{position}} is still with you',
      text: 'The name on the purchase does not transfer the ticket. {{name}} only sees the ticket in the app after you transfer it by @ or with a link. You can transfer until {{date}}.',
    },
    ticket_link_pending: {
      title: 'The link for ticket {{position}} is still valid',
      text: 'The other person needs to open the link and accept with their own account by {{date}}.',
    },
    ticket_link_expired: {
      title: 'The link for ticket {{position}} has expired',
      text: 'The link is valid for 30 minutes, and nobody accepted in time. Transfer by @ or create a new link.',
    },
    ticket_transfer_closed: {
      title: 'The deadline to transfer has passed',
      text: 'Your entry is still guaranteed: show the QR code of ticket {{position}} yourself at the entrance.',
    },
    ticket_transfer_not_allowed: {
      title: 'This event does not allow transfers',
      text: 'Your entry is still guaranteed: show the QR code of ticket {{position}} yourself at the entrance.',
    },
    ticket_with_other: {
      title: 'Ticket {{position}} is with @{{username}}',
      text: 'If the person cannot find the ticket, they may have signed in with another account. Sent to the wrong person? Contact support: the team asks for it back.',
    },
    ticket_with_other_hidden: {
      title: 'Ticket {{position}} is in another account',
      text: 'If the person cannot find the ticket, they may have signed in with another account. Sent to the wrong person? Contact support: the team asks for it back.',
    },
    ticket_used: {
      title: 'Ticket {{position}} was already used',
      text: 'The entry was recorded on {{date}}.',
    },
    data_mismatch: {
      title: 'We found a failure on our side',
      text: 'The purchase is paid, but a ticket is missing. Send the request: the team fixes it and, if there is no time before the event, refunds the full amount.',
    },
    payment_confirming: {
      title: 'The payment is still being confirmed',
      text: 'As soon as the bank replies, the purchase shows up here and you get a notification. There is no need to pay again.',
    },
    payment_declined: {
      title: 'The payment was not approved',
      text: 'Nothing was charged. If your spot is still held, you can pay again from the purchase.',
    },
    payment_expired: {
      title: 'The time to pay is over',
      text: 'The purchase was not completed, and nothing was charged. If you still want to go, buy again.',
    },
    payment_late_refund: {
      title: 'The payment arrived after the deadline',
      text: 'Your spot was no longer held. The amount of {{amount}} goes back to you automatically.',
    },
    payment_confirmed: {
      title: 'The payment is confirmed',
      text: 'It was {{amount}}, on {{date}}. If there is another charge or you do not recognize this one, contact support.',
    },
    refund_none: {
      title: 'This purchase is still valid',
      text: 'No refund was requested. If you can still cancel, the button is on the purchase and shows how much you get back.',
    },
    refund_pending: {
      title: 'The refund is on its way',
      text: 'It is {{amount}}, requested on {{date}}. Pix usually returns the same day; on a card, it depends on the bank and may show up on the next statement.',
    },
    refund_done: {
      title: 'The refund has been sent',
      text: 'It was {{amount}}, on {{date}}. On a card, it shows up on the statement according to the bank.',
    },
    refund_failed: {
      title: 'The refund was not completed',
      text: 'The bank did not accept the return of {{amount}}. Send the request: the team tries again or arranges another way.',
    },
    purchase_canceled: {
      title: 'This purchase was canceled',
      text: 'What you bought is no longer valid and left the app. If it was not you, contact support.',
    },
    deposit_refused: {
      title: 'The bank declined your deposit',
      text: '{{amount}} went back to your Stripe account. Fix your bank account in Earnings, Payout accounts.',
    },
    payout_waiting: {
      title: 'The payout arrives on {{date}}',
      text: 'It is {{amount}}. The payout goes out 48 h after the service, the time the buyer has to complain. For card sales, the money is only available 30 days after the purchase.',
    },
    payout_claim: {
      title: 'A complaint is under review',
      text: 'The payout of {{amount}} waits for the decision, within 5 days.',
    },
    payout_dispute: {
      title: 'The buyer disputed it with the bank',
      text: 'The payout of {{amount}} depends on the bank. If the entry was recorded in the app, Use Guide disputes it and covers the loss.',
    },
    payout_proof: {
      title: 'Proof of the service is missing',
      text: 'The payout of {{amount}} waits for the check-in or the buyer’s confirmation.',
    },
    payout_refund: {
      title: 'The buyer’s refund is in progress',
      text: 'The payout of {{amount}} moves forward, less the refund, once the buyer gets the money.',
    },
    payout_account: {
      title: 'Your payout account is incomplete',
      text: 'Complete the account details in Earnings to receive {{amount}}.',
    },
    payout_blocked: {
      title: 'Stripe has not cleared your account yet',
      text: 'Nothing is missing on your side. The {{amount}} will be sent once Stripe clears the account.',
    },
    payout_delayed: {
      title: 'The payout is late',
      text: 'Stripe did not accept the transfer of {{amount}}. It is ours to fix, and the app tries again every hour.',
    },
    payout_ready: {
      title: 'The payout is cleared',
      text: 'The amount of {{amount}} goes out in the next transfer.',
    },
    payout_sent: {
      title: 'The payout has been sent',
      text: 'It was {{amount}}, on {{date}}. The time to reach your account depends on Stripe and the bank.',
    },
    payout_refunded: {
      title: 'This sale was refunded',
      text: 'The amount went back to the buyer, and there is no payout.',
    },
  },
  errors: {
    CASE_NOT_FOUND: 'This request is not in your account.',
    CASE_REOPEN_ENDED: 'This request has ended. Get help again to open a new one.',
    CASE_RESOLVED: 'This request has already ended.',
    SUBJECT_NOT_FOUND: 'This purchase is not in your account.',
    RETURN_NOT_ASKED: 'This ticket is no longer waiting to be returned.',
    RETURN_TOO_LATE: 'The event has started, and the ticket can no longer be returned.',
    RATE_LIMITED: 'Too many attempts. Wait a few minutes and try again.',
    failed: 'We could not send it. Try again.',
  },
};
