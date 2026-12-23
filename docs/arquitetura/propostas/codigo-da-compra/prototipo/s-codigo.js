const nb = (t) => `<span style="white-space:nowrap">${t}</span>`;
const num = (code, desc) => `<div class="idline"><b>${code}</b>${I('copy', 16)}</div><div class="t-meta">${desc}</div>`;

add('cc1-compra', sheet('Compra', `<div class="h-heading">Festa do Branco</div>${num('UG-7K4M-9XWR', 'Comprada em 5 de dez')}
${gap()}${kvs([['3 ingressos', 'R$ 360,00'], ['Taxa de serviço', 'R$ 9,00'], ['Total pago', 'R$ 369,00']])}
${lbl('Ingressos')}${card(row('ticket', 'Ingresso 1 · Ana Souza', 'UG-7K4M-9XWR-1'), row('ticket', 'Ingresso 2 · Rafael Costa', 'UG-7K4M-9XWR-2'), row('ticket', 'Ingresso 3 · Bia Souza', 'UG-7K4M-9XWR-3'))}`, btn2('Pedir ajuda', 'message-square-text')),
'1 · Compra: o número sozinho com o botão de copiar, e a descrição embaixo');

add('cc2-ingresso', sheet('Ingresso', `<div class="h-heading">Festa do Branco</div>${num('UG-7K4M-9XWR-2', 'Ingresso 2 de 3')}
${gap()}<div class="card" style="padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px"><div class="qrbox" style="width:170px;height:170px">${I('qr-code', 140)}</div><div class="t-meta" style="display:flex;gap:6px;align-items:center;margin-top:4px">${I('lock', 14)}Código de segurança</div><div style="font-size:20px;font-weight:700;letter-spacing:.02em">INGR:4F7KX2MP</div><div class="t-meta" style="text-align:center">Mostre só na entrada. Não envie este código a ninguém.</div></div>
${gap()}${kvs([['Nome', 'Rafael Costa'], ['Data', 'sáb, 12 de dez, 22:00']])}`),
'2 · Ingresso: o código da portaria passa a se chamar Código de segurança, com cadeado');

add('cc3-reserva', sheet('Reserva', `<div class="h-heading">Aluguel de quadriciclo</div>${num('UG-C3PN-8T6J', 'Buggy do Preá')}
${gap()}${kvs([['Retirada', 'sáb, 28 de nov, 08:00'], ['Devolução', 'sáb, 28 de nov, 12:00'], ['Total pago', 'R$ 450,00']])}
${gap()}${card(row('lock', 'Código de segurança', 'Mostre ao receber o quadriciclo'))}
${gap()}${btn2('Falar com o parceiro', 'message-square-text')}
<div class="t-caption" style="margin-top:8px;line-height:17px">A mensagem já vai com o número: “Olá! Tenho a compra ${nb('UG-C3PN-8T6J')} no Use Guide.”</div>`),
'3 · Reserva: o mesmo desenho em passeio, aluguel, translado e entrada de atração');

add('cc4-protocolo', sheet('Ajuda', `<div class="h-heading">Festa do Branco</div>${num('AT-5HQ9-W2RD', `Protocolo do atendimento, sobre a compra ${nb('UG-7K4M-9XWR')}`)}${gap(14)}
<div class="msg us"><div class="w">Você</div>O ingresso 2 não aparece para Rafael.</div>
<div class="msg them"><div class="w">Use Guide</div>Recebemos seu pedido. A resposta chega aqui, com um aviso no app.</div>`, field('Escreva uma mensagem', 'message-square-text', true, true)),
'4 · Atendimento: protocolo próprio, já ligado à compra');

add('cc5-parceiro', sheet('Pedidos', `<div class="h-heading">Festa do Branco</div>${gap()}${field('UG-7K4M-9XWR', 'search', false, true)}
<div class="t-meta" style="margin:12px 0 8px">1 pedido encontrado</div>${card(row('receipt', 'Ana S.', 'UG-7K4M-9XWR', val('3 ingressos')))}
<div class="t-caption" style="margin-top:12px;line-height:17px">Também encontra sem o UG, sem os traços e em letra minúscula.</div>`),
'5 · Parceiro: vê e busca o mesmo número que o comprador lê, em Pedidos, Reservas e Ganhos');

add('cc6-busca', `${home('busca')}${sec('', `${field('ug7k4m9xwr2', 'search', false, true)}${gap(10)}
${lbl('Compra')}${card(row('ticket', 'Festa do Branco', 'UG-7K4M-9XWR · 3 ingressos', dot('paga', 'ok')))}
${lbl('Você buscou o ingresso 2')}${card(row('ticket', 'Ingresso 2 · com @ana.souza', 'UG-7K4M-9XWR-2 · nunca transferido'))}
${lbl('Atendimentos desta compra')}${card(row('inbox', 'Ingresso não aparece', 'AT-5HQ9-W2RD', dot('hoje 18h')))}
<div class="t-caption" style="margin-top:12px;line-height:17px">Número da compra, do ingresso ou do atendimento, @, nome, e-mail ou telefone exatos, CNPJ completo.</div>`)}`,
'6 · Console, Busca: o número leva direto à compra, ao ingresso e aos atendimentos dela');

