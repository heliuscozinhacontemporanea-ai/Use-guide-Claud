/** Textos do extrato e das dívidas do parceiro (D14, D16). pt-BR é a fonte. */
export interface ReceivablesTranslation {
  tabs: { label: string; accounts: string; statement: string; debts: string };
  blockedBanner: string;
  notice: { open: string };
  statement: {
    title: string;
    hint: string;
    filterLabel: string;
    allAccounts: string;
    loading: string;
    empty: string;
    loadMore: string;
    fallbackTicket: string;
    fallbackBooking: string;
    /** Linha da venda, pelo que foi vendido e pelo meio de pagamento (`any`: ainda não informado). */
    sale: {
      ticket: {
        card_one: string;
        card_other: string;
        pix_one: string;
        pix_other: string;
        any_one: string;
        any_other: string;
      };
      booking: { card: string; pix: string; any: string };
    };
    serviceEnd: string;
    when: string;
    situation: string;
    gross: string;
    buyerFees: string;
    refunded: string;
    platformFee: string;
    offset: string;
    toReceive: string;
    received: string;
    releaseOn: string;
    releasedOn: string;
    pixCode: string;
    /** Situação na linha do extrato, em poucas palavras. */
    short: {
      expected: string;
      pending: string;
      claim: string;
      dispute: string;
      service_proof: string;
      refund: string;
      pix_key: string;
      pix_on_way: string;
      paid_by_pix: string;
      released: string;
      fully_refunded: string;
      dispute_lost: string;
    };
    status: {
      expected: string;
      pending: string;
      claim: string;
      dispute: string;
      service_proof: string;
      refund: string;
      pix_key: string;
      pix_on_way: string;
      paid_by_pix: string;
      released: string;
      fully_refunded: string;
      dispute_lost: string;
    };
  };
  debts: {
    title: string;
    hint: string;
    loading: string;
    empty: string;
    reason: {
      cancellation_penalty: string;
      dispute_lost: string;
      post_release_refund: string;
    };
    status: {
      open: string;
      overdue: string;
      suspended: string;
      paid: string;
      waived: string;
      rejected: string;
    };
    amount: string;
    remaining: string;
    dueOn: string;
    overdueExplain: string;
    pay: string;
    declare: string;
  };
  payDialog: {
    title: string;
    description: string;
    loading: string;
    submit: string;
    sent: string;
  };
  forceMajeure: {
    title: string;
    description: string;
    reasonLabel: string;
    reasonHint: string;
    proofLabel: string;
    proofHint: string;
    proofPick: string;
    submit: string;
    sending: string;
    sent: string;
    reasonTooShort: string;
    proofRequired: string;
  };
  errors: Record<
    | 'NOT_FOUND'
    | 'DEBT_ALREADY_SETTLED'
    | 'DEBT_SUSPENDED'
    | 'FORCE_MAJEURE_ALREADY_DECLARED'
    | 'FORCE_MAJEURE_TOO_LATE'
    | 'FORCE_MAJEURE_NOT_ALLOWED'
    | 'INVALID_PROOF_FILE'
    | 'IMAGE_TOO_LARGE'
    | 'INVALID_DOCUMENT_FILE'
    | 'UNAVAILABLE',
    string
  >;
}

