/* ───── M · Casos (casos e filas) ───── */
add('ca1-filas', `${home('casos', { tiles: ['inicio', 'casos', 'turnos', 'ferramentas'] })}
${sec('', `${seg(['Minhas filas', 'Todas'], 0)}${lbl('Atendimento')}${card(
  row('inbox', 'Compras · pt-BR', '38 abertos · 12 pessoas', dot('4 em risco')),
  row('inbox', 'Compras · en e fr', '9 abertos · 3 pessoas', dot('no prazo', 'ok')),
  row('inbox', 'Contatos sem compra', '6 abertos · 2 pessoas', dot('no prazo', 'ok')),
)}${lbl('Parceiros')}${card(
  row('cloud-lightning', 'Força maior', '3 abertos', meta('1 dia')),
  row('inbox', 'Pedidos de parceiros', '11 abertos · 4 pessoas', dot('2 atrasados', 'danger')),
)}${lbl('Encaminhados')}${card(row('forward', 'Atendimento 2 · Compras', '7 abertos · 3 pessoas', dot('1 em risco')))}`)}`,
'CA1 · Casos: as filas que o papel enxerga, com quantos casos, quantas pessoas e o prazo');

add('ca2-fila', `${nav('Compras · pt-BR', I('funnel', 22))}<div class="pad">
${pills(['layout-grid', 'Todos'], ['receipt', 'message-square-text', 'ticket', 'map-pinned', 'hand-coins'])}
${seg(['Abertos · 38', 'Meus · 3', 'Aguardando · 5'], 0)}
${card(
  row('receipt', 'Festa do Branco', 'Reclamação · R$ 246,00 · você', dot('hoje 18h')),
  row('receipt', 'Luau da Lagoa', 'Reclamação · R$ 1.230,00 · livre', dot('hoje 20h')),
  row('message-square-text', '@lucas.m', 'Ingresso não chegou · Bruno A.', dot('em 2 h', 'ok')),
  row('ticket', '@marie.d', 'Transferência de ingresso · livre', dot('em 5 h', 'ok')),
  row('map-pinned', 'Passeio de buggy', 'Prestador não veio · livre', dot('atrasado', 'danger')),
  row('message-square-text', '@joao.p', 'Cobrança em dobro · Elisa T.', dot('amanhã', 'ok')),
  row('receipt', 'Trilhas de Jeri', 'Reclamação · R$ 180,00 · livre', dot('2 dias', 'ok')),
)}</div>`,
'CA2 · Fila: casos por prazo, com quem está cuidando; filtro por tipo nas pílulas da D43');

add('ca3-caso', sheet('Reclamação', `<div class="h-heading">Festa do Branco</div><div class="t-caption" style="margin-top:2px">Caso #C-48190 · pedido #vdV5jh456n · Atendimento 1 · você</div>
<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${dot('decidir até hoje, 18:00')}${tag('Sua alçada: até R$ 500,00')}</div>
${lbl('O que o comprador relatou')}${card(kv('Motivo', 'Não aconteceu'), '<div class="kv"><span class="t-body">“Cheguei às 23h e a portaria estava fechada.”</span></div>')}
${lbl('A compra')}${kvs([['Pago (Pix)', 'R$ 246,00'], ['2 ingressos', 'R$ 240,00'], ['Taxa de serviço', 'R$ 6,00'], ['Check-in', 'nenhum ingresso usado'], ['Repasse ao organizador', 'R$ 216,00 retido', 'warn']])}
${lbl('Neste evento')}${card(row('receipt', '3 reclamações abertas', 'Mesmo motivo · 0 check-ins'))}`,
btn('Decidir'), I('ellipsis', 22)),
'CA3 · Caso: o que aconteceu, o dinheiro, a camada de quem cuida e a alçada dela');

add('ca3b-acoes', half(`<div class="t-title" style="margin-bottom:10px">Festa do Branco</div>${card(
  row('forward', 'Encaminhar', 'Para outra camada ou equipe'),
  row('message-square-text', 'Pedir informação', 'Ao comprador ou ao organizador'),
  row('pencil', 'Nota interna', 'Só a equipe vê'),
  row('rotate-ccw-clock', 'Histórico do caso', '6 passos'),
)}`),
'CA3b · Menu "…" do caso: encaminhar, pedir informação, nota e histórico (meia folha)');

add('ca4-historico', sheet('Histórico do caso', tl([
  ['Caso aberto pelo comprador', 'sáb, 5 de dez, 23:40 · pelo app'],
  ['Repasse retido', 'automático · R$ 216,00'],
  ['Entrou na fila Compras · pt-BR', 'prazo de 5 dias'],
  ['Pego por Bruno A. · Atendimento 1', 'dom, 6 de dez, 09:12'],
  ['Pediu informação ao organizador', 'resposta até seg, 18:00'],
  ['Organizador respondeu', 'dom, 6 de dez, 15:30 · 2 fotos'],
  ['Devolvido à fila no fim do turno', 'dom, 6 de dez, 16:00'],
  ['Pego por você', 'hoje, 10:41'],
])),
'CA4 · Histórico: cada passo, quem fez e quando; nada se apaga');

