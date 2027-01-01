/** Textos do atendimento no app (D54): "Pedir ajuda", causa encontrada, conversa e devolução. pt-BR é a fonte. */
interface CauseText {
  title: string;
  text: string;
}

export interface SupportCasesTranslation {
  menuTitle: string;
  menuHint: string;
  askHelp: string;
  helpTitle: string;
  whatHappened: string;
  ofPurchase: string;
  loading: string;
  loadError: string;
  empty: string;
  topics: {
    ticket_missing: string;
    payment: string;
    refund: string;
    partner_problem: string;
    partner_problem_event: string;
    payout: string;
    other: string;
    app_failure: string;
    dispute: string;
    deposit_refused: string;
    payout_refused: string;
  };
  choose: { title: string; another: string };
  searching: string;
  searchError: string;
  otherPerson: string;
  transfer: string;
  viewTicket: string;
  contact: string;
  write: { label: string; hint: string; claimHint: string; send: string; sending: string };
  progress: { received: string; answered: string; resolved: string };
  conversation: {
    loading: string;
    loadError: string;
    aboutPurchase: string;
    aboutTicket: string;
    aboutAccount: string;
    you: string;
    team: string;
    teamPerson: string;
    received: string;
    disputeStart: string;
    disputeReceived: string;
    depositStart: string;
    payoutStart: string;
    field: string;
    send: string;
    reopens: string;
    closed: string;
  };
  giveBack: {
    title: string;
    text: string;
    action: string;
    confirmTitle: string;
    confirmText: string;
    confirm: string;
  };
  causes: {
    ticket_with_you: CauseText;
    ticket_link_pending: CauseText;
    ticket_link_expired: CauseText;
    ticket_transfer_closed: CauseText;
    ticket_transfer_not_allowed: CauseText;
    ticket_with_other: CauseText;
    ticket_with_other_hidden: CauseText;
    ticket_used: CauseText;
    data_mismatch: CauseText;
    payment_confirming: CauseText;
    payment_declined: CauseText;
    payment_expired: CauseText;
    payment_late_refund: CauseText;
    payment_confirmed: CauseText;
    refund_none: CauseText;
    refund_pending: CauseText;
    refund_done: CauseText;
    refund_failed: CauseText;
    purchase_canceled: CauseText;
    deposit_refused: CauseText;
    payout_waiting: CauseText;
    payout_claim: CauseText;
    payout_dispute: CauseText;
    payout_proof: CauseText;
    payout_refund: CauseText;
    payout_account: CauseText;
    payout_blocked: CauseText;
    payout_delayed: CauseText;
    payout_ready: CauseText;
    payout_sent: CauseText;
    payout_refunded: CauseText;
  };
  errors: {
    CASE_NOT_FOUND: string;
    CASE_REOPEN_ENDED: string;
    CASE_RESOLVED: string;
    SUBJECT_NOT_FOUND: string;
    RETURN_NOT_ASKED: string;
    RETURN_TOO_LATE: string;
    RATE_LIMITED: string;
    failed: string;
  };
}

