/** Onde o painel abre ao tocar num aviso do dia do parceiro (D41). */
export interface PanelOpenTarget {
  /** Dia da Agenda, "AAAA-MM-DD" na hora do estabelecimento. */
  date?: string;
  /** Horário de reserva ou sessão de evento a abrir na folha da Agenda. */
  item?: { kind: 'slot' | 'session'; id: string };
  /** A folha abre já na portaria. */
  gate?: boolean;
  /** Reservas da oferta (aluguel e translado por veículo). */
  offerId?: string;
}