add('ca5-notas', sheet('Notas internas', `${card(
  '<div class="kv" style="display:block"><div class="t-meta">Bruno A. · dom, 09:20</div><div class="t-body" style="margin-top:4px">Outros 2 compradores relatam portaria fechada. Pedi a versão do organizador.</div></div>',
  '<div class="kv" style="display:block"><div class="t-meta">Bruno A. · dom, 15:35</div><div class="t-body" style="margin-top:4px">Organizador diz que abriu às 23h30. As fotos não mostram horário.</div></div>',
)}${gap()}${note('Notas são da equipe e ficam no registro. Não escreva CPF, cartão ou dado de saúde.', '', 'lock-keyhole')}`,
field('Escreva uma nota', 'pencil', true, true)),
'CA5 · Notas internas: passagem de turno e contexto, nunca vistas pelo comprador ou parceiro');

add('ca6-decidir', sheet('Decidir', `${radio(true, 'Reembolso integral', 'R$ 246,00 ao comprador, com a taxa de serviço.')}
${radio(false, 'Reembolso parcial', 'Você define o valor; sai da parte do organizador.')}
${radio(false, 'Não procede', 'O repasse de R$ 216,00 é liberado.')}
${card(swrow('Cobrar a multa de 20%', 'Só quando o serviço não aconteceu'))}
${lbl('Motivo')}${chips('Serviço não aconteceu', ['Serviço não aconteceu', 'Diferente do anunciado', 'Check-in prova o serviço', 'Prova insuficiente', 'Outro'])}
${lbl('Nota (opcional, só no registro)')}${area('Ex.: portaria fechada, confirmado por 3 compradores')}`,
btn('Confirmar decisão')),
'CA6 · Decidir dentro da alçada: saídas do servidor e motivo de lista fechada (regra 2)');

add('ca7-pedir-aprovacao', sheet('Decidir', `${radio(true, 'Reembolso integral', 'R$ 1.230,00 ao comprador, com a taxa de serviço.')}
${radio(false, 'Reembolso parcial', 'Você define o valor.')}${radio(false, 'Não procede', 'O repasse é liberado.')}
${lbl('Motivo')}${chips('Serviço não aconteceu', ['Serviço não aconteceu', 'Diferente do anunciado', 'Outro'])}${gap()}
${note('R$ 1.230,00 passa da sua alçada (R$ 500,00). A decisão fica guardada como está e vai para um Líder de atendimento aprovar. Você é avisado.', 'warnb', 'clipboard-check')}`,
btn('Pedir aprovação', 'send')),
'CA7 · Acima da alçada: a decisão vira pedido de aprovação, sem executar nada (quatro olhos, regra 8)');

add('ca8-aprovacoes', `${toolTop('casos')}<div class="pad" style="margin-top:14px">${seg(['Para aprovar · 3', 'Minhas · 1'], 0)}${card(
  row('receipt', 'Luau da Lagoa', 'Reembolso integral · R$ 1.230,00 · Diego S.', dot('há 20 min')),
  row('landmark', 'Jeri Transfer', 'Perdoar dívida · R$ 96,00 · Elisa T.', dot('há 2 h')),
  row('hand-coins', '@marie.d', 'Reembolso parcial · R$ 640,00 · Bruno A.', dot('há 3 h')),
)}${gap()}${note('Só aparecem as decisões que a sua alçada cobre e que não foram propostas por você.', '', 'circle-exclamation-point')}</div>`,
'CA8 · Aprovações: a fila de quem aprova; ninguém aprova o que propôs');

add('ca9-aprovar', sheet('Aprovar decisão', `<div class="h-heading">Luau da Lagoa</div><div class="t-caption" style="margin-top:2px">Proposta por Diego S. · Atendimento 1 · há 20 min</div>
${lbl('O que vai acontecer')}${kvs([['Reembolso ao comprador', 'R$ 1.230,00'], ['dos quais taxa de serviço', 'R$ 30,00'], ['Repasse ao organizador', 'não sai'], ['Multa do organizador', 'não'], ['Motivo', 'Serviço não aconteceu']])}
${lbl('Nota de quem propôs')}<div class="t-body">10 compradores relatam que o luau foi cancelado na hora, sem aviso no app.</div>
${gap()}<div class="tbtn" style="padding:4px 0;color:var(--danger)">Recusar com motivo</div>`,
btn('Aprovar e executar')),
'CA9 · Aprovar: mostra exatamente o que será executado; recusar pede motivo e devolve ao autor');

