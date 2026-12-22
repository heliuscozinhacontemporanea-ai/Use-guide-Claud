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
  buyer: { title: string; name: string; email: string };
  holders: { title: string; label: string; name: string; email: string };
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
    expired: string;
    loginRequired: string;
    emailNotVerified: string;
    selectSession: string;
    selectTicket: string;
    buyerRequired: string;
    createFailed: string;
    awaitingStripe: string;
    orderStatusFailed: string;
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
    order: string;
    qrAlt: string;
    defaultType: string;
    ticketId: string;
    buyMore: string;
  };
  payment: {
    reservation: string;
    total: string;
    expired: string;
    remaining: string;
    subtotal: string;
    discount: string;
    finalTotal: string;
    processing: string;
    pay: string;
    newReservation: string;
    loadingStripe: string;
    secure: string;
  };
  /** Página de retorno do Stripe (`CheckoutResultView`). */
  result: {
    loadingTitle: string;
    errorTitle: string;
    paidTitle: string;
    paidText: string;
    event: string;
    order: string;
    failedTitle: string;
    failedText: string;
    expiredTitle: string;
    expiredText: string;
    processingText: string;
    viewTickets: string;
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
    email: 'E-mail para receber os ingressos',
  },
  holders: {
    title: 'Titulares dos ingressos ({{count}})',
    label: 'Titular {{number}} · {{ticket}}',
    name: 'Nome do titular',
    email: 'E-mail do titular',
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
    expired: 'O tempo para pagar acabou. Escolha os ingressos de novo.',
    loginRequired: 'Entre na sua conta Use Guide para reservar ou comprar ingressos.',
    emailNotVerified: 'Confirme seu e-mail para comprar ingressos.',
    selectSession: 'Selecione uma data do evento.',
    selectTicket: 'Selecione ao menos 1 ingresso.',
    buyerRequired: 'Preencha o nome e o e-mail do comprador.',
    createFailed: 'Não foi possível reservar os ingressos. Tente de novo.',
    awaitingStripe: 'Pagamento enviado. Aguardando a confirmação.',
    orderStatusFailed: 'Não foi possível verificar o status do pedido.',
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
    order: 'Pedido #{{id}} · {{event}}',
    qrAlt: 'QR Code do ingresso {{id}}',
    defaultType: 'Ingresso',
    ticketId: 'Ingresso #{{id}} · QR {{version}}',
    buyMore: 'Comprar mais ingressos',
  },
  payment: {
    reservation: 'Reserva #{{id}}',
    total: 'Total: {{amount}}',
    expired: 'O tempo para pagar acabou',
    remaining: 'Ingressos reservados por {{time}}',
    subtotal: 'Subtotal',
    discount: 'Desconto',
    finalTotal: 'Total',
    processing: 'Confirmando o pagamento e emitindo seus ingressos…',
    pay: 'Pagar {{amount}}',
    newReservation: 'Nova reserva',
    loadingStripe: 'Carregando o pagamento…',
    secure: 'Pagamento seguro pelo Stripe',
  },
  result: {
    loadingTitle: 'Verificando o pagamento…',
    errorTitle: 'Não foi possível verificar o pedido',
    paidTitle: 'Pagamento confirmado',
    paidText: 'Seus ingressos estão no menu, em Ingressos.',
    event: 'Evento',
    order: 'Pedido',
    failedTitle: 'Pagamento não aprovado',
    failedText:
      'O banco ou a operadora recusou o pagamento. Escolha os ingressos de novo e tente com outro meio de pagamento.',
    expiredTitle: 'O tempo para pagar acabou',
    expiredText: 'A reserva terminou. Escolha os ingressos de novo.',
    processingText:
      'Assim que o pagamento for confirmado, seus ingressos aparecem no menu, em Ingressos.',
    viewTickets: 'Ver ingressos',
  },
};
