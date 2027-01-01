/** Onde o painel abre ao tocar num aviso do parceiro (D41, D56). */
export interface PanelOpenTarget {
  /** Dia da Agenda, "AAAA-MM-DD" na hora do estabelecimento. */
  date?: string;
  /** Horário de reserva ou sessão de evento a abrir na folha da Agenda. */
  item?: { kind: 'slot' | 'session'; id: string };
  /** A folha abre já na portaria. */
  gate?: boolean;
  /** Reservas da oferta (aluguel e translado por veículo). */
  offerId?: string;
  /** Venda contestada no banco: Ganhos, com a folha da venda por cima (D56). */
  /** Conta de recebimento com algo a enviar ou depósito recusado (D56). */
  accountKey?: string;
  sale?: { referenceType: 'ticket_order' | 'booking'; referenceId: string };
}
