/** Textos da carteira de ingressos do comprador. pt-BR é a fonte. */
type TicketStatusKey =
  | 'reserved'
  | 'issued'
  | 'checked_in'
  | 'transferred'
  | 'disputed'
  | 'refund_pending'
  | 'refunded'
  | 'canceled'
  | 'void'
  | 'expired';
export interface TicketWalletTranslation {
  title: string;
  tabsLabel: string;
  loadError: string;
  loading: string;
  tabs: { upcoming: string; past: string };
  emptyUpcoming: string;
  emptyPast: string;
  session: string;
  /** Página do ingresso: QR, código de segurança, nome e data. */
  pass: { title: string; position: string; name: string; date: string; loading: string };
  code: { title: string; label: string; warning: string; notYet: string };
  order: string;
  actions: { showQr: string; transfer: string; return: string };
  swap: { action: string; title: string; message: string; confirm: string };
  ticketStatus: Record<TicketStatusKey, string>;
  feedback: {
    qrSwapped: string;
    refundRequested: string;
  };
  errors: { qr: string; qrSwap: string; refund: string };
}

export const ticketWalletPtBR: TicketWalletTranslation = {
  title: 'Ingressos',
  tabsLabel: 'Ingressos por data',
  loadError: 'Não foi possível carregar seus ingressos.',
  loading: 'Carregando seus ingressos…',
  tabs: { upcoming: 'Próximos ({{count}})', past: 'Anteriores ({{count}})' },
  emptyUpcoming: 'Nenhum ingresso por vir. Os ingressos que você comprar aparecem aqui.',
  emptyPast: 'Nenhum ingresso de eventos passados.',
  session: 'Data e hora: {{date}}',
  pass: {
    title: 'Ingresso',
    position: 'Ingresso {{number}} de {{total}}',
    name: 'Nome',
    date: 'Data',
    loading: 'Carregando o QR Code…',
  },
  code: {
    title: 'Código de segurança',
    label: 'Código de segurança {{code}}',
    warning: 'Mostre só na entrada. Não envie este código a ninguém.',
    notYet: 'O código de segurança aparece no dia do evento, a partir de {{date}}.',
  },
  order: 'Compra {{number}}',
  actions: {
    showQr: 'Ver QR',
    transfer: 'Transferir',
    return: 'Devolver',
  },
  swap: {
    action: 'Problema com o QR Code?',
    title: 'Trocar o QR Code?',
    message:
      'Use se alguém viu ou copiou seu QR Code. O QR e o código atuais param de funcionar, e você só pode fazer isso uma vez. Se a portaria estiver sem internet, o QR antigo ainda pode passar até ela atualizar: chegue cedo e, se precisar, mostre seu documento.',
    confirm: 'Trocar QR Code',
  },
  ticketStatus: {
    reserved: 'Reservado',
    issued: 'Emitido',
    checked_in: 'Utilizado',
    transferred: 'Transferido',
    disputed: 'Em disputa',
    refund_pending: 'Reembolso em andamento',
    refunded: 'Reembolsado',
    canceled: 'Cancelado',
    void: 'Inválido',
    expired: 'Expirado',
  },
  feedback: {
    qrSwapped: 'QR Code trocado. O anterior e o código antigo não valem mais.',
    refundRequested: 'Ingresso devolvido. O reembolso volta para o mesmo meio de pagamento.',
  },
  errors: {
    qr: 'Não foi possível gerar o QR Code.',
    qrSwap: 'Não foi possível trocar o QR Code.',
    refund: 'Não foi possível devolver o ingresso. Tente de novo.',
  },
};
