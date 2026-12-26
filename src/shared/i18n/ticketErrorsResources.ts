/**
 * Recusas de ingressos (compra, lotes, entrada, carteira e reembolso), pelo `code` estável do servidor
 * (AGENTS.md §12.5). pt-BR é a fonte.
 */
export const ticketErrorsPtBR = {
  SERVICE_UNAVAILABLE: 'O serviço está indisponível agora. Tente de novo em alguns minutos.',
  PAYMENT_DISPUTED: 'Esta compra foi contestada no banco. O reembolso depende da resposta dele.',
  TERMS_NOT_ACCEPTED: 'Aceite os termos para continuar.',
  EVENT_DATE_NOT_ON_SALE: 'Esta data não está à venda. Escolha outra.',
  SALES_NOT_STARTED: 'As vendas desta data ainda não começaram.',
  SALES_ENDED: 'As vendas desta data já terminaram.',
  LOT_NOT_FOUND: 'Este tipo de ingresso não existe mais. Atualize a página.',
  LOT_NOT_ON_SALE: 'Este ingresso não está à venda agora. Escolha outro.',
  PAYMENT_ALREADY_STARTED:
    'O pagamento da compra anterior já foi feito ou está em análise no banco. Confira em Compras antes de comprar de novo.',
  LOT_SOLD_OUT: 'Este ingresso esgotou. Escolha outro.',
  LOT_QUANTITY_OUT_OF_RANGE:
    'A quantidade está fora do limite por pedido deste ingresso. Mude a quantidade.',
  NOT_ENOUGH_TICKETS: 'Não há ingressos suficientes para esta quantidade. Escolha menos ingressos.',
  TICKET_LIMIT_REACHED:
    'A quantidade passa do limite por pessoa nesta data, contando os ingressos que você já tem e os que esperam pagamento em Compras.',
  ORDER_EXPIRED: 'O tempo para pagar acabou. Escolha os ingressos de novo.',
  LATE_PAYMENT_REJECTED: 'O pagamento chegou depois do prazo e será devolvido.',
  PAYMENT_MISMATCH: 'Este pagamento não é deste pedido e será devolvido.',
  ORDER_CANCELED: 'Este pedido foi cancelado. Faça um novo pedido.',
  ORGANIZER_NOT_SELLING: 'Este organizador não está vendendo ingressos agora.',
  ORGANIZER_NOT_VERIFIED: 'Este organizador ainda não está liberado para vender ingressos.',
  USE_GUIDE_EVENT_NOT_SOLD: 'Evento do Use Guide não vende ingresso pelo app.',
  LOT_ABOVE_CAPACITY:
    'A quantidade do lote passa da capacidade da data. Diminua a quantidade ou aumente a capacidade.',
  LOT_BELOW_SOLD: 'A quantidade não pode ser menor que os ingressos já vendidos ou reservados.',
  CONTACT_IN_TEXT: 'Tire telefone, e-mail, links, @ e chave Pix do texto: o contato é pelo app.',
  ABSORB_PRICE_TOO_LOW:
    'Um dos preços é baixo demais para você pagar a taxa de serviço. Aumente o preço ou deixe a taxa com o comprador.',
  LOT_PRICE_LOCKED: 'Este lote já tem vendas, e o preço não muda mais. Crie um novo lote.',
  LOT_SALES_PERIOD_INVALID: 'O fim das vendas precisa ser depois do início.',
  TICKET_NOT_FOUND: 'Nenhum ingresso encontrado para este QR Code.',
  TICKET_WRONG_DATE: 'Este ingresso é de outra data do evento.',
  TICKET_ALREADY_CHECKED_IN: 'Este ingresso já entrou.',
  TICKET_NOT_VALID: 'Este ingresso não vale mais: foi cancelado, reembolsado ou transferido.',
  TICKET_DISPUTED:
    'A compra deste ingresso foi contestada no banco. A entrada fica suspensa até a decisão.',
  QR_INVALID: 'QR Code inválido ou vencido. Peça para a pessoa abrir o ingresso de novo no app.',
  QR_REPLACED: 'Este QR Code foi substituído. Peça o QR Code atual do ingresso.',
  CHECK_IN_CODE_WRONG: 'Código incorreto. Confira e digite de novo.',
  CHECK_IN_CODE_CLOSED: 'A entrada por código desta data não está aberta agora.',
  CHECK_IN_CODE_LOCKED: 'Muitos códigos errados. Leia o QR Code ou tente de novo em 15 minutos.',
  OFFLINE_LIST_SALES_OPEN:
    'A lista sem internet fica disponível depois do fim das vendas pelo app.',
  OFFLINE_LIST_TOO_EARLY:
    'A lista sem internet pode ser preparada a partir de 24 horas antes do início.',
  OFFLINE_LIST_ENDED: 'A entrada desta data já terminou.',
  OFFLINE_LIST_NOT_FOUND:
    'A lista sem internet deste aparelho não vale mais. Toque em Atualizar lista.',
  OFFLINE_LIST_INACTIVE:
    'A lista sem internet deste aparelho não vale mais. Toque em Atualizar lista.',
  TICKET_QR_UNAVAILABLE:
    'Este ingresso não tem mais QR Code: já foi usado, cancelado ou transferido.',
  QR_ALREADY_SWAPPED:
    'O QR Code deste ingresso já foi trocado uma vez e não pode ser trocado de novo.',
  COURTESY_NOT_TRANSFERABLE: 'Cortesia pessoal: não pode ser transferida.',
  TRANSFER_TICKET_NOT_VALID: 'Só é possível transferir um ingresso que ainda não foi usado.',
  TRANSFER_NOT_ALLOWED: 'Este evento não permite transferir ingressos.',
  TRANSFER_EVENT_CLOSED:
    'Esta data terminou ou foi cancelada: o ingresso não pode mais ser transferido.',
  TRANSFER_TOO_LATE: 'O prazo para transferir este ingresso terminou.',
  TRANSFER_NOT_RECEIVED: 'Este ingresso não veio de outra pessoa: não há para quem devolver.',
  REFUND_NOT_IN_POLICY: 'Pela política deste evento, o cancelamento agora não tem reembolso.',
  REFUND_ORDER_NOT_PAID: 'Só um pedido pago pode ser reembolsado.',
  REFUND_WHOLE_ORDER_ONLY: 'O reembolso vale para o pedido inteiro, não para um ingresso só.',
  REFUND_ALREADY_REQUESTED: 'O reembolso já foi pedido ou concluído.',
  REFUND_TICKET_USED: 'Um ingresso deste pedido já foi usado e não pode ser reembolsado.',
  REFUND_AMOUNT_UNAVAILABLE:
    'Não foi possível calcular o reembolso. Fale com o Suporte, em Configurações.',
};

export type TicketErrorsTranslation = Record<keyof typeof ticketErrorsPtBR, string>;
