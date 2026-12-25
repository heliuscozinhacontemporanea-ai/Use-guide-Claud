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
  totals: {
    tickets: string;
    line: string;
    discount: string;
    promo: string;
    serviceFee: string;
    total: string;
  };
  cancel: {
    full: string;
    withoutFee: string;
    feeUntil: string;
    feeKept: string;
    partialOnly: string;
    thenPartial: string;
    none: string;
  };
  seller: string;
  cnpj: string;
  or: string;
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
  totals: {
    tickets: 'Ingressos',
    line: '{{count}} × {{label}}',
    discount: 'Cupom',
    promo: 'Cupom {{code}}',
    serviceFee: 'Taxa de serviço',
    total: 'Total',
  },
  cancel: {
    full: '<b>Cancele até {{time}}</b> e receba tudo de volta',
    withoutFee: '<b>Cancele até {{time}}</b> e receba o valor dos ingressos de volta',
    feeUntil: 'A taxa de serviço volta só até {{time}}.',
    feeKept: 'A taxa de serviço não volta.',
    partialOnly: '<b>Cancele até {{time}}</b> e receba {{percent}}% de volta',
    thenPartial: 'Depois, {{percent}}% até {{time}}.',
    none: 'Se você cancelar esta compra, o valor não volta.',
  },
  seller: 'Vendido por <b>{{name}}</b>',
  cnpj: 'CNPJ {{number}}',
  or: 'ou',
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
