import { notificationOutbox } from '../factory';
import type { OutboxEntry } from '../ports/pushPorts';

/** Lembrete só no celular, sem linha na central, para a hora marcada. Devolve `false` se ele já existe. */
export function scheduleReminderPushUseCase(
  reminder: Omit<OutboxEntry, 'attempts'>,
  at: Date
): Promise<boolean> {
  return notificationOutbox.enqueue(reminder, at);
}
