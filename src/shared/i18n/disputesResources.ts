type BySale = { ticket_order: string; booking: string };

/** Compra contestada no banco (D56): `purchase` para quem comprou (d1), `sale` para quem vendeu (t2). pt-BR é a fonte. */
export interface DisputesTranslation {
  purchase: {
    row: string;
    openTitle: string;
    open: { card: BySale; pix: BySale };
    mistake: string;
    returnedTitle: string;
    returnedText: string;
  };
  sale: {
    title: string;
    see: string;
    loading: string;
    loadError: string;
    missing: string;
    units: {
      ticket_order_one: string;
      ticket_order_other: string;
      booking_one: string;
      booking_other: string;
    };
    card: { open: string; deciding: string; won: string; covered: string; lost: string };
    reason: {
      fraudulent: string;
      duplicate: string;
      product_not_received: string;
      product_unacceptable: string;
      credit_not_processed: string;
      general: string;
    };
    payoutWaits: string;
    payoutDone: string;
    returned: string;
    decidingWaits: string;
    decidingPaid: string;
    wonText: string;
    coveredText: string;
    lostPayout: string;
    lostDebt: string;
    proof: {
      entered: string;
      used: string;
      yes: string;
      yesDetail: string;
      no: string;
      noPayout: string;
      noDebt: string;
      noDeciding: string;
    };
    deadline: {
      defense: string;
      defenseOver: string;
      decided: string;
      decidedOver: string;
      pixDecided: string;
      pixDecidedOver: string;
    };
    tell: string;
    seeConversation: string;
  };
}

export const disputesPtBR: DisputesTranslation = {
  purchase: {
    row: 'Devolvido pelo banco',
    openTitle: 'Compra em disputa',
    open: {
      card: {
        ticket_order:
          'Você ou o titular do cartão contestou esta compra no banco. Os ingressos ficam suspensos até a decisão, que costuma levar até 3 meses.',
        booking:
          'Você ou o titular do cartão contestou esta compra no banco. A reserva fica suspensa até a decisão, que costuma levar até 3 meses.',
      },
      pix: {
        ticket_order:
          'Você ou o titular da conta contestou este Pix no banco. Os ingressos ficam suspensos até a decisão.',
        booking:
          'Você ou o titular da conta contestou este Pix no banco. A reserva fica suspensa até a decisão.',
      },
    },
    mistake: 'Foi engano? Peça ao banco para retirar a contestação.',
    returnedTitle: 'O banco devolveu o valor',
    returnedText: 'O banco devolveu {{amount}} em {{date}}, e a compra foi encerrada.',
  },
  sale: {
    title: 'Venda',
    see: 'Ver contestação',
    loading: 'Carregando a venda…',
    loadError: 'Não foi possível carregar a venda.',
    missing: 'Não encontramos uma contestação para esta venda. Veja o Extrato, em Ganhos.',
    units: {
      ticket_order_one: '{{count}} ingresso · {{amount}}',
      ticket_order_other: '{{count}} ingressos · {{amount}}',
      booking_one: '{{count}} pessoa · {{amount}}',
      booking_other: '{{count}} pessoas · {{amount}}',
    },
    card: {
      open: 'Contestada no banco',
      deciding: 'O banco deu razão ao comprador',
      won: 'O banco decidiu a seu favor',
      covered: 'O Use Guide cobriu esta venda',
      lost: 'Contestação perdida',
    },
    reason: {
      fraudulent: 'O comprador disse ao banco que não reconhece a compra.',
      duplicate: 'O comprador disse ao banco que foi cobrado duas vezes.',
      product_not_received: 'O comprador disse ao banco que não recebeu o que comprou.',
      product_unacceptable: 'O comprador disse ao banco que não foi como o anunciado.',
      credit_not_processed: 'O comprador disse ao banco que falta um reembolso.',
      general: 'O comprador contestou esta compra no banco.',
    },
    payoutWaits: 'O repasse de {{amount}} espera a decisão.',
    payoutDone: 'O repasse de {{amount}} já foi feito, e a decisão pode mudar isso.',
    returned: 'O banco devolveu {{amount}} ao comprador.',
    decidingWaits: 'Falta decidir se os {{amount}} saem do seu repasse.',
    decidingPaid: 'Falta decidir se os {{amount}} que você já recebeu viram uma dívida.',
    wonText: 'A contestação acabou. Veja esta venda no Extrato, em Ganhos.',
    coveredText:
      'O banco devolveu o valor ao comprador, e os {{amount}} do seu repasse continuam seus.',
    lostPayout:
      'O banco devolveu o valor ao comprador. Sem prova de uso, os {{amount}} saíram do seu repasse.',
    lostDebt:
      'O banco devolveu o valor ao comprador. Sem prova de uso, os {{amount}} que você já tinha recebido viraram uma dívida. Veja em Dívidas, em Ganhos.',
    proof: {
      entered: 'A entrada foi registrada?',
      used: 'O uso foi registrado?',
      yes: 'Sim, em {{date}}',
      yesDetail: 'Com esta prova, o valor é seu mesmo se o banco der razão ao comprador.',
      no: 'Não',
      noPayout: 'Sem esta prova, o valor sai do seu repasse se o banco der razão ao comprador.',
      noDebt: 'Sem esta prova, o valor vira uma dívida se o banco der razão ao comprador.',
      noDeciding: 'Se você tem outra prova de que o comprador usou, conte na conversa.',
    },
    deadline: {
      defense: 'O Use Guide cuida da defesa. Se souber de algo que ajude, conte até {{date}}.',
      defenseOver: 'O Use Guide cuida da defesa. O prazo para você contar algo acabou em {{date}}.',
      decided: 'Conte o que aconteceu até {{date}}. Depois, a equipe decide.',
      decidedOver: 'O prazo para contar o que aconteceu acabou em {{date}}. A equipe vai decidir.',
      pixDecided:
        'No Pix, o banco decide sem ouvir a defesa. Conte o que aconteceu até {{date}}. Depois, a equipe decide.',
      pixDecidedOver:
        'O prazo para contar o que aconteceu acabou em {{date}}. A equipe vai decidir.',
    },
    tell: 'Contar o que aconteceu',
    seeConversation: 'Ver a conversa',
  },
};
