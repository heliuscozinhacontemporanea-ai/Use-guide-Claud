import { defineString } from 'firebase-functions/params';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { callInternalJob, internalJobKey } from './callInternalJob';

const jobUrl = defineString('STRIPE_WATCH_JOB_URL');

// A cada 5 minutos: busca no Stripe os avisos que não chegaram ao app e trata cada um (D56).
export const watchStripeEvents = onSchedule(
  {
    schedule: '*/5 * * * *',
    timeZone: 'America/Sao_Paulo',
    secrets: [internalJobKey],
  },
  async () => {
    await callInternalJob(jobUrl.value(), 'watchStripeEvents');
  }
);
