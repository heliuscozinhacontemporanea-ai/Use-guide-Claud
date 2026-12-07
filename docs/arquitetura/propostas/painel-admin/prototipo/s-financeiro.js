/* ───── A · Financeiro (dinheiro) ───── */
add('fi1-financeiro', `${home('financeiro', { tiles: ['inicio', 'financeiro', 'busca', 'ferramentas'], badges: { financeiro: 5 } })}
${sec('', `${seg(['Hoje', 'Semana', 'Mês'], 0)}${stats(stat('Repasses que saem', 'R$ 3.240,00', '4 vendas · 3 CNPJs'), stat('Retidos', 'R$ 1.244,00', '4 reclamações · 1 contestação'), stat('Reembolsos', 'R$ 626,00', '1 pendente · 1 falhou', 'warn'), stat('Dívidas vencidas', 'R$ 96,00', '1 CNPJ bloqueado'))}
${gap()}${card(row('arrow-right-left', 'Repasses', 'Agendados, retidos, enviados e falhas'), row('landmark', 'Dívidas', '2 CNPJs'), row('hand-coins', 'Reembolsos', 'Pendentes, falhas e enviados'), row('credit-card', 'Contestações', '1 aberta · 13 de dez'), row('git-compare', 'Conciliação', 'Stripe e Use Guide batem', dot('ok', 'ok')), row('building-complex', 'Contas conectadas', '1 com pendência'), row('percent', 'Receita e taxas', 'Por produto e mês'))}`)}`,
'FI1 · Financeiro: o dinheiro do dia e as listas de repasses, dívidas, reembolsos e contestações');

add('fi2-repasses', page('Repasses', `${seg(['Hoje · 4', 'Agendados', 'Retidos', 'Falharam'], 0)}${card(
  row('arrow-right-left', 'Buggy do Preá', 'Passeio 28 de nov · CNPJ ***/0001-**', `${val('R$ 382,50')}${meta('12:00')}`),
  row('arrow-right-left', 'Quadri Jeri', 'Aluguel 4 a 5 de dez · 2 reservas', `${val('R$ 1.020,00')}${meta('12:00')}`),
  row('arrow-right-left', 'Pousada Vila Preá', 'Entrada 4 de dez · 6 pessoas', `${val('R$ 459,00')}${meta('15:00')}`),
  row('arrow-right-left', 'Jeri Transfer', 'Translado 4 de dez · dívida abatida', `${val('R$ 1.378,50')}${meta('18:00')}`),
)}${gap()}${note('O job transfere 48 h depois do fim do serviço. Ninguém no console adianta um repasse.', '', 'lock-keyhole')}`),
'FI2 · Repasses: o que sai hoje e quando; o console só consulta, quem transfere é o job');

add('fi3-repasse', sheet('Repasse', `<div class="h-heading">Jeri Transfer</div><div class="t-caption" style="margin-top:2px">Translado · reserva #Tq7r2a · CNPJ **.***.***/0001-**</div>
${lbl('Conta')}${kvs([['Venda', 'R$ 1.740,00'], ['Taxa da plataforma (15%)', '− R$ 261,00'], ['Dívida abatida', '− R$ 100,50'], ['Repasse', 'R$ 1.378,50']])}
${lbl('Quando')}${kvs([['Fim do serviço', '4 de dez, 18:00'], ['Liberado em', '6 de dez, 18:00 (+ 48 h)'], ['Retenções', 'nenhuma']])}
${lbl('Stripe')}${kvs([['Transferência', 'tr_3Qx…9Lk'], ['Venda de origem', 'ch_3Qw…2Pa'], ['Chave', 'payout_entry_Tq7r2a']])}`),
'FI3 · Repasse: a conta em centavos vinda do servidor, as datas e as referências do Stripe');

add('fi4-dividas', page('Dívidas', `${seg(['Vencidas · 1', 'A vencer · 1', 'Quitadas'], 0)}${card(
  row('landmark', 'Jeri Transfer', 'Contestação perdida sem check-in', `${val('R$ 96,00')}${dot('bloqueado', 'danger')}`),
)}${lbl('A vencer')}${card(row('landmark', 'Davi Produções', 'Multa · reclamação #C-48190', `${val('R$ 48,00')}${dot('amanhã')}`))}
${gap()}${note('Dívida vencida bloqueia novas vendas do CNPJ e é abatida dos repasses.', '', 'circle-exclamation-point')}`),
'FI4 · Dívidas por CNPJ: vencidas bloqueiam vendas; os repasses abatem');

