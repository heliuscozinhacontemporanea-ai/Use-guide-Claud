/** Textos de cada tipo de aviso (D25). Variantes `Generic` quando o nome não veio; plural pelo i18next. */
export type NotificationTypeTexts = Record<string, Record<string, string>>;

export const notifyTypesPtBR: NotificationTypeTexts = {
  terms_updated_partner: {
    title: 'Os termos do parceiro mudaram',
    body: 'As mudanças passam a valer 15 dias depois deste aviso. Toque para ler e aceitar a versão nova.',
  },
  terms_updated_buyer: {
    title: 'Os termos de uso mudaram',
    body: 'As mudanças passam a valer 15 dias depois deste aviso. Toque para ler.',
  },
  gate_staff_invited: {
    title: 'Convite para a portaria',
    body: '{{business}} convidou você para liberar as entradas de {{event}}.',
    bodyGeneric: 'Você recebeu um convite para a portaria de um evento.',
  },
  promoter_invited: {
    title: 'Convite para divulgar',
    body: '{{business}} quer que você divulgue {{event}}. Veja quanto você ganha.',
    bodyGeneric: 'Você recebeu um convite para divulgar um evento.',
  },
  promoter_accepted: {
    title: 'Divulgador aceitou',
    body: '{{username}} aceitou divulgar {{event}}.',
    bodyGeneric: 'Um divulgador aceitou o seu convite.',
  },
  promoter_declined: {
    title: 'Convite recusado',
    body: '{{username}} recusou divulgar {{event}}.',
    bodyGeneric: 'Um convite para divulgar foi recusado.',
  },
  courtesy_received: {
    title: 'Você ganhou um ingresso',
    body: '{{business}} convidou você para {{event}}. O ingresso está na sua carteira.',
    bodyGeneric: 'Uma cortesia está na sua carteira.',
  },
  courtesy_canceled: {
    title: 'Cortesia cancelada',
    body: 'A cortesia para {{event}} foi cancelada pelo organizador.',
    bodyGeneric: 'Uma cortesia sua foi cancelada pelo organizador.',
  },
  courtesy_link_accepted: {
    title: 'Convite aceito',
    body: '{{username}} recebeu a cortesia do seu link de convite.',
    bodyGeneric: 'A cortesia do seu link de convite foi recebida.',
  },
  ticket_received: {
    title: 'Você recebeu um ingresso',
    body: 'Um ingresso para {{event}} está na sua carteira.',
    bodyGeneric: 'Um ingresso novo está na sua carteira.',
  },
  ticket_returned: {
    title: 'Ingresso devolvido',
    body: 'O ingresso para {{event}} voltou para a sua carteira.',
    bodyGeneric: 'Um ingresso voltou para a sua carteira.',
  },
  ticket_return_requested: {
    title: 'Pediram um ingresso de volta',
    body: 'Quem comprou o ingresso para {{event}} diz que ele foi enviado para a pessoa errada. Devolva ou responda até {{due}}.',
    bodyGeneric:
      'Quem comprou um ingresso que você recebeu pede de volta. Devolva ou responda até {{due}}.',
  },
  ticket_returned_by_team: {
    title: 'O ingresso saiu da sua conta',
    body: 'O ingresso para {{event}} voltou para quem comprou. Toque para ver o atendimento.',
    bodyGeneric: 'Um ingresso voltou para quem comprou. Toque para ver o atendimento.',
  },
  case_reply: {
    title: 'O atendimento respondeu',
    body: 'Você tem uma resposta sobre {{event}}. Toque para ler.',
    bodyGeneric: 'Você tem uma resposta do atendimento. Toque para ler.',
  },
  purchase_refunded_app_failure: {
    title: 'Devolvemos o valor inteiro',
    body: 'Tivemos uma falha com {{event}} e cancelamos a compra. {{amount}} voltam para você, com as taxas.',
    bodyGeneric:
      'Tivemos uma falha e cancelamos a compra. {{amount}} voltam para você, com as taxas.',
  },
  sale_refunded_app_failure: {
    title: 'Venda cancelada por falha do app',
    body: 'Uma compra de {{event}} foi reembolsada por falha nossa. Você não paga multa, e a vaga voltou à venda.',
    bodyGeneric:
      'Uma venda foi reembolsada por falha nossa. Você não paga multa, e a vaga voltou à venda.',
  },
  purchase_canceled_by_team: {
    title: 'Compra cancelada e valor devolvido',
    body: 'A equipe do Use Guide devolveu {{amount}} e cancelou a compra de {{event}}.',
    bodyGeneric: 'A equipe do Use Guide devolveu {{amount}} e cancelou uma compra sua.',
  },
  sale_canceled_by_team: {
    title: 'Venda cancelada e valor devolvido',
    body: 'A equipe do Use Guide cancelou uma compra de {{event}} e devolveu o valor ao comprador. Você não paga multa, e a vaga voltou à venda.',
    bodyGeneric:
      'A equipe do Use Guide cancelou uma venda e devolveu o valor ao comprador. Você não paga multa, e a vaga voltou à venda.',
  },
  ticket_link_accepted: {
    title: 'Ingresso entregue',
    body: '{{username}} recebeu o ingresso que você enviou.',
    bodyGeneric: 'O ingresso que você enviou foi recebido.',
  },
  ticket_qr_replaced: {
    title: 'QR Code trocado',
    body: 'O QR Code e o código anteriores não valem mais. Se não foi você, fale com a gente.',
  },
  event_canceled: {
    title: 'Evento cancelado',
    body: '{{event}} foi cancelado. Já pedimos o seu reembolso.',
    bodyGeneric: 'Um evento seu foi cancelado. Já pedimos o seu reembolso.',
  },
  event_postponed: {
    title: 'Evento com nova data',
    body: '{{event}} passou para {{date}}. Seu ingresso vale na nova data. Se não puder ir, peça o reembolso em até 7 dias.',
    bodyGeneric:
      'Um evento seu passou para {{date}}. Seu ingresso vale na nova data. Se não puder ir, peça o reembolso em até 7 dias.',
  },
  booking_canceled: {
    title: 'Reserva cancelada',
    body: 'O parceiro cancelou {{offer}}. {{amount}} voltam para você.',
    bodyGeneric: 'O parceiro cancelou uma reserva sua. {{amount}} voltam para você.',
  },
  booking_rescheduled: {
    title: 'Reserva com nova data',
    body: '{{offer}} passou para {{date}}. Sua reserva vale na nova data. Se não puder ir, cancele em até 7 dias e receba tudo de volta.',
    bodyGeneric:
      'Uma reserva sua passou para {{date}}. Ela vale na nova data. Se não puder ir, cancele em até 7 dias e receba tudo de volta.',
  },
  booking_provider_arrived: {
    title: '{{business}} chegou',
    titleGeneric: 'Seu guia chegou',
    body: 'Estão esperando você no local combinado. Mostre o código de segurança.',
  },
  booking_no_show_marked: {
    title: 'Ausência registrada',
    body: '{{business}} registrou que você não foi. Se você estava lá, conte pra gente em Compras.',
    bodyGeneric:
      'O prestador registrou que você não foi. Se você estava lá, conte pra gente em Compras.',
  },
  booking_absence_in_review: {
    title: 'Estamos analisando',
    body: '{{business}} diz que esteve no local. Respondemos em até 5 dias.',
    bodyGeneric: 'O prestador diz que esteve no local. Respondemos em até 5 dias.',
  },
  booking_absence_refunded_buyer: {
    title: 'Reembolso a caminho',
    body: 'Você recebe de volta o valor pago, com as taxas.',
  },
  booking_confirmation_asked: {
    title: 'Deu tudo certo?',
    body: 'Conte pra gente em Compras se o serviço aconteceu, em até 72 horas.',
  },
  sale_ticket: {
    title: 'Nova venda',
    body_one: '{{count}} ingresso vendido.',
    body_other: '{{count}} ingressos vendidos.',
  },
  sale_booking: {
    title: 'Nova reserva',
    body_one: '{{offer}} para {{count}} pessoa.',
    body_other: '{{offer}} para {{count}} pessoas.',
  },
  sale_claim_opened: {
    title: 'Cliente abriu uma reclamação',
    body: 'O valor desta venda fica guardado até a decisão, em até 5 dias.',
  },
  booking_absence_reported: {
    title: 'Cliente diz que você não foi',
    body: 'Responda em até 2 horas nas reservas do painel. Sem resposta, o cliente é reembolsado e vale a multa de 20%.',
  },
  booking_absence_refunded_partner: {
    title: 'Cliente reembolsado',
    body: 'Não houve resposta no prazo. O cliente foi reembolsado e vale a multa de 20%.',
  },
  booking_confirmation_denied: {
    title: 'Cliente abriu uma reclamação',
    body: 'O cliente disse que o serviço não aconteceu. O valor fica guardado até a decisão, em até 5 dias.',
  },
  booking_confirmation_refunded_partner: {
    title: 'Cliente reembolsado',
    body: 'A chegada não foi confirmada com o código e o cliente disse que o serviço não aconteceu.',
  },
  booking_confirmation_expired_partner: {
    title: 'Cliente reembolsado',
    body: 'A chegada não foi confirmada com o código e o cliente não respondeu em 72 horas.',
  },
  partner_day_summary: {
    title: 'Agenda de amanhã · {{business}}',
    titleGeneric: 'Agenda de amanhã',
    body: '{{summary}}. Toque para ver a agenda de amanhã.',
    tours_one: '{{count}} passeio',
    tours_other: '{{count}} passeios',
    transfers_one: '{{count}} translado',
    transfers_other: '{{count}} translados',
    rentals_one: '{{count}} aluguel',
    rentals_other: '{{count}} aluguéis',
    entries_one: '{{count}} entrada',
    entries_other: '{{count}} entradas',
    events_one: '{{count}} evento',
    events_other: '{{count}} eventos',
    people_one: '{{count}} pessoa',
    people_other: '{{count}} pessoas',
    tickets_one: '{{count}} ingresso',
    tickets_other: '{{count}} ingressos',
    withDetail: '{{part}} ({{detail}})',
  },
  partner_slot_soon: {
    title: '{{offer}} às {{time}}',
    body_one: '{{count}} pessoa confirmada · encontro: {{meetingPoint}}. Toque para o check-in.',
    body_other:
      '{{count}} pessoas confirmadas · encontro: {{meetingPoint}}. Toque para o check-in.',
    bodyGeneric_one: '{{count}} pessoa confirmada. Toque para o check-in.',
    bodyGeneric_other: '{{count}} pessoas confirmadas. Toque para o check-in.',
  },
  partner_rental_day: {
    title: 'Retiradas de aluguel hoje',
    body_one: '{{offer}}: {{count}} retirada às {{time}}. Toque para ver as reservas.',
    body_other: '{{offer}}: {{count}} retiradas a partir das {{time}}. Toque para ver as reservas.',
  },
  partner_gate_soon: {
    title: '{{event}} às {{time}}',
    body_one: 'A portaria abre às {{gateTime}} · {{count}} ingresso. Toque para abrir a portaria.',
    body_other:
      'A portaria abre às {{gateTime}} · {{count}} ingressos. Toque para abrir a portaria.',
  },
  partner_entries_soon: {
    title: '{{offer}} a partir das {{time}}',
    body_one: 'A portaria abre às {{gateTime}} · {{count}} entrada. Toque para abrir a portaria.',
    body_other:
      'A portaria abre às {{gateTime}} · {{count}} entradas. Toque para abrir a portaria.',
  },
  review_received: {
    title: 'Nova avaliação',
    body_one: '{{user}} deu {{count}} estrela para {{item}}.',
    body_other: '{{user}} deu {{count}} estrelas para {{item}}.',
  },
  review_updated: {
    title: 'Avaliação atualizada',
    body_one: '{{user}} mudou a nota de {{item}} para {{count}} estrela.',
    body_other: '{{user}} mudou a nota de {{item}} para {{count}} estrelas.',
  },
  plan_expiring: {
    title: 'Seu plano está acabando',
    body_one: 'O plano de {{listing}} termina em {{count}} dia. Renove para manter o selo.',
    body_other: 'O plano de {{listing}} termina em {{count}} dias. Renove para manter o selo.',
  },
  listing_claim_approved: {
    title: 'Anúncio aprovado',
    body: '{{listing}} agora é seu. Veja no painel o que falta para vender.',
  },
  listing_claim_rejected: {
    title: 'Pedido recusado',
    body: 'O pedido para assumir {{listing}} foi recusado. Veja o motivo no painel.',
  },
  listing_claim_returned: {
    title: 'Anúncio devolvido ao Use Guide',
    body: '{{listing}} voltou para o Use Guide. Fale com o suporte se tiver dúvidas.',
  },
  plan_renewal_failed: {
    title: 'Não conseguimos renovar seu plano',
    body: 'O cartão não passou. Atualize a forma de pagamento para manter o selo.',
  },
  sale_daily_digest: {
    title: 'Suas vendas de hoje',
    body_one: '{{count}} venda ou reserva hoje. Veja os detalhes no painel.',
    body_other: '{{count}} vendas ou reservas hoje. Veja os detalhes no painel.',
  },
  purchase_ticket_paid: {
    title: 'Compra confirmada',
    body_one: 'Seu ingresso para {{event}} já está em Ingressos.',
    body_other: 'Seus {{count}} ingressos para {{event}} já estão em Ingressos.',
  },
  purchase_booking_paid: {
    title: 'Reserva confirmada',
    body: '{{offer}}, {{date}}. O código de segurança aparece no dia.',
  },
  purchase_waiting_tickets: {
    title_one: 'Seu ingresso espera até {{until}}',
    title_other: 'Seus ingressos esperam até {{until}}',
    body_one: '{{event}} · {{count}} ingresso. Toque para terminar o pagamento.',
    body_other: '{{event}} · {{count}} ingressos. Toque para terminar o pagamento.',
    bodyGeneric: 'Toque para terminar o pagamento.',
  },
  purchase_waiting_booking: {
    title: 'Sua reserva espera até {{until}}',
    body: '{{offer}}. Toque para terminar o pagamento.',
    bodyGeneric: 'Toque para terminar o pagamento.',
  },
  purchase_expired: {
    title: 'Compra não concluída',
    body: 'O pagamento de {{offer}} não chegou a tempo e a vaga foi liberada. Você pode comprar de novo.',
    bodyGeneric: 'O pagamento não chegou a tempo e a vaga foi liberada. Você pode comprar de novo.',
  },
  purchase_late_refund: {
    title: 'O pagamento chegou depois do prazo',
    body: 'A devolução de {{amount}} por {{offer}} foi pedida e volta pelo mesmo meio de pagamento.',
    bodyGeneric: 'A devolução de {{amount}} foi pedida e volta pelo mesmo meio de pagamento.',
  },
  purchase_unmatched_refund: {
    title: 'Pagamento devolvido',
    body: 'Recebemos um valor que não era da sua compra de {{offer}} e devolvemos {{amount}}, pelo mesmo meio de pagamento.',
    bodyGeneric:
      'Recebemos um valor que não era desta compra e devolvemos {{amount}}, pelo mesmo meio de pagamento.',
  },
  refund_refused: {
    title: 'O banco não aceitou o reembolso',
    body: 'Os {{amount}} de {{offer}} voltaram para o Use Guide. Toque para dizer onde quer receber por Pix.',
    bodyGeneric:
      'Os {{amount}} do seu reembolso voltaram para o Use Guide. Toque para dizer onde quer receber por Pix.',
  },
  refund_pix_key_again: {
    title: 'Precisamos de outra chave Pix',
    body: 'A chave informada não existe ou não está no seu nome. Toque para informar outra e receber {{amount}} de {{offer}}.',
    bodyGeneric:
      'A chave informada não existe ou não está no seu nome. Toque para informar outra e receber {{amount}}.',
  },
  refund_pix_sent: {
    title: 'Reembolso pago por Pix',
    body: '{{amount}} de {{offer}} foram para a chave que você informou.',
    bodyGeneric: '{{amount}} foram para a chave que você informou.',
  },
  refund_accepted: {
    title: 'O reembolso saiu',
    body: 'Enviamos {{amount}} de {{offer}} de novo, e o banco aceitou. Não precisa mais de chave Pix.',
    bodyGeneric: 'Enviamos {{amount}} de novo, e o banco aceitou. Não precisa mais de chave Pix.',
  },
  purchase_disputed: {
    title: 'Compra em disputa',
    body: '{{offer}}: você ou o titular do cartão contestou a compra no banco. Ela fica suspensa até a decisão.',
    bodyGeneric:
      'Você ou o titular do cartão contestou a compra no banco. Ela fica suspensa até a decisão.',
  },
  purchase_dispute_kept: {
    title: 'Sua compra voltou a valer',
    body: 'O banco encerrou a contestação de {{offer}}. Está tudo como antes.',
    bodyGeneric: 'O banco encerrou a contestação. Está tudo como antes.',
  },
  purchase_dispute_returned: {
    title: 'O banco devolveu a sua compra',
    body: '{{amount}} de {{offer}} voltaram pelo banco, e a compra foi encerrada.',
    bodyGeneric: '{{amount}} voltaram pelo banco, e a compra foi encerrada.',
  },
  sale_disputed: {
    title: 'Venda contestada no banco',
    body: '{{offer}} · {{amount}}. Veja o que acontece agora.',
    bodyGeneric: '{{amount}}. Veja o que acontece agora.',
  },
  sale_dispute_won: {
    title: 'O banco decidiu a seu favor',
    body: 'A venda de {{offer}} volta a valer, e os {{amount}} são seus.',
    bodyGeneric: 'A venda volta a valer, e os {{amount}} são seus.',
  },
  sale_dispute_penalty: {
    title: 'Multa de uma data cancelada',
    body: 'O banco manteve a venda de {{offer}}. Como você cancelou a data, a multa de 20%, {{amount}}, foi cobrada.',
    bodyGeneric:
      'O banco manteve a venda. Como você cancelou a data, a multa de 20%, {{amount}}, foi cobrada.',
  },
  sale_dispute_covered: {
    title: 'O Use Guide cobriu a venda contestada',
    body: 'Os {{amount}} de {{offer}} continuam seus: o uso estava provado.',
    bodyGeneric: 'Os {{amount}} continuam seus: o uso estava provado.',
  },
  sale_dispute_lost: {
    title: 'Contestação perdida',
    body: 'Os {{amount}} de {{offer}} voltaram ao comprador. Toque para ver a venda.',
    bodyGeneric: 'Os {{amount}} voltaram ao comprador. Toque para ver a venda.',
  },
  account_due_document: {
    title: 'Falta um documento até {{day}}',
    body: 'Sem ele, {{business}} para de vender. Toque para enviar.',
    bodyGeneric: 'Sem ele, as vendas param. Toque para enviar.',
  },
  account_due_bank: {
    title: 'Falta a conta bancária até {{day}}',
    body: 'Sem ela, {{business}} para de vender. Toque para cadastrar.',
    bodyGeneric: 'Sem ela, as vendas param. Toque para cadastrar.',
  },
  account_due_details: {
    title: 'Complete o cadastro até {{day}}',
    body: 'Sem isso, {{business}} para de vender. Toque para completar.',
    bodyGeneric: 'Sem isso, as vendas param. Toque para completar.',
  },
  deposit_refused: {
    title: 'Depósito recusado pelo banco',
    body: '{{amount}}. Corrija a conta bancária para receber.',
  },
  payout_refused: {
    title: 'Seu repasse está parado',
    body: '{{amount}}. Falta completar o cadastro de recebimento. Toque para completar.',
  },
  payout_pix_key: {
    title: 'Precisamos da sua chave Pix',
    body: 'A venda de {{offer}} vai ser paga por Pix: {{amount}}. Toque para dizer a chave.',
    bodyGeneric: 'Uma venda vai ser paga por Pix: {{amount}}. Toque para dizer a chave.',
  },
  payout_pix_key_again: {
    title: 'Precisamos de outra chave Pix',
    body: 'A chave informada não existe ou não está no nome da sua empresa. Toque para informar outra e receber {{amount}} de {{offer}}.',
    bodyGeneric:
      'A chave informada não existe ou não está no nome da sua empresa. Toque para informar outra e receber {{amount}}.',
  },
  payout_pix_sent: {
    title: 'Venda paga por Pix',
    body: '{{amount}} de {{offer}} foram para a chave que você informou.',
    bodyGeneric: '{{amount}} foram para a chave que você informou.',
  },
  ticket_reminder_day: {
    title: 'Seu evento é amanhã',
    body: '{{event}}, {{date}}. O código de segurança aparece a partir da meia-noite.',
  },
  ticket_reminder_soon: {
    title: 'Começa daqui a pouco',
    body: '{{event}} começa em menos de 2 horas. Seu ingresso está em Ingressos.',
  },
  booking_reminder_day: {
    title: 'Sua reserva é amanhã',
    body: '{{offer}}, {{date}}. O código de segurança aparece a partir da meia-noite.',
  },
  booking_reminder_soon: {
    title: 'Falta pouco',
    body: '{{offer}} começa em menos de 2 horas. O código de segurança está em Reservas.',
  },
  review_request: {
    title: 'Como foi?',
    body: 'Conte como foi {{offer}}. Sua avaliação ajuda outros viajantes.',
    bodyGeneric: 'Conte como foi. Sua avaliação ajuda outros viajantes.',
  },
  review_reply_received: {
    title: 'Responderam sua avaliação',
    body: '{{business}} respondeu o que você escreveu.',
    bodyGeneric: 'O estabelecimento respondeu o que você escreveu.',
  },
  review_report_decided: {
    title: 'Analisamos sua denúncia',
    body: 'Obrigado por avisar. A análise foi concluída.',
  },
  account_username_changed: {
    title: 'Seu @ mudou',
    body: 'Agora você é {{username}}. Se não foi você, fale com a gente.',
  },
  admin_message: {
    title: '{{title}}',
    body: '{{message}}',
  },
};
