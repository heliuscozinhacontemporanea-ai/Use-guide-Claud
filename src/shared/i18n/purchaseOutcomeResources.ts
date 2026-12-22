interface OutcomeCopy {
  item: string;
  order: string;
  confirmedText: string;
  confirmedAction: string;
  declinedText: string;
  expiredText: string;
  expiredAction: string;
  lateRefundText: string;
  lateRefundAction: string;
  payTitle: string;
  hold: string;
}

/** Em que ponto está o pagamento de uma compra (D52), para ingressos e reservas. pt-BR é a fonte. */
export interface PurchaseOutcomeTranslation {
  confirming: { title: string; text: string };
  slow: { title: string; text: string; action: string };
  confirmedTitle: string;
  declinedTitle: string;
  declinedAction: string;
  expiredTitle: string;
  lateRefundTitle: string;
  loadErrorTitle: string;
  loadErrorText: string;
  payErrorTitle: string;
  payErrorText: string;
  total: string;
  payTotal: string;
  pay: string;
  payLoading: string;
  close: string;
  signIn: { title: string; text: string };
  tickets: OutcomeCopy;
  booking: OutcomeCopy;
}

export const purchaseOutcomePtBR: PurchaseOutcomeTranslation = {
  confirming: {
    title: 'Confirmando o pagamento…',
    text: 'Costuma levar alguns segundos. Esta página se atualiza sozinha.',
  },
  slow: {
    title: 'O pagamento ainda não foi confirmado',
    text: 'O banco está demorando para responder. Você pode sair desta página: avisaremos quando o pagamento for confirmado.',
    action: 'Ver minhas compras',
  },
  confirmedTitle: 'Pagamento confirmado',
  declinedTitle: 'Pagamento não aprovado',
  declinedAction: 'Tentar de novo',
  expiredTitle: 'O tempo para pagar acabou',
  lateRefundTitle: 'O pagamento chegou depois do prazo',
  loadErrorTitle: 'Não foi possível verificar o pagamento',
  loadErrorText: 'Confira sua internet e tente de novo.',
  payErrorTitle: 'Não foi possível abrir o pagamento',
  payErrorText: 'Tente de novo em alguns instantes.',
  total: 'Total',
  payTotal: 'Total: {{amount}}',
  pay: 'Pagar {{amount}}',
  payLoading: 'Carregando o pagamento…',
  close: 'Fechar',
  signIn: {
    title: 'Entre para ver seu pagamento',
    text: 'Use a mesma conta da compra.',
  },
  tickets: {
    item: 'Evento',
    order: 'Pedido',
    confirmedText: 'Seus ingressos estão no menu, em Ingressos.',
    confirmedAction: 'Ver ingressos',
    declinedText:
      'O banco recusou o pagamento e nada foi cobrado. Seus ingressos ficam guardados até {{time}}.',
    expiredText: 'Nada foi cobrado, e os ingressos voltaram para a venda.',
    expiredAction: 'Escolher ingressos de novo',
    lateRefundText:
      'Os ingressos já tinham sido vendidos. A devolução de {{amount}} foi pedida e volta pelo mesmo meio de pagamento.',
    lateRefundAction: 'Ver o evento',
    payTitle: 'Concluir pagamento do pedido #{{id}}',
    hold: 'Seus ingressos ficam guardados até {{time}}.',
  },
  booking: {
    item: 'Reserva',
    order: 'Código',
    confirmedText: 'Sua reserva está no menu, em Minhas reservas.',
    confirmedAction: 'Ver minhas reservas',
    declinedText:
      'O banco recusou o pagamento e nada foi cobrado. Sua vaga fica guardada até {{time}}.',
    expiredText: 'Nada foi cobrado, e a vaga voltou para a venda.',
    expiredAction: 'Reservar de novo',
    lateRefundText:
      'A vaga já tinha sido vendida. A devolução de {{amount}} foi pedida e volta pelo mesmo meio de pagamento.',
    lateRefundAction: 'Ver o anúncio',
    payTitle: 'Concluir pagamento da reserva #{{id}}',
    hold: 'Sua vaga fica guardada até {{time}}.',
  },
};