export const receivablesPtBR: ReceivablesTranslation = {
  tabs: {
    label: 'Seções de recebimentos',
    accounts: 'Contas',
    statement: 'Extrato',
    debts: 'Dívidas',
  },
  notice: { open: 'Configurar recebimentos' },
  blockedBanner:
    'Vendas pausadas: um CNPJ seu tem dívida vencida. Pague em Dívidas para voltar a vender; enquanto isso, os repasses pendentes quitam a dívida.',
  statement: {
    title: 'Extrato por venda',
    hint: 'O repasse sai 48 h depois do serviço, se não houver reclamação. Em venda no cartão, o dinheiro só fica disponível 30 dias depois da compra; no Pix, 2 dias úteis. Vale a data que vier depois.',
    filterLabel: 'CNPJ',
    allAccounts: 'Todos os CNPJs',
    loading: 'Carregando extrato…',
    empty: 'Nenhuma venda ainda.',
    loadMore: 'Carregar mais',
    fallbackTicket: 'Ingressos',
    fallbackBooking: 'Reserva',
    sale: {
      ticket: {
        card_one: '{{count}} ingresso no cartão · evento em {{date}}',
        card_other: '{{count}} ingressos no cartão · evento em {{date}}',
        pix_one: '{{count}} ingresso no Pix · evento em {{date}}',
        pix_other: '{{count}} ingressos no Pix · evento em {{date}}',
        any_one: '{{count}} ingresso · evento em {{date}}',
        any_other: '{{count}} ingressos · evento em {{date}}',
      },
      booking: {
        card: 'Reserva no cartão · serviço em {{date}}',
        pix: 'Reserva no Pix · serviço em {{date}}',
        any: 'Reserva · serviço em {{date}}',
      },
    },
    serviceEnd: 'Fim do serviço',
    when: 'Quando cai',
    situation: 'Situação',
    gross: 'Venda',
    buyerFees: 'Taxas (pagas pelo comprador)',
    refunded: 'Reembolsado',
    platformFee: 'Taxa de serviço, paga por você',
    offset: 'Descontado de dívidas',
    toReceive: 'A receber',
    received: 'Repassado',
    releaseOn: 'Previsão',
    releasedOn: 'Repassado em',
    pixCode: 'Código do Pix',
    short: {
      expected: 'Previsão: {{date}}',
      pending: 'Aguardando liberação',
      claim: 'Em reclamação',
      dispute: 'Contestada',
      service_proof: 'Falta confirmar o serviço',
      refund: 'Em reembolso',
      pix_key: 'Falta a sua chave Pix',
      pix_on_way: 'Pix a caminho',
      paid_by_pix: 'Pago por Pix',
      released: 'Repassado',
      fully_refunded: 'Reembolsada',
      dispute_lost: 'Contestação perdida',
    },
    status: {
      expected: 'Dentro do prazo',
      pending: 'Aguardando liberação',
      claim: 'Retido: reclamação em análise',
      dispute: 'Retido: contestação no banco',
      service_proof: 'Retido: aguardando o check-in ou a confirmação do comprador',
      refund: 'Retido: reembolso ao comprador em andamento',
      pix_key: 'Vai por Pix: falta a sua chave',
      pix_on_way: 'Vai por Pix: a caminho',
      paid_by_pix: 'Pago por Pix',
      released: 'Repassado',
      fully_refunded: 'Reembolsado ao comprador',
      dispute_lost: 'Contestação perdida',
    },
  },
  debts: {
    title: 'Dívidas com a plataforma',
    hint: 'Pague no cartão ou Pix em até 24 h. Depois disso, a dívida é descontada dos repasses e as vendas do CNPJ ficam pausadas até quitar.',
    loading: 'Carregando dívidas…',
    empty: 'Nenhuma dívida. Tudo em dia.',
    reason: {
      cancellation_penalty: 'Multa de cancelamento (20% do vendido)',
      dispute_lost: 'Contestação perdida sem prova de uso',
      post_release_refund: 'Reembolso depois do repasse',
    },
    status: {
      open: 'Em aberto',
      overdue: 'Vencida',
      suspended: 'Força maior em análise',
      paid: 'Paga',
      waived: 'Perdoada',
      rejected: 'Força maior recusada',
    },
    amount: 'Valor',
    remaining: 'Falta pagar',
    dueOn: 'Vence em {{date}}',
    overdueExplain: 'Vencida: as vendas deste CNPJ estão pausadas.',
    pay: 'Pagar',
    declare: 'Declarar força maior',
  },
  payDialog: {
    title: 'Pagar dívida',
    description: 'Cartão ou Pix. A dívida é quitada assim que o pagamento for confirmado.',
    loading: 'Preparando o pagamento…',
    submit: 'Pagar {{amount}}',
    sent: 'Pagamento enviado. A dívida é quitada assim que o Stripe confirmar.',
  },
  forceMajeure: {
    title: 'Declarar força maior',
    description:
      'Use quando o cancelamento foi causado por algo fora do seu controle (ex.: vento acima do limite, interdição pelas autoridades). Até a análise, a multa fica suspensa. Aprovada, a multa é perdoada; recusada, volta a valer com 24 h para pagar.',
    reasonLabel: 'O que aconteceu',
    reasonHint: 'De 10 a 500 caracteres. Só a equipe da plataforma lê.',
    proofLabel: 'Prova',
    proofHint: 'PDF ou foto (JPEG, PNG ou WebP), até 6 MB. Fica numa pasta privada.',
    proofPick: 'Escolher arquivo',
    submit: 'Enviar para análise',
    sending: 'Enviando…',
    sent: 'Recebemos sua declaração. A multa fica suspensa até a análise.',
    reasonTooShort: 'Descreva o que aconteceu em pelo menos 10 caracteres.',
    proofRequired: 'Anexe uma prova.',
  },
  errors: {
    NOT_FOUND: 'Dívida não encontrada.',
    DEBT_ALREADY_SETTLED: 'Esta dívida já foi quitada.',
    DEBT_SUSPENDED: 'Esta multa está suspensa enquanto a força maior é analisada.',
    FORCE_MAJEURE_ALREADY_DECLARED: 'A força maior desta multa já foi declarada.',
    FORCE_MAJEURE_TOO_LATE: 'A força maior precisa ser declarada antes do vencimento da multa.',
    FORCE_MAJEURE_NOT_ALLOWED: 'Força maior vale só para a multa de cancelamento.',
    INVALID_PROOF_FILE: 'Arquivo de prova inválido. Envie de novo.',
    IMAGE_TOO_LARGE: 'Arquivo acima de 6 MB.',
    INVALID_DOCUMENT_FILE: 'Envie um PDF ou uma foto JPEG, PNG ou WebP.',
    UNAVAILABLE: 'Não foi possível concluir agora. Tente de novo.',
  },
};
