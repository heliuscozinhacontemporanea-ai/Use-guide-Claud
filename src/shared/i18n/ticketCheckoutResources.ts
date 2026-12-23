/** Textos da compra de ingressos (painel do evento). pt-BR é a fonte. */
export interface TicketCheckoutTranslation {
  title: string;
  limit: string;
  loading: string;
  loadError: string;
  free: string;
  unavailable: string;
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
  buyer: { title: string; name: string };
  holders: { title: string; label: string; name: string };
  promoCode: string;
  policy: {
    title: string;
    appliedTitle: string;
  };
  ticketCount_one: string;
  ticketCount_other: string;
  registerFree: string;
  reserve: string;
  errors: {
    loginRequired: string;
    emailNotVerified: string;
    selectSession: string;
    selectTicket: string;
    buyerRequired: string;
    createFailed: string;
    promo: {
      PROMO_INVALID: string;
      PROMO_NOT_STARTED: string;
      PROMO_EXPIRED: string;
      PROMO_EXHAUSTED: string;
      PROMO_ALREADY_USED: string;
    };
  };
  issued: {
    freeTitle: string;
    paidTitle: string;
    qrAlt: string;
    defaultType: string;
    buyMore: string;
  };
  payment: {
    reservation: string;
    remaining: string;
    subtotal: string;
    discount: string;
    finalTotal: string;
    secure: string;
  };
}

export const ticketCheckoutPtBR: TicketCheckoutTranslation = {
  title: 'Ingressos e inscrições',
  limit: 'Até {{count}} por pessoa nesta data',
  loading: 'Carregando ingressos…',
  loadError: 'Não foi possível carregar os ingressos desta data. Recarregue a página.',
  free: 'Gratuito',
  unavailable: 'Indisponível',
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
  buyer: {
    title: 'Dados do comprador',
    name: 'Nome completo',
  },
  holders: {
    title: 'Titulares dos ingressos ({{count}})',
    label: 'Titular {{number}} · {{ticket}}',
    name: 'Nome do titular',
  },
  promoCode: 'Cupom de desconto (opcional)',
  policy: {
    title: 'Política {{name}}',
    appliedTitle: 'Política deste pedido ({{name}})',
  },
  ticketCount_one: '{{count}} ingresso',
  ticketCount_other: '{{count}} ingressos',
  registerFree: 'Inscrever-se gratuitamente',
  reserve: 'Reservar e pagar',
  errors: {
    loginRequired: 'Entre na sua conta Use Guide para reservar ou comprar ingressos.',
    emailNotVerified: 'Confirme seu e-mail para comprar ingressos.',
    selectSession: 'Selecione uma data do evento.',
    selectTicket: 'Selecione ao menos 1 ingresso.',
    buyerRequired: 'Preencha o nome do comprador.',
    createFailed: 'Não foi possível reservar os ingressos. Tente de novo.',
    promo: {
      PROMO_INVALID: 'Cupom inválido para este evento.',
      PROMO_NOT_STARTED: 'Este cupom ainda não está valendo.',
      PROMO_EXPIRED: 'Este cupom já encerrou.',
      PROMO_EXHAUSTED: 'Este cupom esgotou.',
      PROMO_ALREADY_USED: 'Você já usou este cupom.',
    },
  },
  issued: {
    freeTitle: 'Inscrição confirmada',
    paidTitle: 'Ingressos emitidos',
    qrAlt: 'QR Code do ingresso {{number}}',
    defaultType: 'Ingresso',
    buyMore: 'Comprar mais ingressos',
  },
  payment: {
    reservation: 'Compra {{number}}',
    remaining: 'Ingressos reservados por {{time}}',
    subtotal: 'Subtotal',
    discount: 'Desconto',
    finalTotal: 'Total',
    secure: 'Pagamento seguro pelo Stripe',
  },
};
