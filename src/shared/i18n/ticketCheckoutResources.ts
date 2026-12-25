/** Textos da compra de ingressos (painel do evento). pt-BR é a fonte. */
export interface TicketCheckoutTranslation {
  title: string;
  limit: string;
  loading: string;
  loadError: string;
  free: string;
  decrease: string;
  increase: string;
  sessionsLabel: string;
  status: {
    soldOut: string;
    notStarted: string;
    ended: string;
    available_one: string;
    available_other: string;
  };
  /** Taxa de serviço já somada ao preço do lote. */
  feeIncluded: string;
  buyer: { name: string };
  holder: string;
  holderOfLot: string;
  policy: {
    title: string;
  };
  registerFree: string;
  errors: {
    loginRequired: string;
    emailNotVerified: string;
    selectSession: string;
    selectTicket: string;
    buyerRequired: string;
    createFailed: string;
  };
  issued: {
    freeTitle: string;
    paidTitle: string;
    qrAlt: string;
    defaultType: string;
    buyMore: string;
  };
}

export const ticketCheckoutPtBR: TicketCheckoutTranslation = {
  title: 'Ingressos e inscrições',
  limit: 'Até {{count}} por pessoa nesta data',
  loading: 'Carregando ingressos…',
  loadError: 'Não foi possível carregar os ingressos desta data.',
  free: 'Gratuito',
  decrease: 'Diminuir quantidade de {{name}}',
  increase: 'Aumentar quantidade de {{name}}',
  sessionsLabel: 'Datas do evento',
  status: {
    soldOut: 'Esgotado',
    notStarted: 'Vendas em breve',
    ended: 'Vendas encerradas',
    available_one: '{{count}} disponível',
    available_other: '{{count}} disponíveis',
  },
  feeIncluded: 'inclui {{amount}} de taxa de serviço',
  buyer: {
    name: 'Nome completo',
  },
  holder: 'Nome no ingresso {{number}}',
  holderOfLot: 'Nome no ingresso {{number}} · {{lot}}',
  policy: {
    title: 'Política {{name}}',
  },
  registerFree: 'Inscrever-se gratuitamente',
  errors: {
    loginRequired: 'Entre na sua conta Use Guide para reservar ou comprar ingressos.',
    emailNotVerified: 'Confirme seu e-mail para comprar ingressos.',
    selectSession: 'Selecione uma data do evento.',
    selectTicket: 'Selecione ao menos 1 ingresso.',
    buyerRequired: 'Preencha o nome do comprador.',
    createFailed: 'Não foi possível reservar os ingressos. Tente de novo.',
  },
  issued: {
    freeTitle: 'Inscrição confirmada',
    paidTitle: 'Ingressos emitidos',
    qrAlt: 'QR Code do ingresso {{number}}',
    defaultType: 'Ingresso',
    buyMore: 'Comprar mais ingressos',
  },
};
