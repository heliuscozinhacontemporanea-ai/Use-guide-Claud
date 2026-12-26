interface PerMethod {
  pix: string;
  card: string;
}

/** Escolher, dizer quem vai e pagar (D56), igual para ingressos e reservas. pt-BR é a fonte. */
export interface CheckoutTranslation {
  detailsTitle: string;
  payTitle: string;
  resultTitle: string;
  continue: string;
  units: {
    ticket_one: string;
    ticket_other: string;
    person_one: string;
    person_other: string;
    group_one: string;
    group_other: string;
    vehicle_one: string;
    vehicle_other: string;
  };
  /** O que o lote ou a oferta oferece, escrito por quem vende e traduzido pelo app (D57). */
  details: {
    show: string;
    hide: string;
    label: string;
    lotTitle: string;
    offerTitle: string;
    translated: string;
    untranslated: string;
    seeOriginal: string;
    seeTranslation: string;
  };
  /** Preço completo em cada forma de pagar (D57); `<s>` é a parte menor, ao lado do valor. */
  price: {
    main: PerMethod;
    plain: PerMethod;
    fees: string;
    counted: PerMethod;
    loading: string;
    unavailable: string;
  };
  totals: {
    line: string;
    discount: string;
    promo: string;
    serviceFee: string;
    transactionFee: PerMethod;
    total: string;
    or: PerMethod;
  };
  method: {
    legend: string;
    pix: { title: string; description_one: string; description_other: string };
    card: { title: string; description: string };
    wallet: { title: string; description: string };
  };
  foreignCard: { title: string; text: string; other: string };
  totalChanged: { title: string; text: string };
  declined: {
    generic: string;
    funds: string;
    expired: string;
    details: string;
    limit: string;
    authentication: string;
    pixUnavailable: string;
    notStarted: string;
  };
  cancel: {
    full: string;
    withoutFee: { ticket: string; booking: string };
    feeUntil: string;
    feeKept: string;
    partialOnly: string;
    thenPartial: string;
    none: string;
  };
  seller: string;
  cnpj: string;
  hold: { tickets: string; booking: string; secure: string };
  promo: {
    open: string;
    field: string;
    apply: string;
    checking: string;
    remove: string;
    removeLabel: string;
    percentTickets: string;
    percentBooking: string;
    failed: string;
    errors: {
      PROMO_INVALID: string;
      PROMO_NOT_STARTED: string;
      PROMO_EXPIRED: string;
      PROMO_EXHAUSTED: string;
      PROMO_ALREADY_USED: string;
      PROMO_NOT_FOR_CHOICE: string;
    };
  };
}