add('cc7-ficha', sheet('Compra', `<div class="h-heading">Festa do Branco</div>${num('UG-7K4M-9XWR', 'Comprada por @ana.souza')}
${lbl('Pagamento')}${kvs([['Pix', 'R$ 369,00 · pago', 'ok'], ['Repasse ao organizador', 'R$ 324,00 retido', 'warn']])}
${lbl('Ingressos')}${card(row('ticket', '1 · Ana S.', 'com @ana.souza'), row('ticket', '2 · Rafael C.', 'com @ana.souza · nunca transferido'), row('ticket', '3 · Bia S.', 'com @bia.souza desde 6 de dez'))}
${lbl('Atendimentos')}${card(row('inbox', 'AT-5HQ9-W2RD', 'Ingresso não aparece', dot('aberto')))}
<div class="t-caption" style="margin-top:10px;display:flex;gap:6px;align-items:center">${I('eye', 14)} Leitura registrada na Auditoria.</div>`),
'7 · Console, ficha da compra: com quem está cada ingresso, o dinheiro e os atendimentos');

add('cc8-caso', sheet('Atendimento', `<div class="h-heading">Ingresso não aparece</div>${num('AT-5HQ9-W2RD', 'Atendimento 1 · com você')}
<div style="margin-top:8px">${dot('responder até hoje, 18:00')}</div>
${lbl('O que o comprador relatou')}${card('<div class="kv"><span class="t-body">“O ingresso 2 não aparece para Rafael.”</span></div>')}
${lbl('O que o sistema encontrou')}${card(row('search-check', 'Ingresso 2 nunca foi transferido', 'Está com @ana.souza, quem comprou', '', false), row('send', 'Pode transferir até sáb, 18:00', '4 h antes do início', '', false))}
${lbl('Compra')}${card(row('ticket', 'Festa do Branco', 'UG-7K4M-9XWR · R$ 369,00'))}`, btn('Responder')),
'8 · Console, atendimento: o sistema já aponta a causa, com os dados da compra');

add('cc9-motivo', sheet('Pedir ajuda', `<div class="h-heading">O que aconteceu?</div><div class="t-meta">Festa do Branco · ${nb('UG-7K4M-9XWR')}</div>${gap()}
${card(row('ticket', 'Ingresso não aparece'), row('credit-card', 'Pagamento ou cobrança'), row('rotate-ccw', 'Cancelamento ou reembolso'), row('store', 'Problema com o organizador'), row('circle-question-mark', 'Outro assunto'))}`),
'9 · Comprador: escolhe o assunto na própria compra, sem digitar número');

add('cc10-resposta', sheet('Pedir ajuda', `<div class="h-heading">O ingresso 2 ainda está com você</div>
<div class="t-body" style="margin-top:8px;color:var(--muted)">O nome na compra não transfere o ingresso. Rafael só vê o ingresso no app depois que você transferir pelo @ ou por um link.</div>
${gap(16)}${card(row('ticket', 'Ingresso 2 · Rafael Costa', 'UG-7K4M-9XWR-2', '', false))}`, `${btn('Transferir ingresso 2', 'send')}${gap(10)}${btn2('Falar com o atendimento', 'message-square-text')}`),
'10 · Comprador: o app encontra a causa e resolve na hora; se não servir, vira atendimento');

add('cc11-responder', sheet('Responder', `<div class="t-meta">Para @ana.souza, no app</div>${gap(8)}
${chips('Não transferido', ['Não transferido', 'Link vencido'])}${gap(10)}
${area(`O ingresso 2 ainda está com você. Para Rafael ver no app, abra o ingresso, toque em Transferir e informe o @. Sem conta no Use Guide? Crie um link, que vale 30 minutos. Se entrarem juntos, você também pode mostrar os QR Codes na entrada.`, true)}
${lbl('Depois de responder')}${radio(true, 'Aguardar o comprador', 'Volta para você se houver resposta')}${radio(false, 'Resolver', 'Reabre se responder em até 7 dias')}`, btn('Enviar resposta')),
'11 · Console: resposta pronta para a causa encontrada, que a pessoa pode ajustar');

add('cc12-resolvido', sheet('Atendimento', `<div class="h-heading">Ingresso não aparece</div>${num('AT-5HQ9-W2RD', 'Resolvido em 18 min')}
${lbl('O que aconteceu')}${tl([['Pedido de ajuda', '@ana.souza · 14:02'], ['Causa: nunca transferido', 'sistema · 14:02'], ['Resposta enviada', 'Atendimento 1 · 14:09'], ['Ingresso 2 transferido', 'para @rafa.c · 14:16'], ['Resolvido com orientação', 'Atendimento 1 · 14:20']])}
<div class="t-caption" style="margin-top:4px;line-height:17px">Reabre se o comprador responder até 14 de dez.</div>`),
'12 · Console: o histórico mostra o que resolveu; nada se apaga');