add('fi5-divida', sheet('Dívida', `<div class="h-heading">Jeri Transfer</div><div class="t-caption" style="margin-top:2px">Contestação perdida · reserva #Tq2m8b · desde 30 de nov</div>
${gap()}${kvs([['Origem', 'R$ 196,50'], ['Abatido de repasses', '− R$ 100,50'], ['Em aberto', 'R$ 96,00', 'danger'], ['Novas vendas', 'bloqueadas']])}
${lbl('O parceiro enviou')}${card(row('file-text', 'recibo-translado.pdf', 'Prova do serviço fora do app'))}
${gap()}${note('Perdoar é da sua alçada até R$ 200,00. Acima disso vai para o Aprovador financeiro.', '', 'clipboard-check')}`,
btn('Perdoar com motivo')),
'FI5 · Dívida: origem, abatimentos e perdão com prova fora do app (D16), dentro da alçada');

add('fi6-reembolsos', page('Reembolsos', `${seg(['Pendentes · 1', 'Falharam · 1', 'Enviados'], 1)}${card(
  row('hand-coins', 'Buggy do Preá', 'cartão cancelado pelo banco · caso #C-48221', `${val('R$ 380,00')}${dot('falhou', 'danger')}`),
)}${gap()}${note('Pendente no Stripe não é reembolso feito: o comprador só recebe o aviso quando o Stripe confirma.', '', 'hourglass')}`),
'FI6 · Reembolsos pelo estado do Stripe; falha abre caso (CA17)');

add('fi7-contestacoes', page('Contestações', `${seg(['Abertas · 1', 'Ganhas', 'Perdidas'], 0)}${card(
  row('credit-card', 'Buggy do Preá', 'Serviço não recebido · com check-in', `${val('R$ 380,00')}${dot('13 de dez')}`),
)}${gap()}${note('Com check-in, a plataforma contesta e, se perder, absorve. Sem check-in, vira dívida do CNPJ.', '', 'scale')}`),
'FI7 · Contestações com o prazo do Stripe e a regra de quem paga');

add('fi8-conciliacao', page('Conciliação', `${seg(['Ontem', '7 dias', 'Mês'], 1)}${kvs([['Recebido no Stripe', 'R$ 42.310,00'], ['Pedidos pagos no Use Guide', 'R$ 42.310,00'], ['Reembolsos no Stripe', 'R$ 1.876,00'], ['Reembolsos no Use Guide', 'R$ 1.496,00', 'warn']])}
${lbl('Diferenças')}${card(row('git-compare', 'Reembolso sem caso', 're_3Qz…7Hh · R$ 380,00 · feito no Dashboard', dot('abrir caso', 'danger')))}
${gap()}${note('Reembolso feito direto no Dashboard do Stripe aparece aqui como diferença e vira caso do Financeiro.', '', 'circle-exclamation-point')}`),
'FI8 · Conciliação diária Stripe × Use Guide; diferença vira caso');

add('fi9-contas', page('Contas conectadas', `${pills(['layout-grid', 'Todas'], [], ['Com pendência', 'Bloqueadas'])}${card(
  row('building-complex', 'Buggy do Preá', 'CNPJ ***/0001-** · recebe e repassa', dot('ok', 'ok')),
  row('building-complex', 'Lucas Kite School', 'Stripe pede comprovante de endereço', dot('pendência')),
  row('building-complex', 'Jeri Transfer', 'dívida vencida', dot('bloqueada', 'danger')),
)}`),
'FI9 · Contas Stripe Connect por documento: pronta, pendência ou bloqueada');

add('fi10-receita', page('Receita e taxas', `${seg(['Novembro', 'Outubro', 'Ano'], 0)}${kvs([['Vendido', 'R$ 61.820,00'], ['Taxa da plataforma', 'R$ 7.214,00'], ['Taxa de serviço (ingressos)', 'R$ 1.287,00'], ['Tarifas do Stripe', '− R$ 2.402,00'], ['Receita líquida', 'R$ 6.099,00', 'ok']])}
${lbl('Por produto')}${card(row('ticket', 'Ingressos', '429 · 10% + R$ 3,00', val('R$ 3.390,00'), false), row('map-pinned', 'Passeios', '118 · 15%', val('R$ 2.710,00'), false), row('key-round', 'Aluguéis e translados', '74 · 15%', val('R$ 2.401,00'), false))}`),
'FI10 · Receita e taxas por produto, com as tarifas do Stripe pagas pela plataforma (D14)');
