import { defineString } from 'firebase-functions/params';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { callInternalJob, internalJobKey } from './callInternalJob';

const jobUrl = defineString('TRANSLATION_JOB_URL');

// A cada 2 minutos: traduz o que os lotes e as ofertas oferecem (D57). Até lá, o app mostra o original.
export const translateTexts = onSchedule(
  {
    schedule: '*/2 * * * *',
    timeZone: 'America/Sao_Paulo',
    secrets: [internalJobKey],
  },
  async () => {
    await callInternalJob(jobUrl.value(), 'translateTexts');
  }
);
