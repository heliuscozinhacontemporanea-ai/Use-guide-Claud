import { defineString } from 'firebase-functions/params';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { callInternalJob, internalJobKey } from './callInternalJob';

const jobUrl = defineString('PAYMENTS_DAILY_JOB_URL');

// Todo dia às 6h10 de Brasília: chaves Pix vencidas, contestações sem resposta, conferência com o Stripe e
// contas de recebimento (D56).
export const runDailyPayments = onSchedule(
  {
    schedule: '10 6 * * *',
    timeZone: 'America/Sao_Paulo',
    secrets: [internalJobKey],
  },
  async () => {
    await callInternalJob(jobUrl.value(), 'runDailyPayments');
  }
);
