/** Reembolso que não chegou, para quem comprou (D56, telas r1 a r3). pt-BR é a fonte. */
export interface RefundRecoveryTranslation {
  title: string;
  inform: string;
  card: {
    needs_key: { title: string; text: string };
    key_again: { title: string; text: string };
    pix_on_way: { title: string; text: string };
    retrying: { title: string; text: string };
    delayed: { title: string; text: string };
    paid_by_pix: { title: string; text: string };
    refunded: { title: string; text: string };
    settled_by_dispute: { title: string; text: string };
  };
  row: { needs_key: string; in_progress: string; paid_by_pix: string };
  timeline: {
    source_ticket: string;
    source_booking: string;
    source_late_payment: string;
    source_claim: string;
    sent: string;
    refused: string;
    stuck: string;
    keyAgain: string;
    keyReceived: string;
    pixSent: string;
    code: string;
    accepted: string;
    settled: string;
  };
  sheet: {
    title: string;
    refundOf: string;
    kindLabel: string;
    kinds: { email: string; phone: string; random: string };
    hint: string;
    privacy: string;
    deadline: string;
    submit: string;
    sending: string;
    emailInvalid: string;
    phoneInvalid: string;
    randomInvalid: string;
    documentRefused: string;
  };
  errors: {
    PIX_KEY_INVALID: string;
    RECOVERY_NOT_FOUND: string;
    RECOVERY_WRONG_STEP: string;
    RATE_LIMITED: string;
    UNAVAILABLE: string;
  };
}

export const refundRecoveryPtBR: RefundRecoveryTranslation = {
  title: 'Reembolso',
  inform: 'Informar chave Pix',
  card: {
    needs_key: {
      title: 'O banco não aceitou o reembolso',
      text: 'Os {{amount}} voltaram para o Use Guide, provavelmente porque o cartão foi cancelado ou a conta, encerrada. Diga para onde enviar por Pix.',
    },
    key_again: {
      title: 'Precisamos de outra chave Pix',
      text: 'A chave informada não existe ou não está no seu nome. Informe outra para receber {{amount}}.',
    },
    pix_on_way: {
      title: 'Seu Pix está a caminho',
      text: 'Vamos enviar {{amount}} para {{key}} em até 2 dias úteis.',
    },
    retrying: {
      title: 'Enviamos o reembolso de novo',
      text: 'Os {{amount}} foram outra vez para o banco. O resultado aparece aqui.',
    },
    delayed: {
      title: 'O reembolso está demorando',
      text: 'Os {{amount}} ainda não saíram. A equipe já está cuidando disso, e você não precisa fazer nada.',
    },
    paid_by_pix: { title: 'Reembolso pago por Pix', text: '{{amount}} enviados para {{key}}.' },
    refunded: {
      title: 'O reembolso saiu',
      text: 'O banco aceitou a devolução de {{amount}} para o meio de pagamento da compra.',
    },
    settled_by_dispute: {
      title: 'O banco já devolveu o valor',
      text: 'Você recebeu {{amount}} pela contestação desta compra. Não há mais reembolso a enviar.',
    },
  },
  row: {
    needs_key: 'Informe a chave Pix para receber',
    in_progress: 'Reembolso em andamento',
    paid_by_pix: 'Reembolsado por Pix',
  },
  timeline: {
    source_ticket: 'Compra cancelada',
    source_booking: 'Compra cancelada',
    source_late_payment: 'Pagamento recebido fora do prazo',
    source_claim: 'Problema relatado aceito',
    sent: 'Reembolso enviado ao banco',
    refused: 'Recusado pelo banco',
    stuck: 'O reembolso não saiu',
    keyAgain: 'Pedimos outra chave Pix',
    keyReceived: 'Chave Pix recebida',
    pixSent: 'Pix enviado',
    code: 'Código {{code}}',
    accepted: 'Reembolso aceito pelo banco',
    settled: 'Valor devolvido pelo banco',
  },
  sheet: {
    title: 'Receber por Pix',
    refundOf: 'Reembolso de {{title}}',
    kindLabel: 'Tipo da chave',
    kinds: { email: 'E-mail', phone: 'Telefone', random: 'Chave aleatória' },
    hint: 'A conta precisa estar no seu nome. Não aceitamos CPF como chave, para guardar o mínimo de dados seus.',
    privacy: 'Só quem faz o pagamento vê a chave. Ela é apagada 30 dias depois do envio.',
    deadline: 'O Pix sai em até 2 dias úteis.',
    submit: 'Enviar chave',
    sending: 'Enviando…',
    emailInvalid: 'Confira o e-mail.',
    phoneInvalid: 'Confira o telefone, com DDD.',
    randomInvalid: 'Confira a chave. Ela tem 32 letras e números, com traços.',
    documentRefused: 'Não aceitamos CPF nem CNPJ. Use e-mail, telefone ou chave aleatória.',
  },
  errors: {
    PIX_KEY_INVALID: 'Confira a chave Pix.',
    RECOVERY_NOT_FOUND: 'Reembolso não encontrado.',
    RECOVERY_WRONG_STEP: 'Este reembolso já está em outro passo. Feche para ver como ele está.',
    RATE_LIMITED: 'Muitas tentativas. Tente de novo daqui a pouco.',
    UNAVAILABLE: 'Não foi possível enviar agora. Tente de novo.',
  },
};
