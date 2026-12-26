/** Textos dos e-mails (D56), no idioma de quem recebe. pt-BR é a fonte. */
export interface EmailTexts {
  code: string;
  placeTime: string;
  rows: {
    when: string;
    newDate: string;
    where: string;
    tickets_one: string;
    tickets_other: string;
    withPromo: string;
    line: string;
    discount: string;
    serviceFee: string;
    transactionFee: string;
    totalPix: string;
    totalCard: string;
    total: string;
    free: string;
    canceledAt: string;
    refund: string;
    refundTo: string;
    refundTime: string;
  };
  confirmed: {
    subject: string;
    heading: string;
    actionTickets: string;
    actionBooking: string;
    cancellation: string;
    full: string;
    withoutFee: string;
    feeUntil: string;
    feeKept: string;
    partial: string;
    thenPartial: string;
    none: string;
    rules: string;
    soldBy: string;
    seller: string;
    qrOnlyInApp: string;
    codeOnlyInApp: string;
  };
  canceled: {
    subject: string;
    subjectNoRefund: string;
    heading: string;
    headingPartial: string;
    dateCanceled: string;
    noRefund: string;
    action: string;
    toPix: string;
    toCard: string;
    toOther: string;
    timePix: string;
    timeCard: string;
    timeOther: string;
  };
  rescheduled: {
    subject: string;
    heading: string;
    tickets: string;
    booking: string;
    refundUntil: string;
    action: string;
  };
  refused: {
    subject: string;
    heading: string;
    text: string;
    keySafety: string;
    action: string;
  };
  signIn: {
    subject: string;
    heading: string;
    validity: string;
    notYou: string;
  };
  help: string;
  cnpj: string;
}

export const EMAIL_TEXTS_PT_BR: EmailTexts = {
  code: 'Número da compra: {{code}}',
  placeTime: '{{date}} (hora de {{city}})',
  rows: {
    when: 'Quando',
    newDate: 'Nova data',
    where: 'Onde',
    tickets_one: '{{count}} ingresso',
    tickets_other: '{{count}} ingressos',
    withPromo: '{{item}} (cupom {{promo}})',
    line: '{{count}} × {{label}}',
    discount: 'Cupom {{promo}}',
    serviceFee: 'Taxa de serviço',
    transactionFee: 'Taxa de transação',
    totalPix: 'Total pago no Pix',
    totalCard: 'Total pago no cartão',
    total: 'Total pago',
    free: 'Grátis',
    canceledAt: 'Cancelada em',
    refund: 'Valor devolvido',
    refundTo: 'Volta para',
    refundTime: 'Prazo',
  },
  confirmed: {
    subject: 'Compra confirmada: {{title}}',
    heading: 'Sua compra está confirmada',
    actionTickets: 'Abrir meus ingressos',
    actionBooking: 'Abrir minha reserva',
    cancellation: 'Cancelamento:',
    full: 'tudo de volta até {{time}}.',
    withoutFee: 'o valor dos ingressos de volta até {{time}}.',
    feeUntil: 'As taxas voltam só até {{time}}.',
    feeKept: 'As taxas não voltam.',
    partial: '{{percent}}% de volta até {{time}}.',
    thenPartial: 'Depois, {{percent}}% até {{time}}.',
    none: 'o valor desta compra não volta.',
    rules: 'Ver regras',
    soldBy: 'Vendido por',
    seller: '{{name}}, CNPJ {{cnpj}}',
    qrOnlyInApp: 'O QR Code fica só no app: não o envie a ninguém.',
    codeOnlyInApp: 'O código de segurança fica só no app: não o envie a ninguém.',
  },
  canceled: {
    subject: 'Reembolso a caminho: {{title}}',
    subjectNoRefund: 'Compra cancelada: {{title}}',
    heading: 'Sua compra foi cancelada',
    headingPartial: 'Parte da sua compra foi cancelada',
    dateCanceled: 'Esta data foi cancelada. Você recebe tudo de volta.',
    noRefund: 'Pela política desta compra, não há valor a devolver.',
    action: 'Ver a compra',
    toPix: 'Pix da mesma conta',
    toCard: 'Cartão usado na compra',
    toOther: 'Mesmo meio de pagamento',
    timePix: 'Costuma cair em alguns minutos',
    timeCard: 'Aparece na fatura em 5 a 10 dias úteis',
    timeOther: 'Em até 10 dias úteis',
  },
  rescheduled: {
    subject: 'Nova data: {{title}}',
    heading: 'A data mudou',
    tickets: 'Seus ingressos já valem para a nova data.',
    booking: 'Sua reserva já vale para a nova data.',
    refundUntil: 'Não pode ir? Cancele até {{time}} e receba tudo de volta.',
    action: 'Ver a compra',
  },
  refused: {
    subject: 'O banco recusou a sua devolução: {{title}}',
    heading: 'Informe uma chave Pix para receber',
    text: 'O banco recusou a devolução de {{amount}}. Informe uma chave Pix no app, e nós enviamos o valor.',
    keySafety: 'A chave é informada só no app. Nunca a pedimos por e-mail, telefone ou mensagem.',
    action: 'Informar a chave Pix',
  },
  signIn: {
    subject: '{{code}} é o seu código do Use Guide',
    heading: 'Seu código para entrar',
    validity: 'Vale por 10 minutos e uma vez só. Digite no aparelho em que você pediu.',
    notYou: 'Não pediu? Ignore este e-mail: sem o código, ninguém entra na sua conta.',
  },
  help: 'Ajuda: {{email}}',
  cnpj: 'CNPJ {{number}}',
};