add('ca10-encaminhar', sheet('Encaminhar', `${lbl('Para', '')}${radio(true, 'Atendimento 2 · Compras', 'Casos difíceis, valores maiores')}${radio(false, 'Confiança', 'Suspeita de fraude ou golpe')}${radio(false, 'Financeiro', 'Dinheiro que não saiu ou não bate')}${radio(false, 'Jurídico', 'Procon, processo ou imprensa')}
${lbl('Por quê')}${chips('Valor acima da alçada', ['Valor acima da alçada', 'Partes discordam', 'Suspeita de fraude', 'Outro'])}
${lbl('Nota')}${area('Organizador e 3 compradores contam versões diferentes.', true)}`,
btn('Encaminhar', 'forward')),
'CA10 · Encaminhar: escolhe a camada ou equipe e o motivo; o prazo continua contando e você acompanha');

add('ca11-pedir-info', sheet('Pedir informação', `${lbl('Para')}${seg(['Organizador', 'Comprador'], 0)}
${lbl('Pergunta')}${area('A portaria abriu em que horário? Envie fotos ou vídeo com horário, se tiver.', true)}
${lbl('Prazo para responder')}${chips('24 h', ['12 h', '24 h', '48 h'])}${gap()}
${note('O caso fica em "Aguardando". O prazo de 5 dias da reclamação continua contando. Sem resposta, você decide com o que tem.', '', 'hourglass')}`,
btn('Enviar pergunta', 'send')),
'CA11 · Pedir informação: vai pelo app (aviso e conversa), sem revelar e-mail ou telefone');

add('ca12-atribuir', sheet('Atribuir', `${field('Buscar pessoa da equipe', 'search', true, true)}${lbl('On-line na fila Compras · pt-BR')}${card(
  row(av('B'), 'Bruno A.', 'Atendimento 2 · pt-BR, en · 4 casos', dot('disponível', 'ok'), false),
  row(av('E'), 'Elisa T.', 'Atendimento 1 · pt-BR · 6 casos', dot('disponível', 'ok'), false),
  row(av('F'), 'Fábio L.', 'Atendimento 1 · pt-BR, fr · 2 casos', dot('pausa'), false),
)}${gap()}${note('Aparecem só pessoas cujo papel cobre este caso e a alçada dele.', '', 'circle-exclamation-point')}`,
btn('Atribuir a Bruno A.')),
'CA12 · Atribuir (Líder): só a quem tem papel, idioma e alçada para o caso');

add('ca13-nao-posso', half(`<div class="h-heading">Não posso atender este caso</div><div class="t-meta" style="margin:6px 0 12px">Ele volta para o topo da fila, para outra pessoa.</div>
${chips('Envolve alguém que conheço', ['Envolve alguém que conheço', 'Idioma que não falo', 'Precisa de outra camada'])}`, btn2('Devolver à fila')),
'CA13 · Devolver um caso pego pelo "Próximo caso", com motivo; conflito declarado já é bloqueado antes');

add('ca14-registrar', sheet('Registrar contato', `${lbl('Por onde a pessoa falou')}${chips('WhatsApp', ['WhatsApp', 'E-mail ajuda@', 'Telefone', 'Rede social'])}
${lbl('Quem é')}${card(row(av('L'), '@lucas.m', 'Achado pelo e-mail exato', '', false))}
${lbl('Sobre qual compra')}${card(row('ticket', 'Festa do Branco · 1 ingresso', '#pX81mm2 · 5 de dez'))}
${lbl('Assunto')}${chips('Ingresso não chegou', ['Ingresso não chegou', 'Cobrança', 'Cancelar', 'Outro'])}
${lbl('Resumo')}${area('Pede o ingresso por WhatsApp; diz que não recebeu o aviso.', true)}`,
btn('Criar caso')),
'CA14 · Registrar contato de fora do app (WhatsApp e ajuda@ da D25) como caso, ligado à pessoa e à compra');

add('ca15-resposta', sheet('Responder', `<div class="msg them"><div class="w">@lucas.m</div>Não recebi meu ingresso da Festa do Branco.</div>
${lbl('Respostas prontas', 'Todas')}${card(
  row('message-square-text', 'Ingresso em Meus ingressos', 'pt-BR · en · fr'),
  row('message-square-text', 'Pix ainda em análise', 'pt-BR · en · fr'),
  row('message-square-text', 'Como transferir um ingresso', 'pt-BR · en · fr'),
)}${lbl('Mensagem')}${area('Oi, Lucas! O pagamento foi confirmado às 14:06 e o ingresso está em Meus ingressos, no Perfil.', true)}`,
btn('Enviar', 'send')),
'CA15 · Responder com resposta pronta no idioma da pessoa; a mensagem chega na conversa do caso (AP2)');

