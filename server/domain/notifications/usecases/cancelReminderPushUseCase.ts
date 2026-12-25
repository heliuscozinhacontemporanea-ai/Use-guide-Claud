import { notificationOutbox } from '../factory';

/** Tira o lembrete da fila; não faz nada se ele já saiu. */
export function cancelReminderPushUseCase(id: string): Promise<void> {
  return notificationOutbox.complete(id);
}
