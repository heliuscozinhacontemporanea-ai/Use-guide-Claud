import { useState } from 'react';
import type { Ticket } from '../types/ticketing';

/**
 * Ingresso aberto na própria página. Depois de transferido ele sai da carteira, mas a página continua
 * aberta, dizendo o que aconteceu, até a pessoa voltar.
 */
export function useOpenTicket(tickets: readonly Ticket[]) {
  const [opened, setOpened] = useState<Ticket | null>(null);
  const current = opened && tickets.find((ticket) => ticket.id === opened.id);
  return {
    ticket: opened && (current ?? { ...opened, status: 'transferred' as const }),
    open: setOpened,
    close: () => setOpened(null),
  };
}
