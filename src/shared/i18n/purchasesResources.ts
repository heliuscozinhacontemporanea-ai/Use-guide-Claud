interface ResumeTexts {
  soldOut: string;
  tooFew: string;
  others: string;
}

/** Textos de Perfil › Compras e pagamentos: o histórico de tudo que a pessoa comprou. pt-BR é a fonte. */
/** O que volta em cada prazo: tudo, só o preço, ou uma parte. */
interface CancellationTexts {
  all: string;
  tickets: string;
  booking: string;
  part: string;
}

export interface PurchasesTranslation {
  /** Linha da lista do Perfil (D37). */
  menuItem: string;
  title: string;
  tabsLabel: string;
  tabs: { done: string; pending: string; pendingCount: string; canceled: string };
  empty: { done: string; pending: string; canceled: string };
  loading: string;
  service: { event: string; tour: string; private_entry: string; rental: string; transfer: string };
  status: {
    paid: string;
    partiallyRefunded: string;
    awaitingPayment: string;
    awaitingPaymentNoTime: string;
    processing: string;
    disputed: string;
    noShow: string;
    refunded: string;
    refundedAmount: string;
    notCompleted: string;
    canceledByPartner: string;
  };
  pay: string;
  /** Compra que ficou pela metade (D56). */
  resume: {
    expired: string;
    checking: string;
    continue: string;
    /** `goneTitle`: a vaga acabou entre escolher e reservar. */
    booking: ResumeTexts & { goneTitle: string };
    tickets: ResumeTexts;
  };
  /** Número da compra (§9.6): sozinho na linha, com o botão de copiar. */
  number: { label: string; copy: string; copied: string; copyFailed: string };
  receipt: {
    title: string;
    boughtAt: string;
    tickets_one: string;
    tickets_other: string;
    participants_one: string;
    participants_other: string;
    discount: string;
    serviceFee: string;
    transactionFee: string;
    total: string;
    refund: string;
    finalAmount: string;
    policy: string;
    ticketsTitle: string;
    ticketRow: string;
    transferredTickets_one: string;
    transferredTickets_other: string;
    viewBooking: string;
    cancel: string;
    cancelEndedTickets: string;
    cancelEndedBooking: string;
  };
  /** "Se você cancelar": `first` é o prazo que vale agora, e `next`, cada um dos seguintes. */
  cancellation: { title: string; first: CancellationTexts; next: CancellationTexts };
  confirm: {
    title: string;
    refundLabel: string;
    withdrawal: string;
    withdrawalWithFee: string;
    reschedule: string;
    rescheduleWithFee: string;
    policy: string;
    policyKeepsFee: string;
    note: string;
    confirm: string;
    keep: string;
  };
  feedback: { canceled: string };
}