add('ca16-contestacao', sheet('Contestação', `<div class="h-heading">Buggy do Preá</div><div class="t-caption" style="margin-top:2px">Caso #C-48012 · reserva #Rb81kq0 · Financeiro</div>
<div style="margin-top:8px">${dot('responder no Stripe até 13 de dez')}</div>
${lbl('O banco do comprador diz')}${kvs([['Motivo', 'Serviço não recebido'], ['Valor contestado', 'R$ 380,00'], ['Repasse', 'retido', 'warn']])}
${lbl('Provas que o Use Guide tem')}${card(
  row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Check-in às 08:04', 'Código PASS conferido pelo prestador', '', false),
  row('<span class="ok">' + I('circle-check', 18) + '</span>', '"Cheguei" às 07:51', 'Com localização no ponto de encontro', '', false),
  row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Termos de compra aceitos', 'versão 2026-11-03', '', false),
)}`, btn('Baixar pacote de provas', 'download')),
'CA16 · Contestação: prazo do Stripe e as provas do app reunidas; a resposta é enviada no Stripe (ponto 7)');

add('ca17-reembolso-falhou', sheet('Reembolso não saiu', `<div class="h-heading">Buggy do Preá</div><div class="t-caption" style="margin-top:2px">Caso #C-48221 · reserva #Rb92zq1 · Financeiro</div>
${lbl('O que o Stripe disse')}${kvs([['Valor', 'R$ 380,00'], ['Meio', 'cartão final 4242'], ['Erro', 'cartão cancelado pelo banco', 'danger'], ['Tentativas', '1 · hoje, 09:14']])}
${gap()}${note('Tentar de novo usa a mesma chave de idempotência: não há risco de reembolsar duas vezes.', '', 'refresh-cw')}
${gap(8)}<div class="tbtn" style="padding:4px 0">Encaminhar ao Aprovador financeiro</div>`, btn('Tentar de novo', 'refresh-cw')),
'CA17 · Falha de reembolso vira caso (ponto 5): tentar de novo é seguro; o resto sobe de camada');

add('ca18-forca-maior', sheet('Força maior', `<div class="h-heading">Jeri Kite Fest</div><div class="t-caption" style="margin-top:2px">Caso #C-47980 · Jeri Eventos · Parcerias</div>
${lbl('O que o organizador declarou')}${kvs([['Motivo', 'Vento acima do limite'], ['Data', 'sáb, 5 de dez'], ['Vendido', 'R$ 12.000,00 · 48 ingressos'], ['Multa suspensa', 'R$ 2.400,00', 'warn']])}
${lbl('Provas')}${card(row('file-text', 'aviso-capitania.pdf', 'Abre só aqui, sem baixar'), row('image', 'foto-praia.jpg', '5 de dez, 14:10'))}
${lbl('Reagendamento oferecido')}${kvs([['Nova data', 'sáb, 12 de dez'], ['Aceitaram', '31 de 48'], ['Pediram reembolso', '9']])}`, btn('Decidir')),
'CA18 · Força maior: declaração, provas privadas, reagendamento; aprovar cancela a multa (D16)');

add('ca19-conflito', `${home('casos')}${sec('', `<div style="text-align:center;padding:36px 8px 0"><div class="brand" style="margin:0 auto;width:56px;height:56px">${I('ban', 26)}</div>
<div class="t-title" style="margin-top:14px">Este caso não é para você</div><div class="t-meta" style="margin-top:6px">Ele envolve Pousada Vila Preá, que você declarou como seu negócio. Já voltou para a fila, sem ninguém ver seus dados.</div></div>${gap(20)}${btn('Próximo caso', 'circle-play')}`)}`,
'CA19 · Conflito de interesse: o console nunca entrega caso ligado a conta ou negócio declarado (regra 8)');

add('ca20-decidido', sheet('Reclamação', `<div class="h-heading">Festa do Branco</div><div class="t-caption" style="margin-top:2px">Caso #C-48190 · decidido hoje, 10:48</div>
<div style="margin-top:8px">${dot('Reembolso integral', 'ok')}</div>
${lbl('O que foi feito')}${kvs([['Reembolso', 'R$ 246,00 · Pix · enviado'], ['Repasse', 'cancelado'], ['Multa do organizador', 'R$ 48,00 · vence amanhã'], ['Motivo', 'Serviço não aconteceu'], ['Decidido por', 'você · Atendimento 1']])}
${lbl('Avisos enviados')}${card(row('bell', 'Comprador', 'Reembolso a caminho', '', false), row('bell', 'Organizador', 'Reclamação procedente e multa', '', false))}
${gap()}<div class="tbtn" style="padding:4px 0">Reabrir com motivo</div>`),
'CA20 · Caso decidido: o que foi executado e avisado; reabrir só com motivo, e fica na Auditoria');
