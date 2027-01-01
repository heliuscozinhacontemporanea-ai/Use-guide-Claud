/** Escolha de ingressos guardada enquanto a pessoa entra ou para continuar a compra (D56). */
export interface KeptTickets {
  occurrenceId: string;
  quantities: Record<string, number>;
}

/** Onde a escolha fica guardada: uma por evento. */
export function ticketChoiceScope(eventId: string): string {
  return `ticket-${eventId}`;
}