export const purchasesPtBR: PurchasesTranslation = {
  menuItem: 'Compras e pagamentos',
  title: 'Compras',
  tabsLabel: 'Compras',
  tabs: {
    done: 'Finalizadas',
    pending: 'Pendentes',
    pendingCount: 'Pendentes ({{count}})',
    canceled: 'Canceladas',
  },
  empty: {
    done: 'Nenhuma compra finalizada.',
    pending: 'Nenhuma compra esperando pagamento.',
    canceled: 'Nenhuma compra cancelada.',
  },
  loading: 'Carregando suas compras…',
  service: {
    event: 'Evento em {{date}}',
    tour: 'Passeio em {{date}}',
    private_entry: 'Entrada em {{date}}',
    rental: 'Aluguel em {{date}}',
    transfer: 'Translado em {{date}}',
  },
  status: {
    paid: 'Pago',
    partiallyRefunded: 'Pago · reembolso parcial',
    awaitingPayment: 'Aguardando pagamento · até {{time}}',
    awaitingPaymentNoTime: 'Aguardando pagamento',
    processing: 'Pagamento em confirmação',
    disputed: 'Em disputa',
    noShow: 'Não compareceu',
    refunded: 'Reembolsado',
    refundedAmount: 'Reembolsado {{amount}}',
    notCompleted: 'Pagamento não concluído',
    canceledByPartner: 'Cancelado pelo estabelecimento',
  },
  pay: 'Pagar',
  resume: {
    expired: 'O tempo para pagar acabou e nada foi cobrado.',
    checking: 'Conferindo se ainda há lugar…',
    continue: 'Continuar a compra',
    booking: {
      soldOut: 'Este horário esgotou.',
      tooFew: 'Este horário não tem mais lugar para todos.',
      others: 'Ver outros horários',
      goneTitle: 'Escolha outro horário',
    },
    tickets: {
      soldOut: 'Estes ingressos esgotaram.',
      tooFew: 'Não há mais ingressos para todos.',
      others: 'Ver outros ingressos',
    },
  },
  number: {
    label: 'Número da compra',
    copy: 'Copiar número {{number}}',
    copied: 'Número copiado',
    copyFailed: 'Não foi possível copiar',
  },
  receipt: {
    title: 'Compra',
    boughtAt: 'Comprada em {{date}}',
    tickets_one: '{{count}} ingresso',
    tickets_other: '{{count}} ingressos',
    participants_one: '{{count}} participante',
    participants_other: '{{count}} participantes',
    discount: 'Desconto',
    serviceFee: 'Taxa de serviço',
    transactionFee: 'Taxa de transação',
    total: 'Total pago',
    refund: 'Reembolso',
    finalAmount: 'Valor final',
    policy: 'Política de cancelamento: {{title}}. {{description}}',
    ticketsTitle: 'Ingressos',
    ticketRow: 'Ingresso {{number}} · {{name}}',
    transferredTickets_one: '{{count}} ingresso está com outra pessoa.',
    transferredTickets_other: '{{count}} ingressos estão com outras pessoas.',
    viewBooking: 'Ver reserva',
    cancel: 'Cancelar compra',
    cancelEndedTickets:
      'O prazo para cancelar com reembolso terminou. Seus ingressos continuam valendo.',
    cancelEndedBooking:
      'O prazo para cancelar com reembolso terminou. Sua reserva continua valendo.',
  },
  cancellation: {
    title: 'Se você cancelar',
    first: {
      all: 'Até {{time}}, volta tudo: {{amount}}.',
      tickets: 'Até {{time}}, volta o valor dos ingressos: {{amount}}.',
      booking: 'Até {{time}}, volta o valor da reserva: {{amount}}.',
      part: 'Até {{time}}, voltam {{percent}}%: {{amount}}.',
    },
    next: {
      all: 'Depois, e até {{time}}, volta tudo: {{amount}}.',
      tickets: 'Depois, e até {{time}}, volta o valor dos ingressos: {{amount}}.',
      booking: 'Depois, e até {{time}}, volta o valor da reserva: {{amount}}.',
      part: 'Depois, e até {{time}}, voltam {{percent}}%: {{amount}}.',
    },
  },
  confirm: {
    title: 'Cancelar compra?',
    refundLabel: 'Reembolso',
    withdrawal: 'Você está no prazo de arrependimento e recebe tudo de volta. Vale até {{date}}.',
    withdrawalWithFee:
      'Você está no prazo de arrependimento: recebe tudo de volta, inclusive as taxas. Vale até {{date}}.',
    reschedule: 'A data mudou e você recebe tudo de volta. Vale até {{date}}.',
    rescheduleWithFee:
      'A data mudou: você recebe tudo de volta, inclusive as taxas. Vale até {{date}}.',
    policy: 'Pela política {{policy}}, você recebe {{percent}}% do valor. Vale até {{date}}.',
    policyKeepsFee:
      'Pela política {{policy}}, você recebe {{percent}}% do preço. As taxas não voltam. Vale até {{date}}.',
    note: 'O valor volta para o mesmo meio de pagamento.',
    confirm: 'Cancelar compra',
    keep: 'Manter compra',
  },
  feedback: {
    canceled: 'Compra cancelada. O reembolso volta para o mesmo meio de pagamento.',
  },
};
