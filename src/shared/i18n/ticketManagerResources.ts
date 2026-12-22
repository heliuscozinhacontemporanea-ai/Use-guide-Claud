/** Painel de ingressos do evento, visto pelo admin (abas, vendas, pedidos e reembolsos). pt-BR é a fonte. */
export interface TicketManagerTranslation {
  tabsLabel: string;
  tabs: {
    lots: string;
    sales: string;
    attendees: string;
    checkin: string;
    refunds: string;
    finance: string;
  };
  sales: {
    empty: string;
    gross: string;
    discounts: string;
    platformFee: string;
    paymentFee: string;
    refunds: string;
    net: string;
    paidTickets: string;
    freeTickets: string;
    checkIns: string;
    paidOrders: string;
  };
  orders: {
    empty: string;
    ref: string;
    status: {
      pending_payment: string;
      payment_processing: string;
      paid: string;
      payment_failed: string;
      expired: string;
      canceled: string;
      refund_pending: string;
      partially_refunded: string;
      refunded: string;
      disputed: string;
    };
  };
  refunds: {
    empty: string;
    status: {
      requested: string;
      pending_provider: string;
      approved: string;
      failed: string;
      rejected: string;
    };
  };
}

export const ticketManagerPtBR: TicketManagerTranslation = {
  tabsLabel: 'Seções do evento',
  tabs: {
    lots: 'Ingressos ({{total}})',
    sales: 'Vendas',
    attendees: 'Pedidos ({{total}})',
    checkin: 'Check-in ({{total}})',
    refunds: 'Reembolsos ({{total}})',
    finance: 'Financeiro',
  },
  sales: {
    empty: 'Ainda não há vendas nesta data.',
    gross: 'Receita bruta',
    discounts: 'Descontos',
    platformFee: 'Comissão do Use Guide',
    paymentFee: 'Tarifas do Stripe',
    refunds: 'Reembolsos',
    net: 'Receita líquida',
    paidTickets: 'Ingressos pagos',
    freeTickets: 'Inscrições gratuitas',
    checkIns: 'Check-ins feitos',
    paidOrders: 'Pedidos confirmados',
  },
  orders: {
    empty: 'Nenhum pedido neste evento ainda.',
    ref: 'Pedido #{{id}}',
    status: {
      pending_payment: 'Aguardando pagamento',
      payment_processing: 'Pagamento em processamento',
      paid: 'Pago',
      payment_failed: 'Pagamento recusado',
      expired: 'Expirado',
      canceled: 'Cancelado',
      refund_pending: 'Reembolso em andamento',
      partially_refunded: 'Reembolso parcial',
      refunded: 'Reembolsado',
      disputed: 'Em disputa',
    },
  },
  refunds: {
    empty: 'Nenhum reembolso neste evento.',
    status: {
      requested: 'Reembolso pedido',
      pending_provider: 'Reembolso em processamento',
      approved: 'Reembolso concluído',
      failed: 'Falha no reembolso',
      rejected: 'Reembolso recusado',
    },
  },
};
