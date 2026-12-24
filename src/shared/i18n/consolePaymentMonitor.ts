/** Textos de Financeiro e de Sistema no console (D56). Parte de `consoleResources.ts`, chave `paymentMonitor`. */
export const consolePaymentMonitorPtBR = {
  checks: {
    title: 'Conferência com o Stripe',
    payments_one: '{{total}} pagamento',
    payments_other: '{{total}} pagamentos',
    corrected_one: '{{total}} corrigido',
    corrected_other: '{{total}} corrigidos',
    cases_one: '{{total}} caso',
    cases_other: '{{total}} casos',
    toSee_one: '{{total}} para ver',
    toSee_other: '{{total}} para ver',
    allGood: 'tudo certo',
    notToday: 'A de hoje ainda não terminou. Roda todo dia às 6h10 de Brasília.',
    today: 'Hoje',
    checkedLabel: 'Conferidos',
    correctedLabel: 'Corrigidos sozinhos',
    correctedHint: 'pagos sem confirmação no app',
    forTeam: 'Para a equipe',
    becameCase: 'virou caso',
    lastDays: 'Últimos dias',
    noDays: 'As conferências dos últimos dias aparecem aqui.',
  },
  found: {
    refund_outside_app: {
      title: 'Reembolso feito fora do app',
      text: 'alguém devolveu pelo painel do Stripe',
    },
    payment_unmatched: {
      title: 'Pagamento sem compra',
      text: 'o valor precisa voltar ao comprador',
    },
  },
  watch: {
    silentTitle: 'O Stripe não avisa o app há {{time}}.',
    silentBody: 'O app está buscando os pagamentos direto no Stripe.',
    failingTitle: 'O app falha ao receber os avisos do Stripe há {{time}}.',
    failingBody: 'O app tenta de novo a cada 5 minutos.',
    waiting_one: '{{count}} compra paga ainda não confirmou.',
    waiting_other: '{{count}} compras pagas ainda não confirmaram.',
    noneWaiting: 'Nenhuma compra paga está esperando.',
    good: 'Nenhum aviso do Stripe está faltando. Conferido {{when}}.',
    staleTitle: 'A vigia dos avisos não roda há {{time}}.',
    neverTitle: 'A vigia dos avisos ainda não rodou.',
    staleBody:
      'Os números abaixo podem estar velhos. Confira a função watchStripeEvents nas Cloud Functions.',
    events: 'Avisos do Stripe',
    last: 'Último recebido',
    failures: 'Falhas na última hora',
    waitingLabel: 'Compras esperando',
    recovered: 'Confirmadas pela busca',
    inDay: '{{total}} em 24 h',
    todo: 'O que fazer',
    case: 'Caso aberto',
    caseHint: 'Termina sozinho quando os avisos voltarem',
  },
  procedure: {
    page: 'Procedimento',
    title: 'Avisos do Stripe parados',
    hint: 'Procedimento em 4 passos',
    intro:
      'Enquanto os avisos não voltam, o app busca os pagamentos no Stripe a cada 5 minutos. Nenhuma compra paga se perde.',
    steps: {
      endpoint: {
        title: 'Abra o endereço dos avisos no Stripe',
        text: 'Em Desenvolvedores, Webhooks. Se o endereço do app estiver desativado, ative de novo.',
      },
      error: {
        title: 'Leia o erro da última entrega',
        text: '400: o segredo do endereço mudou. 500: o app recebeu e falhou. Sem resposta ou 404: o app está fora do ar ou o endereço está errado.',
      },
      fix: {
        title: 'Corrija a causa',
        text: 'Segredo trocado: grave o novo em STRIPE_WEBHOOK_SECRET, no Secret Manager, e reinicie o Cloud Run. Falha do app: procure o erro nos registros do Cloud Run.',
      },
      resend: {
        title: 'Reenvie um aviso e confira aqui',
        text: 'No Stripe, reenvie a última entrega. Em até 5 minutos, o alerta e o caso terminam sozinhos.',
      },
    },
  },
};

export type ConsolePaymentMonitorTranslation = typeof consolePaymentMonitorPtBR;