export const checkoutPtBR: CheckoutTranslation = {
  detailsTitle: 'Seus dados',
  payTitle: 'Pagar',
  resultTitle: 'Pagamento',
  continue: 'Continuar',
  units: {
    ticket_one: '{{count}} ingresso',
    ticket_other: '{{count}} ingressos',
    person_one: '{{count}} pessoa',
    person_other: '{{count}} pessoas',
    group_one: '{{count}} grupo',
    group_other: '{{count}} grupos',
    vehicle_one: '{{count}} veículo',
    vehicle_other: '{{count}} veículos',
  },
  details: {
    show: 'Detalhes',
    hide: 'Menos detalhes',
    label: '{{action}}: {{name}}',
    lotTitle: 'O que o lote {{name}} oferece',
    offerTitle: 'O que está incluído',
    translated: 'Traduzido automaticamente pelo Google',
    untranslated: 'Texto original, ainda sem tradução',
    seeOriginal: 'Ver original',
    seeTranslation: 'Ver tradução',
  },
  price: {
    main: { pix: '{{amount}} <s>no Pix</s>', card: '{{amount}} <s>no cartão</s>' },
    plain: { pix: '{{amount}} no Pix', card: '{{amount}} no cartão' },
    fees: 'inclui {{amount}} de taxas',
    counted: { pix: '{{units}} no Pix', card: '{{units}} no cartão' },
    loading: 'Carregando o preço…',
    unavailable: 'Não foi possível carregar o preço.',
  },
  totals: {
    line: '{{count}} × {{label}}',
    discount: 'Cupom',
    promo: 'Cupom {{code}}',
    serviceFee: 'Taxa de serviço',
    transactionFee: { pix: 'Taxa de transação no Pix', card: 'Taxa de transação no cartão' },
    total: 'Total',
    or: { pix: 'ou {{amount}} no Pix', card: 'ou {{amount}} no cartão' },
  },
  method: {
    legend: 'Como pagar',
    pix: {
      title: 'Pix',
      description_one: 'O código vale por {{count}} minuto',
      description_other: 'O código vale por {{count}} minutos',
    },
    card: { title: 'Cartão', description: 'Crédito, à vista' },
    wallet: { title: 'Apple Pay ou Google Pay', description: 'Com o cartão salvo no celular' },
  },
  foreignCard: {
    title: 'Cartão de fora do Brasil',
    text: 'A cobrança custa mais com este cartão. A taxa de transação passa de {{from}} para {{to}}.',
    other: 'Usar outro meio',
  },
  totalChanged: {
    title: 'O total mudou',
    text: 'Nada foi cobrado. O novo total é {{amount}}, com as taxas de agora.',
  },
  declined: {
    generic: 'O banco não aprovou o pagamento. Tente outro cartão ou pague com Pix.',
    funds:
      'O cartão está sem limite ou saldo para este valor. Tente outro cartão ou pague com Pix.',
    expired: 'Este cartão venceu. Use outro cartão ou pague com Pix.',
    details:
      'Os dados do cartão não conferem. Confira o número, a validade e o código de segurança.',
    limit: 'O cartão recusou por excesso de tentativas. Use outro cartão ou tente mais tarde.',
    authentication:
      'O banco não conseguiu confirmar que é você. Tente de novo ou use outro cartão.',
    pixUnavailable: 'O Pix não está disponível para esta compra. Pague com cartão.',
    notStarted: 'O pagamento precisa ser aberto de novo. Feche esta página e toque em Pagar.',
  },
  cancel: {
    full: '<b>Cancele até {{time}}</b> e receba tudo de volta',
    withoutFee: {
      ticket: '<b>Cancele até {{time}}</b> e receba o valor dos ingressos de volta',
      booking: '<b>Cancele até {{time}}</b> e receba o valor da reserva de volta',
    },
    feeUntil: 'As taxas voltam só até {{time}}.',
    feeKept: 'As taxas não voltam.',
    partialOnly: '<b>Cancele até {{time}}</b> e receba {{percent}}% de volta',
    thenPartial: 'Depois, {{percent}}% até {{time}}.',
    none: 'Se você cancelar esta compra, o valor não volta.',
  },
  seller: 'Vendido por <b>{{name}}</b>',
  cnpj: 'CNPJ {{number}}',
  hold: {
    tickets: 'Ingressos guardados por {{time}}',
    booking: 'Vagas guardadas por {{time}}',
    secure: 'Pagamento seguro pelo Stripe',
  },
  promo: {
    open: 'Tenho um cupom',
    field: 'Cupom',
    apply: 'Aplicar',
    checking: 'Conferindo o cupom…',
    remove: 'Tirar',
    removeLabel: 'Tirar o cupom {{code}}',
    percentTickets: '{{percent}}% nos ingressos',
    percentBooking: '{{percent}}% na reserva',
    failed: 'Não foi possível conferir o cupom. Tente de novo.',
    errors: {
      PROMO_INVALID: 'Cupom inválido. Confira o código.',
      PROMO_NOT_STARTED: 'Este cupom ainda não está valendo.',
      PROMO_EXPIRED: 'Este cupom já encerrou.',
      PROMO_EXHAUSTED: 'Este cupom esgotou.',
      PROMO_ALREADY_USED: 'Você já usou este cupom.',
      PROMO_NOT_FOR_CHOICE: 'Este cupom não dá desconto no que você escolheu.',
    },
  },
};
