const idline = (code, rest) => `<div class="idline"><b>${code}</b>${I('copy', 16)}<span>· ${rest}</span></div>`;

add('cc1-compra', sheet('Compra', `<div class="h-heading">Festa do Branco</div>${idline('UG-7K4M-9XWR', 'comprada em 5 de dez')}
${gap()}${kvs([['3 ingressos', 'R$ 360,00'], ['Taxa de serviço', 'R$ 9,00'], ['Total pago', 'R$ 369,00']])}
${lbl('Ingressos')}${card(row('ticket', 'Ingresso 1 · Ana Souza', 'UG-7K4M-9XWR-1'), row('ticket', 'Ingresso 2 · Rafael Costa', 'UG-7K4M-9XWR-2'), row('ticket', 'Ingresso 3 · Bia Souza', 'UG-7K4M-9XWR-3'))}`, btn2('Pedir ajuda', 'message-square-text')),
'1 · Compras: um número para a compra toda e um final (-1, -2, -3) para cada ingresso');

add('cc2-ingresso', sheet('Ingresso', `<div class="h-heading">Festa do Branco</div>${idline('UG-7K4M-9XWR-2', 'Ingresso 2 de 3')}
${gap()}<div class="card" style="padding:18px;display:flex;flex-direction:column;align-items:center;gap:12px"><div class="qrbox" style="width:180px;height:180px">${I('qr-code', 150)}</div><div style="font-size:20px;font-weight:700;letter-spacing:.02em">INGR:4F7KX2MP</div><div class="t-meta" style="text-align:center">Mostre só na entrada. Não envie este código a ninguém.</div></div>
${gap()}${kvs([['Nome', 'Rafael Costa'], ['Data', 'sáb, 12 de dez, 22:00']])}`),
'2 · Ingresso: o número da compra em cima; o código da portaria continua outro e continua secreto');

add('cc3-reserva', sheet('Reserva', `<div class="h-heading">Aluguel de quadriciclo</div>${idline('UG-C3PN-8T6J', 'Buggy do Preá')}
${gap()}${kvs([['Retirada', 'sáb, 28 de nov, 08:00'], ['Devolução', 'sáb, 28 de nov, 12:00'], ['Total pago', 'R$ 450,00']])}
${gap()}${card(row('key-round', 'Seu código', 'Mostre ao receber o quadriciclo'))}
${gap()}${btn2('Falar com o parceiro', 'message-square-text')}
<div class="t-caption" style="margin-top:8px;line-height:17px">A mensagem já vai com o número: “Olá! Tenho a compra <span style="white-space:nowrap">UG-C3PN-8T6J</span> no Use Guide.”</div>`),
'3 · Passeio, aluguel, translado e entrada: o mesmo formato de número');

add('cc4-protocolo', sheet('Ajuda', `<div class="h-heading">Festa do Branco</div>${idline('AT-5HQ9-W2RD', 'protocolo do atendimento')}
<div class="t-meta" style="margin-top:2px">Sobre a compra UG-7K4M-9XWR</div>${gap(14)}
<div class="msg us"><div class="w">Você</div>O ingresso 2 não aparece para o Rafael.</div>
<div class="msg them"><div class="w">Use Guide</div>Recebemos seu pedido. Guarde o protocolo <span style="white-space:nowrap">AT-5HQ9-W2RD</span>.</div>`, field('Escreva uma mensagem', 'message-square-text', true, true)),
'4 · Pedir ajuda: o atendimento ganha protocolo próprio e já nasce ligado à compra');

add('cc5-parceiro', sheet('Pedidos', `<div class="h-heading">Festa do Branco</div>${gap()}${field('UG-7K4M-9XWR', 'search', false, true)}
<div class="t-meta" style="margin:12px 0 8px">1 pedido encontrado</div>${card(row('receipt', 'Ana S.', 'UG-7K4M-9XWR', val('3 ingressos')))}
<div class="t-caption" style="margin-top:12px;line-height:17px">Também encontra sem o UG, sem os traços e em letra minúscula.</div>`),
'5 · Parceiro: vê e busca o mesmo número que o comprador lê, em Pedidos, Reservas e Ganhos');

add('cc6-busca', `${home('busca')}${sec('', `${field('ug7k4m9xwr2', 'search', false, true)}${gap(10)}
${lbl('Compra')}${card(row('ticket', 'Festa do Branco', 'UG-7K4M-9XWR · 3 ingressos', dot('paga', 'ok')))}
${lbl('Você buscou o ingresso 2')}${card(row('ticket', 'Ingresso 2 · com @rafa.c', 'UG-7K4M-9XWR-2 · sem check-in'))}
${lbl('Atendimentos desta compra')}${card(row('inbox', 'Ingresso não aparece', 'AT-5HQ9-W2RD', dot('hoje 18h')))}
<div class="t-caption" style="margin-top:12px;line-height:17px">Número da compra, do ingresso ou do atendimento, @, nome, e-mail ou telefone exatos, CNPJ completo.</div>`)}`,
'6 · Console, Busca: o número leva direto à compra, ao ingresso e aos atendimentos dela');

add('cc7-ficha', sheet('Compra', `<div class="h-heading">Festa do Branco</div>${idline('UG-7K4M-9XWR', '@ana.souza')}
${lbl('Pagamento')}${kvs([['Pix', 'R$ 369,00 · pago', 'ok'], ['Repasse ao organizador', 'R$ 324,00 retido', 'warn']])}
${lbl('Ingressos')}${card(row('ticket', '1 · Ana S.', 'sem check-in'), row('ticket', '2 · transferido', 'para @rafa.c em 5 de dez'), row('ticket', '3 · Bia S.', 'sem check-in'))}
${lbl('Atendimentos')}${card(row('inbox', 'AT-5HQ9-W2RD', 'Ingresso não aparece', dot('aberto')))}
<div class="t-caption" style="margin-top:10px;display:flex;gap:6px;align-items:center">${I('eye', 14)} Aberta pelo atendimento AT-5HQ9-W2RD. Fica na Auditoria.</div>`),
'7 · Console, ficha da compra: tudo o que aconteceu com ela, num lugar só');

add('cc8-caso', sheet('Atendimento', `<div class="h-heading">Ingresso não aparece</div>${idline('AT-5HQ9-W2RD', 'Atendimento 1 · você')}
<div style="margin-top:8px">${dot('responder até hoje, 18:00')}</div>
${lbl('Compra')}${card(row('ticket', 'Festa do Branco', 'UG-7K4M-9XWR · R$ 369,00'))}
${lbl('O que o comprador relatou')}${card('<div class="kv"><span class="t-body">“O ingresso 2 não aparece para o Rafael.”</span></div>')}
${lbl('Quem pediu')}${card(row(av('A'), '@ana.souza', 'fez a compra, entrou na conta', '<span class="ok">' + I('circle-check', 18) + '</span>', false))}`, btn('Responder')),
'8 · Console, atendimento: um toque leva à compra; mostra se a pessoa fez a compra');
