import { defineString } from 'firebase-functions/params';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { callInternalJob, internalJobKey } from './callInternalJob';

// Grava o fim das concessões da equipe que ninguém manteve na revisão trimestral e dos acessos
// temporários vencidos (D45). Roda logo depois da meia-noite: a revisão termina às 23h59 do dia 14.
const jobUrl = defineString('STAFF_REVIEW_CLOSE_JOB_URL');

export const closeStaffReviews = onSchedule(
  {
    schedule: '15 0 * * *',
    timeZone: 'America/Sao_Paulo',
    secrets: [internalJobKey],
  },
  async () => {
    await callInternalJob(jobUrl.value(), 'closeStaffReviews');
  }
);
