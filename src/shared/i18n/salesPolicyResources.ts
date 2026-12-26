/** Textos das políticas de cancelamento e da taxa de serviço (D14). pt-BR é a fonte. */
interface PolicyText {
  title: string;
  description: string;
}

export interface SalesPolicyTranslation {
  named: string;
  policies: {
    event: Record<'flexible' | 'moderate' | 'strict' | 'none', PolicyText>;
    booking: Record<'flexible' | 'moderate' | 'strict' | 'none', PolicyText>;
    transfer: Record<'transfer_flexible' | 'transfer_standard', PolicyText>;
  };
  policyLegend: string;
  lockedHint: string;
  withdrawal: string;
  withdrawalNoFee: string;
  noShow: string;
  /** Quem paga a taxa de serviço e quanto sobra para quem vende (D57). */
  serviceFee: {
    legend: string;
    passToBuyer: PolicyText;
    absorb: PolicyText;
    /** Na linha da lista: "Flexível · taxa paga por você". */
    summary: { pass_to_buyer: string; absorb: string };
    note: { tickets: string; services: string };
    tooLow: string;
  };
  net: {
    title: { ticket: string; entry: string; person: string; group: string; vehicle: string };
    price: string;
    line: string;
    feeByBuyer: string;
    feeByPartner: string;
    buyerPays: { pix: string; card: string };
  };
  /** Campo do que o lote ou a oferta oferece, que vira o "Detalhes" do anúncio. */
  details: {
    lotLabel: string;
    offerLabel: string;
    placeholder: string;
    hint: string;
    counter: string;
    translation: string;
    untranslated: string;
  };
}

export const salesPolicyPtBR: SalesPolicyTranslation = {
  named: '{{policy}}:',
  policies: {
    event: {
      flexible: { title: 'Flexível', description: 'Reembolso integral até 24 h antes do início.' },
      moderate: {
        title: 'Moderada',
        description: 'Reembolso integral até 7 dias antes do início.',
      },
      strict: { title: 'Rígida', description: 'Reembolso integral até 30 dias antes do início.' },
      none: {
        title: 'Sem reembolso',
        description: 'Sem reembolso fora do direito de arrependimento.',
      },
    },
    booking: {
      flexible: { title: 'Flexível', description: 'Reembolso integral até 24 h antes do início.' },
      moderate: {
        title: 'Moderada',
        description: 'Reembolso integral até 5 dias antes do início; 50% até 24 h antes.',
      },
      strict: { title: 'Rígida', description: 'Reembolso de 50% até 7 dias antes do início.' },
      none: {
        title: 'Sem reembolso',
        description: 'Sem reembolso fora do direito de arrependimento.',
      },
    },
    transfer: {
      transfer_flexible: {
        title: 'Translado flexível',
        description: 'Reembolso integral até 24 h antes da saída.',
      },
      transfer_standard: {
        title: 'Translado padrão',
        description: 'Reembolso de 95% até 24 h antes da saída.',
      },
    },
  },
  policyLegend: 'Política de cancelamento',
  lockedHint: 'Depois de publicar, só é possível trocar por uma política mais flexível.',
  withdrawal:
    'Direito de arrependimento: reembolso integral, inclusive as taxas, se cancelar em até 7 dias da compra e até 48 h antes do início.',
  withdrawalNoFee:
    'Direito de arrependimento: reembolso integral se cancelar em até 7 dias da compra e até 48 h antes do início.',
  noShow: 'Quem não comparece não tem reembolso.',
  serviceFee: {
    legend: 'Quem paga a taxa de serviço',
    passToBuyer: {
      title: 'O comprador',
      description: 'A taxa soma ao preço. Você recebe o preço inteiro.',
    },
    absorb: {
      title: 'Você',
      description: 'O preço fica menor para o comprador, e a taxa sai do que você recebe.',
    },
    summary: { pass_to_buyer: 'taxa paga pelo comprador', absorb: 'taxa paga por você' },
    note: {
      tickets:
        '{{unit}} por ingresso de até {{upTo}}, ou {{percent}} a partir de {{from}}. A taxa de transação (Pix ou cartão) é sempre do comprador.',
      services:
        '{{unit}} por pessoa, grupo ou veículo de até {{upTo}}, ou {{percent}} a partir de {{from}}. A taxa de transação (Pix ou cartão) é sempre do comprador.',
    },
    tooLow: 'O preço precisa ser de {{amount}} ou mais',
  },
  net: {
    title: {
      ticket: 'Você recebe por ingresso',
      entry: 'Você recebe por entrada',
      person: 'Você recebe por pessoa',
      group: 'Você recebe por grupo',
      vehicle: 'Você recebe por veículo',
    },
    price: 'Preço',
    line: '{{label}}: {{amount}}',
    feeByBuyer: 'Taxa, paga pelo comprador',
    feeByPartner: 'Taxa, paga por você',
    buyerPays: { pix: 'O comprador paga no Pix', card: 'O comprador paga no cartão' },
  },
  details: {
    lotLabel: 'O que este lote oferece (opcional)',
    offerLabel: 'O que a oferta inclui (opcional)',
    placeholder: 'Ex.: o que está incluído, os lugares do caminho, o que levar',
    hint: 'Aparece em Detalhes, no anúncio, e fica guardado na compra.',
    counter: '{{count}} de {{max}}',
    translation:
      'Você está vendo a tradução. Se mudar e salvar, este texto passa a ser o original e os outros idiomas são traduzidos de novo.',
    untranslated:
      'Este é o texto original, ainda sem tradução. Se mudar, escreva em português: o que você salvar passa a ser o original.',
  },
};
