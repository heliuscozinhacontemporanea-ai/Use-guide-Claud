/**
 * Textos do push no idioma de quem recebe (D25, §12.5). Espelho de src/shared/i18n/notifyTypesResources.ts,
 * com teste de paridade. Variantes `Generic` quando o nome não veio; plural por Intl.PluralRules.
 */
export type NotificationTypeTexts = Record<string, Record<string, string>>;

export const NOTIFICATION_TEXTS_PT_BR: NotificationTypeTexts = {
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

export const NOTIFICATION_TEXTS_EN: NotificationTypeTexts = {
  terms_updated_partner: {
    title: 'The partner terms have changed',
    body: 'The changes take effect 15 days after this notice. Tap to read and accept the new version.',
  },
  terms_updated_buyer: {
    title: 'The terms of use have changed',
    body: 'The changes take effect 15 days after this notice. Tap to read.',
  },
  gate_staff_invited: {
    title: 'Invitation to the gate',
    body: '{{business}} invited you to check people in at {{event}}.',
    bodyGeneric: 'You got an invitation to work the gate of an event.',
  },
  promoter_invited: {
    title: 'Invitation to promote',
    body: '{{business}} wants you to promote {{event}}. See how much you earn.',
    bodyGeneric: 'You got an invitation to promote an event.',
  },
  promoter_accepted: {
    title: 'Promoter accepted',
    body: '{{username}} agreed to promote {{event}}.',
    bodyGeneric: 'A promoter accepted your invitation.',
  },
  promoter_declined: {
    title: 'Invitation declined',
    body: '{{username}} declined to promote {{event}}.',
    bodyGeneric: 'An invitation to promote was declined.',
  },
  courtesy_received: {
    title: 'You got a ticket',
    body: '{{business}} invited you to {{event}}. The ticket is in your wallet.',
    bodyGeneric: 'A complimentary ticket is in your wallet.',
  },
  courtesy_canceled: {
    title: 'Complimentary ticket canceled',
    body: 'The complimentary ticket for {{event}} was canceled by the organizer.',
    bodyGeneric: 'A complimentary ticket of yours was canceled by the organizer.',
  },
  courtesy_link_accepted: {
    title: 'Invite accepted',
    body: '{{username}} got the complimentary ticket from your invite link.',
    bodyGeneric: 'The complimentary ticket from your invite link was received.',
  },
  ticket_received: {
    title: 'You got a ticket',
    body: 'A ticket for {{event}} is in your wallet.',
    bodyGeneric: 'A new ticket is in your wallet.',
  },
  ticket_returned: {
    title: 'Ticket returned',
    body: 'The ticket for {{event}} is back in your wallet.',
    bodyGeneric: 'A ticket is back in your wallet.',
  },
  ticket_return_requested: {
    title: 'Someone asked for a ticket back',
    body: 'The person who bought the ticket for {{event}} says it was sent to the wrong person. Return it or answer by {{due}}.',
    bodyGeneric:
      'The person who bought a ticket you received is asking for it back. Return it or answer by {{due}}.',
  },
  ticket_returned_by_team: {
    title: 'The ticket left your account',
    body: 'The ticket for {{event}} went back to the buyer. Tap to see the support case.',
    bodyGeneric: 'A ticket went back to the buyer. Tap to see the support case.',
  },
  case_reply: {
    title: 'Support replied',
    body: 'You have a reply about {{event}}. Tap to read it.',
    bodyGeneric: 'You have a reply from support. Tap to read it.',
  },
  purchase_refunded_app_failure: {
    title: 'We refunded the full amount',
    body: 'We had a failure with {{event}} and canceled the purchase. {{amount}} is going back to you, fees included.',
    bodyGeneric:
      'We had a failure and canceled the purchase. {{amount}} is going back to you, fees included.',
  },
  sale_refunded_app_failure: {
    title: 'Sale canceled due to an app failure',
    body: 'A purchase for {{event}} was refunded because of our failure. You pay no penalty, and the spot is back on sale.',
    bodyGeneric:
      'A sale was refunded because of our failure. You pay no penalty, and the spot is back on sale.',
  },
  purchase_canceled_by_team: {
    title: 'Purchase canceled and refunded',
    body: 'The Use Guide team refunded {{amount}} and canceled the purchase for {{event}}.',
    bodyGeneric: 'The Use Guide team refunded {{amount}} and canceled one of your purchases.',
  },
  sale_canceled_by_team: {
    title: 'Sale canceled and refunded',
    body: 'The Use Guide team canceled a purchase for {{event}} and refunded the buyer. You pay no penalty, and the spot is back on sale.',
    bodyGeneric:
      'The Use Guide team canceled a sale and refunded the buyer. You pay no penalty, and the spot is back on sale.',
  },
  ticket_link_accepted: {
    title: 'Ticket delivered',
    body: '{{username}} got the ticket you sent.',
    bodyGeneric: 'The ticket you sent was received.',
  },
  ticket_qr_replaced: {
    title: 'QR code replaced',
    body: 'The previous QR code and code no longer work. If this wasn’t you, contact us.',
  },
  event_canceled: {
    title: 'Event canceled',
    body: '{{event}} was canceled. Your refund is on its way.',
    bodyGeneric: 'One of your events was canceled. Your refund is on its way.',
  },
  event_postponed: {
    title: 'Event has a new date',
    body: '{{event}} moved to {{date}}. Your ticket is valid on the new date. If you can’t go, ask for a refund within 7 days.',
    bodyGeneric:
      'One of your events moved to {{date}}. Your ticket is valid on the new date. If you can’t go, ask for a refund within 7 days.',
  },
  booking_canceled: {
    title: 'Booking canceled',
    body: 'The partner canceled {{offer}}. {{amount}} is going back to you.',
    bodyGeneric: 'The partner canceled one of your bookings. {{amount}} is going back to you.',
  },
  booking_rescheduled: {
    title: 'Booking has a new date',
    body: '{{offer}} moved to {{date}}. Your booking is valid on the new date. If you can’t go, cancel within 7 days and get everything back.',
    bodyGeneric:
      'One of your bookings moved to {{date}}. It is valid on the new date. If you can’t go, cancel within 7 days and get everything back.',
  },
  booking_provider_arrived: {
    title: '{{business}} has arrived',
    titleGeneric: 'Your guide has arrived',
    body: 'They’re waiting for you at the meeting point. Show the security code.',
  },
  booking_no_show_marked: {
    title: 'Marked as no-show',
    body: '{{business}} marked that you didn’t show up. If you were there, tell us in Purchases.',
    bodyGeneric:
      'The provider marked that you didn’t show up. If you were there, tell us in Purchases.',
  },
  booking_absence_in_review: {
    title: 'We’re looking into it',
    body: '{{business}} says they were there. We’ll get back to you within 5 days.',
    bodyGeneric: 'The provider says they were there. We’ll get back to you within 5 days.',
  },
  booking_absence_refunded_buyer: {
    title: 'Refund on its way',
    body: 'You’ll get back what you paid, including the fees.',
  },
  booking_confirmation_asked: {
    title: 'Did everything go well?',
    body: 'Let us know in Purchases whether the service happened, within 72 hours.',
  },
  sale_ticket: {
    title: 'New sale',
    body_one: '{{count}} ticket sold.',
    body_other: '{{count}} tickets sold.',
  },
  sale_booking: {
    title: 'New booking',
    body_one: '{{offer}} for {{count}} person.',
    body_other: '{{offer}} for {{count}} people.',
  },
  sale_claim_opened: {
    title: 'A customer opened a complaint',
    body: 'The money from this sale is held until a decision, within 5 days.',
  },
  booking_absence_reported: {
    title: 'Customer says you didn’t show up',
    body: 'Reply within 2 hours in your panel’s bookings. Without a reply, the customer is refunded and the 20% fine applies.',
  },
  booking_absence_refunded_partner: {
    title: 'Customer refunded',
    body: 'There was no reply in time. The customer was refunded and the 20% fine applies.',
  },
  booking_confirmation_denied: {
    title: 'A customer opened a complaint',
    body: 'The customer said the service didn’t happen. The money is held until a decision, within 5 days.',
  },
  booking_confirmation_refunded_partner: {
    title: 'Customer refunded',
    body: 'Arrival wasn’t confirmed with the code and the customer said the service didn’t happen.',
  },
  booking_confirmation_expired_partner: {
    title: 'Customer refunded',
    body: 'Arrival wasn’t confirmed with the code and the customer didn’t reply within 72 hours.',
  },
  partner_day_summary: {
    title: 'Tomorrow’s schedule · {{business}}',
    titleGeneric: 'Tomorrow’s schedule',
    body: '{{summary}}. Tap to see tomorrow’s schedule.',
    tours_one: '{{count}} tour',
    tours_other: '{{count}} tours',
    transfers_one: '{{count}} transfer',
    transfers_other: '{{count}} transfers',
    rentals_one: '{{count}} rental',
    rentals_other: '{{count}} rentals',
    entries_one: '{{count}} entry',
    entries_other: '{{count}} entries',
    events_one: '{{count}} event',
    events_other: '{{count}} events',
    people_one: '{{count}} person',
    people_other: '{{count}} people',
    tickets_one: '{{count}} ticket',
    tickets_other: '{{count}} tickets',
    withDetail: '{{part}} ({{detail}})',
  },
  partner_slot_soon: {
    title: '{{offer}} at {{time}}',
    body_one: '{{count}} person confirmed · meeting point: {{meetingPoint}}. Tap for check-in.',
    body_other: '{{count}} people confirmed · meeting point: {{meetingPoint}}. Tap for check-in.',
    bodyGeneric_one: '{{count}} person confirmed. Tap for check-in.',
    bodyGeneric_other: '{{count}} people confirmed. Tap for check-in.',
  },
  partner_rental_day: {
    title: 'Rental pickups today',
    body_one: '{{offer}}: {{count}} pickup at {{time}}. Tap to see the bookings.',
    body_other: '{{offer}}: {{count}} pickups from {{time}}. Tap to see the bookings.',
  },
  partner_gate_soon: {
    title: '{{event}} at {{time}}',
    body_one: 'The gate opens at {{gateTime}} · {{count}} ticket. Tap to open the gate.',
    body_other: 'The gate opens at {{gateTime}} · {{count}} tickets. Tap to open the gate.',
  },
  partner_entries_soon: {
    title: '{{offer}} from {{time}}',
    body_one: 'The gate opens at {{gateTime}} · {{count}} entry. Tap to open the gate.',
    body_other: 'The gate opens at {{gateTime}} · {{count}} entries. Tap to open the gate.',
  },
  review_received: {
    title: 'New review',
    body_one: '{{user}} gave {{item}} {{count}} star.',
    body_other: '{{user}} gave {{item}} {{count}} stars.',
  },
  review_updated: {
    title: 'Review updated',
    body_one: '{{user}} changed their rating of {{item}} to {{count}} star.',
    body_other: '{{user}} changed their rating of {{item}} to {{count}} stars.',
  },
  plan_expiring: {
    title: 'Your plan is ending soon',
    body_one: 'The plan for {{listing}} ends in {{count}} day. Renew to keep the badge.',
    body_other: 'The plan for {{listing}} ends in {{count}} days. Renew to keep the badge.',
  },
  listing_claim_approved: {
    title: 'Listing approved',
    body: '{{listing}} is now yours. See what’s missing to sell in your dashboard.',
  },
  listing_claim_rejected: {
    title: 'Request declined',
    body: 'Your request to claim {{listing}} was declined. See the reason in your dashboard.',
  },
  listing_claim_returned: {
    title: 'Listing returned to Use Guide',
    body: '{{listing}} went back to Use Guide. Contact support if you have questions.',
  },
  plan_renewal_failed: {
    title: 'We couldn’t renew your plan',
    body: 'The card was declined. Update your payment method to keep the badge.',
  },
  sale_daily_digest: {
    title: 'Today’s sales',
    body_one: '{{count}} sale or booking today. See the details in your panel.',
    body_other: '{{count}} sales or bookings today. See the details in your panel.',
  },
  purchase_ticket_paid: {
    title: 'Purchase confirmed',
    body_one: 'Your ticket for {{event}} is in Tickets.',
    body_other: 'Your {{count}} tickets for {{event}} are in Tickets.',
  },
  purchase_booking_paid: {
    title: 'Booking confirmed',
    body: '{{offer}}, {{date}}. The security code appears on the day.',
  },
  purchase_waiting_tickets: {
    title_one: 'Your ticket is held until {{until}}',
    title_other: 'Your tickets are held until {{until}}',
    body_one: '{{event}} · {{count}} ticket. Tap to finish paying.',
    body_other: '{{event}} · {{count}} tickets. Tap to finish paying.',
    bodyGeneric: 'Tap to finish paying.',
  },
  purchase_waiting_booking: {
    title: 'Your booking is held until {{until}}',
    body: '{{offer}}. Tap to finish paying.',
    bodyGeneric: 'Tap to finish paying.',
  },
  purchase_expired: {
    title: 'Purchase not completed',
    body: 'Payment for {{offer}} didn’t arrive in time, so the spot was released. You can buy again.',
    bodyGeneric: 'Payment didn’t arrive in time, so the spot was released. You can buy again.',
  },
  purchase_late_refund: {
    title: 'Your payment arrived too late',
    body: 'A refund of {{amount}} for {{offer}} has been requested and will go back to the same payment method.',
    bodyGeneric:
      'A refund of {{amount}} has been requested and will go back to the same payment method.',
  },
  purchase_unmatched_refund: {
    title: 'Payment returned',
    body: 'We received an amount that wasn’t for your {{offer}} purchase and returned {{amount}} to the same payment method.',
    bodyGeneric:
      'We received an amount that wasn’t for this purchase and returned {{amount}} to the same payment method.',
  },
  refund_refused: {
    title: 'Your bank declined the refund',
    body: 'The {{amount}} for {{offer}} came back to Use Guide. Tap to tell us where to send it by Pix.',
    bodyGeneric:
      'Your {{amount}} refund came back to Use Guide. Tap to tell us where to send it by Pix.',
  },
  refund_pix_key_again: {
    title: 'We need another Pix key',
    body: 'The key you gave doesn’t exist or isn’t in your name. Tap to give another one and get {{amount}} for {{offer}}.',
    bodyGeneric:
      'The key you gave doesn’t exist or isn’t in your name. Tap to give another one and get {{amount}}.',
  },
  refund_pix_sent: {
    title: 'Refund paid by Pix',
    body: '{{amount}} for {{offer}} went to the key you gave.',
    bodyGeneric: '{{amount}} went to the key you gave.',
  },
  refund_accepted: {
    title: 'Your refund went through',
    body: 'We sent {{amount}} for {{offer}} again and the bank accepted it. No Pix key is needed anymore.',
    bodyGeneric: 'We sent {{amount}} again and the bank accepted it. No Pix key is needed anymore.',
  },
  purchase_disputed: {
    title: 'Purchase in dispute',
    body: '{{offer}}: you or the cardholder disputed this purchase with the bank. It is on hold until the decision.',
    bodyGeneric:
      'You or the cardholder disputed this purchase with the bank. It is on hold until the decision.',
  },
  purchase_dispute_kept: {
    title: 'Your purchase is valid again',
    body: 'The bank closed the dispute about {{offer}}. Everything is as it was.',
    bodyGeneric: 'The bank closed the dispute. Everything is as it was.',
  },
  purchase_dispute_returned: {
    title: 'The bank refunded your purchase',
    body: '{{amount}} for {{offer}} came back through the bank, and the purchase was closed.',
    bodyGeneric: '{{amount}} came back through the bank, and the purchase was closed.',
  },
  sale_disputed: {
    title: 'Sale disputed with the bank',
    body: '{{offer}} · {{amount}}. See what happens now.',
    bodyGeneric: '{{amount}}. See what happens now.',
  },
  sale_dispute_won: {
    title: 'The bank decided in your favor',
    body: 'The sale of {{offer}} is valid again, and the {{amount}} are yours.',
    bodyGeneric: 'The sale is valid again, and the {{amount}} are yours.',
  },
  sale_dispute_penalty: {
    title: 'Penalty for a canceled date',
    body: 'The bank upheld the sale of {{offer}}. Because you canceled the date, the 20% penalty, {{amount}}, was charged.',
    bodyGeneric:
      'The bank upheld the sale. Because you canceled the date, the 20% penalty, {{amount}}, was charged.',
  },
  sale_dispute_covered: {
    title: 'Use Guide covered the disputed sale',
    body: 'The {{amount}} for {{offer}} are still yours: the visit was on record.',
    bodyGeneric: 'The {{amount}} are still yours: the visit was on record.',
  },
  sale_dispute_lost: {
    title: 'Dispute lost',
    body: 'The {{amount}} for {{offer}} went back to the buyer. Tap to see the sale.',
    bodyGeneric: 'The {{amount}} went back to the buyer. Tap to see the sale.',
  },
  account_due_document: {
    title: 'Send a missing document by {{day}}',
    body: 'Without it, {{business}} stops selling. Tap to send it.',
    bodyGeneric: 'Without it, sales stop. Tap to send it.',
  },
  account_due_bank: {
    title: 'Add your bank account by {{day}}',
    body: 'Without it, {{business}} stops selling. Tap to add it.',
    bodyGeneric: 'Without it, sales stop. Tap to add it.',
  },
  account_due_details: {
    title: 'Complete your account by {{day}}',
    body: 'Otherwise, {{business}} stops selling. Tap to complete it.',
    bodyGeneric: 'Otherwise, sales stop. Tap to complete it.',
  },
  deposit_refused: {
    title: 'Deposit declined by the bank',
    body: '{{amount}}. Fix your bank account to get paid.',
  },
  payout_refused: {
    title: 'Your payout is on hold',
    body: '{{amount}}. Your payout account details are incomplete. Tap to complete them.',
  },
  payout_pix_key: {
    title: 'We need your Pix key',
    body: 'Your sale of {{offer}} will be paid by Pix: {{amount}}. Tap to give us the key.',
    bodyGeneric: 'One of your sales will be paid by Pix: {{amount}}. Tap to give us the key.',
  },
  payout_pix_key_again: {
    title: 'We need another Pix key',
    body: 'The key you gave us doesn’t exist or isn’t in your company’s name. Tap to give us another one and receive {{amount}} from {{offer}}.',
    bodyGeneric:
      'The key you gave us doesn’t exist or isn’t in your company’s name. Tap to give us another one and receive {{amount}}.',
  },
  payout_pix_sent: {
    title: 'Sale paid by Pix',
    body: '{{amount}} from {{offer}} went to the key you gave us.',
    bodyGeneric: '{{amount}} went to the key you gave us.',
  },
  ticket_reminder_day: {
    title: 'Your event is tomorrow',
    body: '{{event}}, {{date}}. The security code appears from midnight.',
  },
  ticket_reminder_soon: {
    title: 'Starting soon',
    body: '{{event}} starts in less than 2 hours. Your ticket is in Tickets.',
  },
  booking_reminder_day: {
    title: 'Your booking is tomorrow',
    body: '{{offer}}, {{date}}. The security code appears from midnight.',
  },
  booking_reminder_soon: {
    title: 'Almost time',
    body: '{{offer}} starts in less than 2 hours. The security code is in Bookings.',
  },
  review_request: {
    title: 'How was it?',
    body: 'Tell us how {{offer}} went. Your review helps other travelers.',
    bodyGeneric: 'Tell us how it went. Your review helps other travelers.',
  },
  review_reply_received: {
    title: 'Someone replied to your review',
    body: '{{business}} replied to what you wrote.',
    bodyGeneric: 'The business replied to what you wrote.',
  },
  review_report_decided: {
    title: 'We reviewed your report',
    body: 'Thanks for letting us know. The review is complete.',
  },
  account_username_changed: {
    title: 'Your @ changed',
    body: 'You’re now {{username}}. If this wasn’t you, contact us.',
  },
  admin_message: {
    title: '{{title}}',
    body: '{{message}}',
  },
};

export const NOTIFICATION_TEXTS_FR: NotificationTypeTexts = {
  terms_updated_partner: {
    title: 'Les conditions du partenaire ont changé',
    body: 'Les changements s’appliquent 15 jours après cet avis. Touchez pour lire et accepter la nouvelle version.',
  },
  terms_updated_buyer: {
    title: 'Les conditions d’utilisation ont changé',
    body: 'Les changements s’appliquent 15 jours après cet avis. Touchez pour lire.',
  },
  gate_staff_invited: {
    title: 'Invitation à l’accueil',
    body: '{{business}} vous invite à valider les entrées de {{event}}.',
    bodyGeneric: 'Vous avez reçu une invitation pour l’accueil d’un événement.',
  },
  promoter_invited: {
    title: 'Invitation à promouvoir',
    body: '{{business}} veut que vous fassiez la promotion de {{event}}. Voyez combien vous gagnez.',
    bodyGeneric: 'Vous avez reçu une invitation à promouvoir un événement.',
  },
  promoter_accepted: {
    title: 'Promoteur accepté',
    body: '{{username}} a accepté de promouvoir {{event}}.',
    bodyGeneric: 'Un promoteur a accepté votre invitation.',
  },
  promoter_declined: {
    title: 'Invitation refusée',
    body: '{{username}} a refusé de promouvoir {{event}}.',
    bodyGeneric: 'Une invitation à promouvoir a été refusée.',
  },
  courtesy_received: {
    title: 'Vous avez reçu un billet',
    body: '{{business}} vous a invité à {{event}}. Le billet est dans votre portefeuille.',
    bodyGeneric: 'Un billet offert est dans votre portefeuille.',
  },
  courtesy_canceled: {
    title: 'Billet offert annulé',
    body: 'Le billet offert pour {{event}} a été annulé par l’organisateur.',
    bodyGeneric: 'Un de vos billets offerts a été annulé par l’organisateur.',
  },
  courtesy_link_accepted: {
    title: 'Invitation acceptée',
    body: '{{username}} a reçu le billet offert de votre lien d’invitation.',
    bodyGeneric: 'Le billet offert de votre lien d’invitation a été reçu.',
  },
  ticket_received: {
    title: 'Vous avez reçu un billet',
    body: 'Un billet pour {{event}} est dans votre portefeuille.',
    bodyGeneric: 'Un nouveau billet est dans votre portefeuille.',
  },
  ticket_returned: {
    title: 'Billet rendu',
    body: 'Le billet pour {{event}} est revenu dans votre portefeuille.',
    bodyGeneric: 'Un billet est revenu dans votre portefeuille.',
  },
  ticket_return_requested: {
    title: 'On vous demande de rendre un billet',
    body: 'La personne qui a acheté le billet pour {{event}} dit qu’il a été envoyé à la mauvaise personne. Rendez-le ou répondez avant le {{due}}.',
    bodyGeneric:
      'La personne qui a acheté un billet que vous avez reçu demande à le récupérer. Rendez-le ou répondez avant le {{due}}.',
  },
  ticket_returned_by_team: {
    title: 'Le billet a quitté votre compte',
    body: 'Le billet pour {{event}} est revenu à la personne qui l’a acheté. Touchez pour voir la demande.',
    bodyGeneric: 'Un billet est revenu à la personne qui l’a acheté. Touchez pour voir la demande.',
  },
  case_reply: {
    title: 'L’assistance a répondu',
    body: 'Vous avez une réponse au sujet de {{event}}. Touchez pour la lire.',
    bodyGeneric: 'Vous avez une réponse de l’assistance. Touchez pour la lire.',
  },
  purchase_refunded_app_failure: {
    title: 'Nous avons tout remboursé',
    body: 'Nous avons eu un problème avec {{event}} et avons annulé l’achat. {{amount}} vous reviennent, frais compris.',
    bodyGeneric:
      'Nous avons eu un problème et avons annulé l’achat. {{amount}} vous reviennent, frais compris.',
  },
  sale_refunded_app_failure: {
    title: 'Vente annulée à cause d’un problème de l’app',
    body: 'Un achat pour {{event}} a été remboursé à cause d’un problème de notre part. Vous ne payez aucune pénalité et la place est de nouveau en vente.',
    bodyGeneric:
      'Une vente a été remboursée à cause d’un problème de notre part. Vous ne payez aucune pénalité et la place est de nouveau en vente.',
  },
  purchase_canceled_by_team: {
    title: 'Achat annulé et remboursé',
    body: 'L’équipe Use Guide a remboursé {{amount}} et annulé l’achat pour {{event}}.',
    bodyGeneric: 'L’équipe Use Guide a remboursé {{amount}} et annulé un de vos achats.',
  },
  sale_canceled_by_team: {
    title: 'Vente annulée et remboursée',
    body: 'L’équipe Use Guide a annulé un achat pour {{event}} et remboursé l’acheteur. Vous ne payez aucune pénalité et la place est de nouveau en vente.',
    bodyGeneric:
      'L’équipe Use Guide a annulé une vente et remboursé l’acheteur. Vous ne payez aucune pénalité et la place est de nouveau en vente.',
  },
  ticket_link_accepted: {
    title: 'Billet remis',
    body: '{{username}} a reçu le billet que vous avez envoyé.',
    bodyGeneric: 'Le billet que vous avez envoyé a été reçu.',
  },
  ticket_qr_replaced: {
    title: 'QR code remplacé',
    body: 'L’ancien QR code et l’ancien code ne sont plus valables. Si ce n’était pas vous, contactez-nous.',
  },
  event_canceled: {
    title: 'Événement annulé',
    body: '{{event}} a été annulé. Votre remboursement est en cours.',
    bodyGeneric: 'Un de vos événements a été annulé. Votre remboursement est en cours.',
  },
  event_postponed: {
    title: 'Nouvelle date pour l’événement',
    body: '{{event}} est reporté au {{date}}. Votre billet est valable à la nouvelle date. Si vous ne pouvez pas venir, demandez le remboursement sous 7 jours.',
    bodyGeneric:
      'Un de vos événements est reporté au {{date}}. Votre billet est valable à la nouvelle date. Si vous ne pouvez pas venir, demandez le remboursement sous 7 jours.',
  },
  booking_canceled: {
    title: 'Réservation annulée',
    body: 'Le partenaire a annulé {{offer}}. {{amount}} vous sont remboursés.',
    bodyGeneric: 'Le partenaire a annulé une de vos réservations. {{amount}} vous sont remboursés.',
  },
  booking_rescheduled: {
    title: 'Nouvelle date pour la réservation',
    body: '{{offer}} est reporté au {{date}}. Votre réservation est valable à la nouvelle date. Si vous ne pouvez pas venir, annulez sous 7 jours et le montant total vous est remboursé.',
    bodyGeneric:
      'Une de vos réservations est reportée au {{date}}. Elle est valable à la nouvelle date. Si vous ne pouvez pas venir, annulez sous 7 jours et le montant total vous est remboursé.',
  },
  booking_provider_arrived: {
    title: '{{business}} est arrivé',
    titleGeneric: 'Votre guide est arrivé',
    body: 'On vous attend au point de rendez-vous. Montrez le code de sécurité.',
  },
  booking_no_show_marked: {
    title: 'Absence enregistrée',
    body: '{{business}} a indiqué que vous n’êtes pas venu. Si vous étiez là, dites-le-nous dans Achats.',
    bodyGeneric:
      'Le prestataire a indiqué que vous n’êtes pas venu. Si vous étiez là, dites-le-nous dans Achats.',
  },
  booking_absence_in_review: {
    title: 'Nous examinons la situation',
    body: '{{business}} affirme avoir été sur place. Nous répondons sous 5 jours.',
    bodyGeneric: 'Le prestataire affirme avoir été sur place. Nous répondons sous 5 jours.',
  },
  booking_absence_refunded_buyer: {
    title: 'Remboursement en cours',
    body: 'Vous récupérez le montant payé, frais compris.',
  },
  booking_confirmation_asked: {
    title: 'Tout s’est bien passé ?',
    body: 'Dites-nous dans Achats si la prestation a eu lieu, sous 72 heures.',
  },
  sale_ticket: {
    title: 'Nouvelle vente',
    body_one: '{{count}} billet vendu.',
    body_other: '{{count}} billets vendus.',
  },
  sale_booking: {
    title: 'Nouvelle réservation',
    body_one: '{{offer}} pour {{count}} personne.',
    body_other: '{{offer}} pour {{count}} personnes.',
  },
  sale_claim_opened: {
    title: 'Un client a ouvert une réclamation',
    body: 'Le montant de cette vente est retenu jusqu’à la décision, sous 5 jours.',
  },
  booking_absence_reported: {
    title: 'Le client dit que vous n’êtes pas venu',
    body: 'Répondez sous 2 heures dans les réservations de votre espace. Sans réponse, le client est remboursé et la pénalité de 20 % s’applique.',
  },
  booking_absence_refunded_partner: {
    title: 'Client remboursé',
    body: 'Aucune réponse dans le délai. Le client a été remboursé et la pénalité de 20 % s’applique.',
  },
  booking_confirmation_denied: {
    title: 'Un client a ouvert une réclamation',
    body: 'Le client dit que la prestation n’a pas eu lieu. Le montant est retenu jusqu’à la décision, sous 5 jours.',
  },
  booking_confirmation_refunded_partner: {
    title: 'Client remboursé',
    body: 'L’arrivée n’a pas été confirmée avec le code et le client dit que la prestation n’a pas eu lieu.',
  },
  booking_confirmation_expired_partner: {
    title: 'Client remboursé',
    body: 'L’arrivée n’a pas été confirmée avec le code et le client n’a pas répondu sous 72 heures.',
  },
  partner_day_summary: {
    title: 'Agenda de demain · {{business}}',
    titleGeneric: 'Agenda de demain',
    body: '{{summary}}. Touchez pour voir l’agenda de demain.',
    tours_one: '{{count}} excursion',
    tours_other: '{{count}} excursions',
    transfers_one: '{{count}} transfert',
    transfers_other: '{{count}} transferts',
    rentals_one: '{{count}} location',
    rentals_other: '{{count}} locations',
    entries_one: '{{count}} entrée',
    entries_other: '{{count}} entrées',
    events_one: '{{count}} événement',
    events_other: '{{count}} événements',
    people_one: '{{count}} personne',
    people_other: '{{count}} personnes',
    tickets_one: '{{count}} billet',
    tickets_other: '{{count}} billets',
    withDetail: '{{part}} ({{detail}})',
  },
  partner_slot_soon: {
    title: '{{offer}} à {{time}}',
    body_one:
      '{{count}} personne confirmée · rendez-vous : {{meetingPoint}}. Touchez pour le check-in.',
    body_other:
      '{{count}} personnes confirmées · rendez-vous : {{meetingPoint}}. Touchez pour le check-in.',
    bodyGeneric_one: '{{count}} personne confirmée. Touchez pour le check-in.',
    bodyGeneric_other: '{{count}} personnes confirmées. Touchez pour le check-in.',
  },
  partner_rental_day: {
    title: 'Retraits de location aujourd’hui',
    body_one: '{{offer}} : {{count}} retrait à {{time}}. Touchez pour voir les réservations.',
    body_other:
      '{{offer}} : {{count}} retraits à partir de {{time}}. Touchez pour voir les réservations.',
  },
  partner_gate_soon: {
    title: '{{event}} à {{time}}',
    body_one: 'L’accueil ouvre à {{gateTime}} · {{count}} billet. Touchez pour ouvrir l’accueil.',
    body_other:
      'L’accueil ouvre à {{gateTime}} · {{count}} billets. Touchez pour ouvrir l’accueil.',
  },
  partner_entries_soon: {
    title: '{{offer}} à partir de {{time}}',
    body_one: 'L’accueil ouvre à {{gateTime}} · {{count}} entrée. Touchez pour ouvrir l’accueil.',
    body_other:
      'L’accueil ouvre à {{gateTime}} · {{count}} entrées. Touchez pour ouvrir l’accueil.',
  },
  review_received: {
    title: 'Nouvel avis',
    body_one: '{{user}} a donné {{count}} étoile à {{item}}.',
    body_other: '{{user}} a donné {{count}} étoiles à {{item}}.',
  },
  review_updated: {
    title: 'Avis modifié',
    body_one: '{{user}} a changé sa note pour {{item}} : {{count}} étoile.',
    body_other: '{{user}} a changé sa note pour {{item}} : {{count}} étoiles.',
  },
  plan_expiring: {
    title: 'Votre formule se termine bientôt',
    body_one:
      'La formule de {{listing}} se termine dans {{count}} jour. Renouvelez-la pour garder le badge.',
    body_other:
      'La formule de {{listing}} se termine dans {{count}} jours. Renouvelez-la pour garder le badge.',
  },
  listing_claim_approved: {
    title: 'Annonce approuvée',
    body: '{{listing}} est maintenant à vous. Voyez dans le tableau de bord ce qu’il manque pour vendre.',
  },
  listing_claim_rejected: {
    title: 'Demande refusée',
    body: 'Votre demande de reprise de {{listing}} a été refusée. Voyez le motif dans le tableau de bord.',
  },
  listing_claim_returned: {
    title: 'Annonce rendue à Use Guide',
    body: '{{listing}} est revenue à Use Guide. Contactez le support si vous avez des questions.',
  },
  plan_renewal_failed: {
    title: 'Impossible de renouveler votre formule',
    body: 'La carte a été refusée. Mettez à jour votre moyen de paiement pour garder le badge.',
  },
  sale_daily_digest: {
    title: 'Vos ventes du jour',
    body_one: '{{count}} vente ou réservation aujourd’hui. Voir le détail dans votre espace.',
    body_other: '{{count}} ventes ou réservations aujourd’hui. Voir le détail dans votre espace.',
  },
  purchase_ticket_paid: {
    title: 'Achat confirmé',
    body_one: 'Votre billet pour {{event}} est dans Billets.',
    body_other: 'Vos {{count}} billets pour {{event}} sont dans Billets.',
  },
  purchase_booking_paid: {
    title: 'Réservation confirmée',
    body: '{{offer}}, {{date}}. Le code de sécurité apparaît le jour même.',
  },
  purchase_waiting_tickets: {
    title_one: 'Votre billet vous attend jusqu’à {{until}}',
    title_other: 'Vos billets vous attendent jusqu’à {{until}}',
    body_one: '{{event}} · {{count}} billet. Touchez pour terminer le paiement.',
    body_other: '{{event}} · {{count}} billets. Touchez pour terminer le paiement.',
    bodyGeneric: 'Touchez pour terminer le paiement.',
  },
  purchase_waiting_booking: {
    title: 'Votre réservation vous attend jusqu’à {{until}}',
    body: '{{offer}}. Touchez pour terminer le paiement.',
    bodyGeneric: 'Touchez pour terminer le paiement.',
  },
  purchase_expired: {
    title: 'Achat non finalisé',
    body: 'Le paiement de {{offer}} n’est pas arrivé à temps et la place a été libérée. Vous pouvez acheter à nouveau.',
    bodyGeneric:
      'Le paiement n’est pas arrivé à temps et la place a été libérée. Vous pouvez acheter à nouveau.',
  },
  purchase_late_refund: {
    title: 'Le paiement est arrivé après le délai',
    body: 'Le remboursement de {{amount}} pour {{offer}} a été demandé et arrivera par le même moyen de paiement.',
    bodyGeneric:
      'Le remboursement de {{amount}} a été demandé et arrivera par le même moyen de paiement.',
  },
  purchase_unmatched_refund: {
    title: 'Paiement rendu',
    body: 'Nous avons reçu un montant qui ne correspondait pas à votre achat de {{offer}} et nous avons rendu {{amount}}, par le même moyen de paiement.',
    bodyGeneric:
      'Nous avons reçu un montant qui ne correspondait pas à cet achat et nous avons rendu {{amount}}, par le même moyen de paiement.',
  },
  refund_refused: {
    title: 'La banque a refusé le remboursement',
    body: 'Les {{amount}} de {{offer}} sont revenus chez Use Guide. Touchez pour indiquer où les recevoir par Pix.',
    bodyGeneric:
      'Les {{amount}} de votre remboursement sont revenus chez Use Guide. Touchez pour indiquer où les recevoir par Pix.',
  },
  refund_pix_key_again: {
    title: 'Il nous faut une autre clé Pix',
    body: 'La clé indiquée n’existe pas ou n’est pas à votre nom. Touchez pour en indiquer une autre et recevoir {{amount}} pour {{offer}}.',
    bodyGeneric:
      'La clé indiquée n’existe pas ou n’est pas à votre nom. Touchez pour en indiquer une autre et recevoir {{amount}}.',
  },
  refund_pix_sent: {
    title: 'Remboursement payé par Pix',
    body: '{{amount}} pour {{offer}} ont été envoyés à la clé que vous avez indiquée.',
    bodyGeneric: '{{amount}} ont été envoyés à la clé que vous avez indiquée.',
  },
  refund_accepted: {
    title: 'Le remboursement est parti',
    body: 'Nous avons renvoyé {{amount}} pour {{offer}} et la banque a accepté. La clé Pix n’est plus nécessaire.',
    bodyGeneric:
      'Nous avons renvoyé {{amount}} et la banque a accepté. La clé Pix n’est plus nécessaire.',
  },
  purchase_disputed: {
    title: 'Achat contesté',
    body: '{{offer}} : vous ou le titulaire de la carte avez contesté cet achat auprès de la banque. Il est suspendu jusqu’à la décision.',
    bodyGeneric:
      'Vous ou le titulaire de la carte avez contesté cet achat auprès de la banque. Il est suspendu jusqu’à la décision.',
  },
  purchase_dispute_kept: {
    title: 'Votre achat est de nouveau valable',
    body: 'La banque a clos la contestation de {{offer}}. Tout est comme avant.',
    bodyGeneric: 'La banque a clos la contestation. Tout est comme avant.',
  },
  purchase_dispute_returned: {
    title: 'La banque a remboursé votre achat',
    body: '{{amount}} pour {{offer}} vous ont été rendus par la banque, et l’achat est clos.',
    bodyGeneric: '{{amount}} vous ont été rendus par la banque, et l’achat est clos.',
  },
  sale_disputed: {
    title: 'Vente contestée auprès de la banque',
    body: '{{offer}} · {{amount}}. Voyez ce qui se passe maintenant.',
    bodyGeneric: '{{amount}}. Voyez ce qui se passe maintenant.',
  },
  sale_dispute_won: {
    title: 'La banque a tranché en votre faveur',
    body: 'La vente de {{offer}} est de nouveau valable, et les {{amount}} sont à vous.',
    bodyGeneric: 'La vente est de nouveau valable, et les {{amount}} sont à vous.',
  },
  sale_dispute_penalty: {
    title: 'Pénalité pour une date annulée',
    body: 'La banque a maintenu la vente de {{offer}}. Comme vous avez annulé la date, la pénalité de 20 %, {{amount}}, a été facturée.',
    bodyGeneric:
      'La banque a maintenu la vente. Comme vous avez annulé la date, la pénalité de 20 %, {{amount}}, a été facturée.',
  },
  sale_dispute_covered: {
    title: 'Use Guide a couvert la vente contestée',
    body: 'Les {{amount}} de {{offer}} restent à vous : l’utilisation était prouvée.',
    bodyGeneric: 'Les {{amount}} restent à vous : l’utilisation était prouvée.',
  },
  sale_dispute_lost: {
    title: 'Contestation perdue',
    body: 'Les {{amount}} de {{offer}} sont retournés à l’acheteur. Touchez pour voir la vente.',
    bodyGeneric: 'Les {{amount}} sont retournés à l’acheteur. Touchez pour voir la vente.',
  },
  account_due_document: {
    title: 'Document à envoyer d’ici le {{day}}',
    body: 'Sans lui, {{business}} ne pourra plus vendre. Touchez pour l’envoyer.',
    bodyGeneric: 'Sans lui, les ventes s’arrêtent. Touchez pour l’envoyer.',
  },
  account_due_bank: {
    title: 'Compte bancaire à ajouter d’ici le {{day}}',
    body: 'Sans lui, {{business}} ne pourra plus vendre. Touchez pour l’ajouter.',
    bodyGeneric: 'Sans lui, les ventes s’arrêtent. Touchez pour l’ajouter.',
  },
  account_due_details: {
    title: 'Compte à compléter d’ici le {{day}}',
    body: 'Sinon, {{business}} ne pourra plus vendre. Touchez pour le compléter.',
    bodyGeneric: 'Sinon, les ventes s’arrêtent. Touchez pour le compléter.',
  },
  deposit_refused: {
    title: 'Dépôt refusé par la banque',
    body: '{{amount}}. Corrigez le compte bancaire pour être payé.',
  },
  payout_refused: {
    title: 'Votre versement est bloqué',
    body: '{{amount}}. Il manque des informations à votre compte de versement. Touchez pour le compléter.',
  },
  payout_pix_key: {
    title: 'Nous avons besoin de votre clé Pix',
    body: 'La vente de {{offer}} sera payée par Pix : {{amount}}. Touchez pour indiquer la clé.',
    bodyGeneric: 'Une vente sera payée par Pix : {{amount}}. Touchez pour indiquer la clé.',
  },
  payout_pix_key_again: {
    title: 'Nous avons besoin d’une autre clé Pix',
    body: 'La clé indiquée n’existe pas ou n’est pas au nom de votre entreprise. Touchez pour en indiquer une autre et recevoir {{amount}} de {{offer}}.',
    bodyGeneric:
      'La clé indiquée n’existe pas ou n’est pas au nom de votre entreprise. Touchez pour en indiquer une autre et recevoir {{amount}}.',
  },
  payout_pix_sent: {
    title: 'Vente payée par Pix',
    body: '{{amount}} de {{offer}} ont été envoyés à la clé que vous avez indiquée.',
    bodyGeneric: '{{amount}} ont été envoyés à la clé que vous avez indiquée.',
  },
  ticket_reminder_day: {
    title: 'Votre événement, c’est demain',
    body: '{{event}}, {{date}}. Le code de sécurité apparaît à partir de minuit.',
  },
  ticket_reminder_soon: {
    title: 'Ça commence bientôt',
    body: '{{event}} commence dans moins de 2 heures. Votre billet est dans Billets.',
  },
  booking_reminder_day: {
    title: 'Votre réservation, c’est demain',
    body: '{{offer}}, {{date}}. Le code de sécurité apparaît à partir de minuit.',
  },
  booking_reminder_soon: {
    title: 'C’est bientôt',
    body: '{{offer}} commence dans moins de 2 heures. Le code de sécurité est dans Réservations.',
  },
  review_request: {
    title: 'C’était comment ?',
    body: 'Racontez-nous comment s’est passé {{offer}}. Votre avis aide les autres voyageurs.',
    bodyGeneric: 'Racontez-nous comment ça s’est passé. Votre avis aide les autres voyageurs.',
  },
  review_reply_received: {
    title: 'On a répondu à votre avis',
    body: '{{business}} a répondu à ce que vous avez écrit.',
    bodyGeneric: 'L’établissement a répondu à ce que vous avez écrit.',
  },
  review_report_decided: {
    title: 'Nous avons examiné votre signalement',
    body: 'Merci de nous avoir prévenus. L’examen est terminé.',
  },
  account_username_changed: {
    title: 'Votre @ a changé',
    body: 'Vous êtes maintenant {{username}}. Si ce n’était pas vous, contactez-nous.',
  },
  admin_message: {
    title: '{{title}}',
    body: '{{message}}',
  },
};