export const supportCasesPtBR: SupportCasesTranslation = {
  menuTitle: 'Seus atendimentos',
  menuHint: 'Pedidos de ajuda e respostas',
  askHelp: 'Pedir ajuda',
  helpTitle: 'Ajuda',
  whatHappened: 'O que aconteceu?',
  ofPurchase: 'Atendimentos desta compra',
  loading: 'Carregando atendimentos…',
  loadError: 'Não foi possível carregar os atendimentos.',
  empty: 'Nenhum atendimento por aqui. Para pedir ajuda, abra a compra e toque em "Pedir ajuda".',
  topics: {
    ticket_missing: 'Ingresso não aparece',
    payment: 'Pagamento ou cobrança',
    refund: 'Cancelamento ou reembolso',
    partner_problem: 'Problema com o parceiro',
    partner_problem_event: 'Problema com o organizador',
    payout: 'Repasse não chegou',
    other: 'Outro assunto',
    app_failure: 'Falha no app',
    dispute: 'Venda contestada no banco',
    deposit_refused: 'Depósito recusado pelo banco',
    payout_refused: 'Repasse parado',
  },
  choose: { title: 'Qual ingresso não aparece?', another: 'Escolher outro ingresso' },
  searching: 'Procurando a causa…',
  searchError: 'Não foi possível procurar a causa. Você pode falar com o atendimento.',
  otherPerson: 'A outra pessoa',
  transfer: 'Transferir ingresso {{position}}',
  viewTicket: 'Ver ingresso {{position}}',
  contact: 'Falar com o atendimento',
  write: {
    label: 'Conte o que aconteceu',
    hint: 'O número da compra já vai junto.',
    claimHint:
      'Já começou e não foi como combinado? Use "Relatar" na compra, até 48 h depois do fim: o valor fica retido até a decisão.',
    send: 'Enviar pedido',
    sending: 'Enviando…',
  },
  progress: { received: 'Recebido', answered: 'Respondido', resolved: 'Resolvido' },
  conversation: {
    loading: 'Carregando a conversa…',
    loadError: 'Não foi possível carregar a conversa.',
    aboutPurchase: 'Protocolo do atendimento, sobre a compra {{code}}',
    aboutTicket: 'Protocolo do atendimento, sobre o ingresso {{code}}',
    aboutAccount: 'Protocolo do atendimento, sobre a conta de recebimento',
    you: 'Você',
    team: 'Use Guide',
    teamPerson: '{{name}}, do Use Guide',
    received: 'Recebemos seu pedido. A resposta chega aqui, com um aviso no app.',
    disputeStart:
      'O comprador contestou esta venda no banco. Conte o que aconteceu: se ele usou, quando e quem o atendeu.',
    disputeReceived: 'Recebemos o que você contou. O resultado chega com um aviso no app.',
    depositStart:
      'O banco recusou o seu depósito. Corrija a conta bancária em Ganhos, Contas de recebimento. Se precisar de ajuda, escreva aqui.',
    payoutStart:
      'O Stripe não aceitou enviar o seu repasse. Veja o que falta completar em Ganhos, Contas de recebimento. Se precisar de ajuda, escreva aqui.',
    field: 'Escreva uma mensagem',
    send: 'Enviar mensagem',
    reopens: 'Resolvido. Se você escrever aqui até {{date}}, o atendimento reabre.',
    closed: 'Este atendimento terminou. Se precisar, peça ajuda de novo na compra.',
  },
  giveBack: {
    title: 'Pediram este ingresso de volta',
    text: 'Devolva ou conte como recebeu até {{date}}.',
    action: 'Devolver ingresso',
    confirmTitle: 'Devolver o ingresso?',
    confirmText: 'Ele sai da sua conta e volta para quem comprou.',
    confirm: 'Devolver',
  },
  causes: {
    ticket_with_you: {
      title: 'O ingresso {{position}} ainda está com você',
      text: 'O nome na compra não transfere o ingresso. {{name}} só vê o ingresso no app depois que você transferir pelo @ ou por um link. Dá para transferir até {{date}}.',
    },
    ticket_link_pending: {
      title: 'O link do ingresso {{position}} ainda vale',
      text: 'Falta a outra pessoa abrir o link e aceitar com a conta dela, até {{date}}.',
    },
    ticket_link_expired: {
      title: 'O link do ingresso {{position}} venceu',
      text: 'O link vale 30 minutos, e ninguém aceitou a tempo. Transfira pelo @ ou crie outro link.',
    },
    ticket_transfer_closed: {
      title: 'O prazo para transferir terminou',
      text: 'A entrada continua garantida: mostre você mesmo o QR Code do ingresso {{position}} na entrada.',
    },
    ticket_transfer_not_allowed: {
      title: 'Este evento não permite transferir',
      text: 'A entrada continua garantida: mostre você mesmo o QR Code do ingresso {{position}} na entrada.',
    },
    ticket_with_other: {
      title: 'O ingresso {{position}} está com @{{username}}',
      text: 'Se a pessoa não encontra o ingresso, ela pode ter entrado no app com outra conta. Foi para a pessoa errada? Fale com o atendimento: a equipe pede a devolução.',
    },
    ticket_with_other_hidden: {
      title: 'O ingresso {{position}} está com outra conta',
      text: 'Se a pessoa não encontra o ingresso, ela pode ter entrado no app com outra conta. Foi para a pessoa errada? Fale com o atendimento: a equipe pede a devolução.',
    },
    ticket_used: {
      title: 'O ingresso {{position}} já foi usado',
      text: 'A entrada foi registrada em {{date}}.',
    },
    data_mismatch: {
      title: 'Encontramos uma falha nossa',
      text: 'A compra está paga, mas falta um ingresso. Envie o pedido: a equipe corrige e, se não der tempo antes do evento, devolve o valor inteiro.',
    },
    payment_confirming: {
      title: 'O pagamento ainda está sendo confirmado',
      text: 'Assim que o banco responder, a compra aparece aqui e você recebe um aviso. Não precisa pagar de novo.',
    },
    payment_declined: {
      title: 'O pagamento não foi aprovado',
      text: 'Nada foi cobrado. Se a vaga ainda estiver guardada, dá para pagar de novo na própria compra.',
    },
    payment_expired: {
      title: 'O prazo para pagar terminou',
      text: 'A compra não foi concluída, e nada foi cobrado. Se ainda quiser ir, compre de novo.',
    },
    payment_late_refund: {
      title: 'O pagamento chegou depois do prazo',
      text: 'A vaga já não estava guardada. O valor de {{amount}} volta para você automaticamente.',
    },
    payment_confirmed: {
      title: 'O pagamento está confirmado',
      text: 'Foram {{amount}}, em {{date}}. Se há outra cobrança ou você não reconhece esta, fale com o atendimento.',
    },
    refund_none: {
      title: 'Esta compra continua valendo',
      text: 'Não há reembolso pedido. Se ainda der para cancelar, o botão fica na própria compra e mostra quanto volta.',
    },
    refund_pending: {
      title: 'O reembolso está a caminho',
      text: 'São {{amount}}, pedidos em {{date}}. Pix costuma voltar no mesmo dia; no cartão, depende do banco e pode aparecer na próxima fatura.',
    },
    refund_done: {
      title: 'O reembolso já saiu',
      text: 'Foram {{amount}}, em {{date}}. No cartão, o valor aparece na fatura conforme o banco.',
    },
    refund_failed: {
      title: 'O reembolso não foi concluído',
      text: 'O banco não aceitou a devolução de {{amount}}. Envie o pedido: a equipe tenta de novo ou combina outra forma.',
    },
    purchase_canceled: {
      title: 'Esta compra foi cancelada',
      text: 'O que você comprou deixou de valer e saiu do app. Se não foi você, fale com o atendimento.',
    },
    deposit_refused: {
      title: 'O banco recusou o seu depósito',
      text: '{{amount}} voltaram para a sua conta no Stripe. Corrija a conta bancária em Ganhos, Contas de recebimento.',
    },
    payout_waiting: {
      title: 'O repasse chega em {{date}}',
      text: 'São {{amount}}. O repasse sai 48 h depois do serviço, o prazo que o comprador tem para reclamar. Em venda no cartão, o dinheiro só fica disponível 30 dias depois da compra.',
    },
    payout_claim: {
      title: 'Há uma reclamação em análise',
      text: 'O repasse de {{amount}} espera a decisão, que sai em até 5 dias.',
    },
    payout_dispute: {
      title: 'O comprador contestou no banco',
      text: 'O repasse de {{amount}} depende da resposta do banco. Se a entrada foi registrada no app, o Use Guide contesta e arca com a perda.',
    },
    payout_proof: {
      title: 'Falta a prova do serviço',
      text: 'O repasse de {{amount}} espera o check-in ou a confirmação do comprador.',
    },
    payout_refund: {
      title: 'O reembolso ao comprador está em andamento',
      text: 'O repasse de {{amount}} segue, já com o desconto, quando o dinheiro chegar a ele.',
    },
    payout_account: {
      title: 'Sua conta de recebimento está incompleta',
      text: 'Complete os dados da conta em Ganhos para receber {{amount}}.',
    },
    payout_blocked: {
      title: 'O Stripe ainda não liberou sua conta',
      text: 'Não falta nada do seu lado. O envio de {{amount}} sai quando o Stripe liberar a conta.',
    },
    payout_delayed: {
      title: 'O repasse está atrasado',
      text: 'O Stripe não aceitou o envio de {{amount}}. A correção é nossa, e o app tenta de novo de hora em hora.',
    },
    payout_ready: {
      title: 'O repasse está liberado',
      text: 'O valor de {{amount}} segue no próximo envio.',
    },
    payout_sent: {
      title: 'O repasse já saiu',
      text: 'Foram {{amount}}, em {{date}}. O tempo até a sua conta depende do Stripe e do banco.',
    },
    payout_refunded: {
      title: 'Esta venda foi reembolsada',
      text: 'O valor voltou para o comprador, e não há repasse.',
    },
  },
  errors: {
    CASE_NOT_FOUND: 'Este atendimento não está na sua conta.',
    CASE_REOPEN_ENDED: 'Este atendimento terminou. Peça ajuda de novo para abrir outro.',
    CASE_RESOLVED: 'Este atendimento já terminou.',
    SUBJECT_NOT_FOUND: 'Esta compra não está na sua conta.',
    RETURN_NOT_ASKED: 'Este ingresso não espera mais devolução.',
    RETURN_TOO_LATE: 'O evento já começou, e o ingresso não pode mais voltar.',
    RATE_LIMITED: 'Muitas tentativas. Espere alguns minutos e tente de novo.',
    failed: 'Não foi possível enviar. Tente de novo.',
  },
};
