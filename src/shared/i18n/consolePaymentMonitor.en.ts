import type { ConsolePaymentMonitorTranslation } from './consolePaymentMonitor';

export const consolePaymentMonitorEn: ConsolePaymentMonitorTranslation = {
  checks: {
    title: 'Check against Stripe',
    payments_one: '{{total}} payment',
    payments_other: '{{total}} payments',
    corrected_one: '{{total}} fixed',
    corrected_other: '{{total}} fixed',
    cases_one: '{{total}} case',
    cases_other: '{{total}} cases',
    toSee_one: '{{total}} to review',
    toSee_other: '{{total}} to review',
    allGood: 'all good',
    notToday: 'Today’s has not finished yet. It runs every day at 6:10 am Brasília time.',
    today: 'Today',
    checkedLabel: 'Checked',
    correctedLabel: 'Fixed automatically',
    correctedHint: 'paid without confirmation in the app',
    forTeam: 'For the team',
    becameCase: 'became a case',
    lastDays: 'Last days',
    noDays: 'Checks from the last days show up here.',
  },
  found: {
    refund_outside_app: {
      title: 'Refund made outside the app',
      text: 'someone refunded it in the Stripe dashboard',
    },
    payment_unmatched: {
      title: 'Payment without a purchase',
      text: 'the amount must go back to the buyer',
    },
  },
  watch: {
    silentTitle: 'Stripe has not notified the app for {{time}}.',
    silentBody: 'The app is looking up payments directly in Stripe.',
    failingTitle: 'The app has been failing to receive Stripe notifications for {{time}}.',
    failingBody: 'The app tries again every 5 minutes.',
    waiting_one: '{{count}} paid purchase is not confirmed yet.',
    waiting_other: '{{count}} paid purchases are not confirmed yet.',
    noneWaiting: 'No paid purchase is waiting.',
    good: 'No Stripe notification is missing. Checked {{when}}.',
    staleTitle: 'The notification watch has not run for {{time}}.',
    neverTitle: 'The notification watch has not run yet.',
    staleBody:
      'The numbers below may be out of date. Check the watchStripeEvents function in Cloud Functions.',
    events: 'Stripe notifications',
    last: 'Last received',
    failures: 'Failures in the last hour',
    waitingLabel: 'Purchases waiting',
    recovered: 'Confirmed by lookup',
    inDay: '{{total}} in 24 h',
    todo: 'What to do',
    case: 'Open case',
    caseHint: 'Closes on its own once notifications are back',
  },
  procedure: {
    page: 'Procedure',
    title: 'Stripe notifications stopped',
    hint: '4-step procedure',
    intro:
      'Until notifications are back, the app looks up payments in Stripe every 5 minutes. No paid purchase is lost.',
    steps: {
      endpoint: {
        title: 'Open the notification endpoint in Stripe',
        text: 'Under Developers, Webhooks. If the app’s endpoint is disabled, turn it back on.',
      },
      error: {
        title: 'Read the error of the last delivery',
        text: '400: the endpoint secret changed. 500: the app received it and failed. No response or 404: the app is down or the address is wrong.',
      },
      fix: {
        title: 'Fix the cause',
        text: 'Secret changed: save the new one as STRIPE_WEBHOOK_SECRET in Secret Manager and restart Cloud Run. App failure: look for the error in the Cloud Run logs.',
      },
      resend: {
        title: 'Resend one notification and check here',
        text: 'In Stripe, resend the last delivery. Within 5 minutes, the alert and the case close on their own.',
      },
    },
  },
};
