import { defineString } from 'firebase-functions/params';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { callInternalJob, internalJobKey } from './callInternalJob';

const jobUrl = defineString('NOTIFICATIONS_REMINDERS_JOB_URL');

// A cada 15 min: lembretes da véspera e de 2 h antes, e convite para avaliar depois do evento (D25);
// avisos do dia do parceiro (D41), com o resumo da véspera na rodada das 18h de cada fuso.
export const sendServiceReminders = onSchedule(
  {
    schedule: '*/15 * * * *',
    timeZone: 'America/Sao_Paulo',
    secrets: [internalJobKey],
  },
  async () => {
    await callInternalJob(jobUrl.value(), 'sendServiceReminders');
  }
);
