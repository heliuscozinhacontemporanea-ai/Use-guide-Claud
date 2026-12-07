/* ───── E · Entrada e conta da equipe ───── */
add('en1-entrar', `<div style="padding:120px 24px 0;text-align:center"><div class="brand" style="margin:0 auto;width:64px;height:64px;border-radius:18px">${I('briefcase-business', 30)}</div>
<div class="h-display" style="margin-top:18px">Use Guide</div><div class="t-meta" style="font-size:15px;margin-top:4px">Console da equipe</div></div>
<div class="pad" style="margin-top:40px">${btn('Entrar com Google Workspace', 'globe')}${gap(10)}${btn2('Entrar com e-mail da equipe', 'mail')}${gap(18)}
${note('Contas de comprador e de parceiro não entram aqui. A conta da equipe é outra, criada pelo convite.', 'infob', 'lock-keyhole')}</div>`,
'EN1 · Entrar: endereço próprio do console, só contas da equipe (pontos 2 e 3)');

add('en2-codigo', half(`<div class="h-heading">Código do app autenticador</div><div class="t-meta" style="margin-top:6px">Abra o app autenticador e digite o código de 6 números.</div>
<div class="boxes"><div>4</div><div>8</div><div>1</div><div class="cur"></div><div></div><div></div></div><div class="tbtn" style="text-align:center">Perdi o acesso ao app</div>`, btn('Confirmar')),
'EN2 · Segunda etapa em toda entrada, para toda pessoa da equipe (regra 5)');

const qr = () => { let c = ''; let x = 7; for (let i = 0; i < 441; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; const r = Math.floor(i / 21), k = i % 21; const finder = (r < 7 && k < 7) || (r < 7 && k > 13) || (r > 13 && k < 7); const ring = finder && (r % 6 === 0 || k % 6 === 0 || (r % 14) % 6 === 0 || (k % 14) % 6 === 0 || ((r % 14) > 1 && (r % 14) < 5 && (k % 14) > 1 && (k % 14) < 5)); c += finder ? (ring ? '<i></i>' : '<s></s>') : x % 3 ? '<s></s>' : '<i></i>'; } return `<div class="qr">${c}</div>`; };
add('en3-autenticador', page('Segunda etapa', `<div class="h-heading">Configure o app autenticador</div><div class="t-meta" style="margin-top:6px">Obrigatório antes do primeiro acesso. Use Google Authenticator, Microsoft Authenticator ou 1Password.</div>
${qr()}<div class="t-caption" style="text-align:center">Ou digite a chave: <b style="color:var(--ink)">JBSW Y3DP EHPK 3PXP</b></div>
${lbl('Depois de escanear')}${field('Código de 6 números', 'key-round', true)}`, btn('Ativar')),
'EN3 · Primeiro acesso: ativa a segunda etapa (TOTP, sem SMS)');

add('en4-antes', page('Antes de começar', `<div class="t-meta" style="margin-bottom:12px">Seu papel: <b style="color:var(--ink)">Atendimento 1</b> · Grupo Compras pt-BR · Atende+</div>
${card(
  row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Termo de confidencialidade', 'Aceito hoje, 09:02', '', false),
  row('<span class="ok">' + I('circle-check', 18) + '</span>', 'LGPD para a equipe', 'Concluído · 25 min', '', false),
  row('file-text', 'Treinamento do papel', 'Reclamações, reembolsos e alçadas · 40 min', '<span class="dot warn">falta</span>'),
  row('user-check', 'Suas contas e negócios', 'Para o console bloquear casos ligados a você', '<span class="dot warn">falta</span>'),
)}
${gap()}${note('O console libera as filas quando os 4 itens estiverem feitos. O treinamento vale por 12 meses.', '', 'circle-exclamation-point')}`, btn('Continuar treinamento')),
'EN4 · Primeiro acesso: termo, LGPD, treinamento do papel e declaração de conflito de interesse');

add('en5-sem-acesso', `${home('ferramentas')}${sec('', `<div style="text-align:center;padding:40px 12px 0"><div class="brand" style="margin:0 auto;width:56px;height:56px">${I('lock-keyhole', 26)}</div>
<div class="t-title" style="margin-top:14px">Financeiro não está no seu papel</div><div class="t-meta" style="margin-top:6px">Atendimento 1 vê o dinheiro do pedido dentro do caso. A ferramenta inteira é do Analista e do Aprovador financeiro.</div></div>${gap(24)}${btn2('Pedir acesso', 'key-round')}`)}`,
'EN5 · Ferramenta fora do papel: explica e leva ao pedido de acesso (EQ8)');

add('en6-conta', sheet('Minha conta', `<div style="display:flex;gap:12px;align-items:center">${av('C', 56)}<div><div class="h-heading">Carla M.</div><div class="t-meta">carla.m@atendemais.com.br · Atende+</div></div></div>
${lbl('Status')}${seg(['Disponível', 'Pausa', 'Fora'], 0)}
${card(row('calendar-clock', 'Turno de hoje', '08:00 às 16:00 · Brasília', '', true), row('key-round', 'Meus papéis', 'Atendimento 1 · até 5 de jun de 2027'), row('user-check', 'Contas e negócios declarados', '1 conta pessoal'), row('smartphone', 'Sessões', '2 aparelhos · encerrar'), row('languages', 'Idioma e tema', 'Português · escuro'))}
${gap()}${btn2('Sair do console', 'log-out')}`),
'EN6 · Minha conta: status, turno, papéis com validade, contas declaradas e sessões');

/* ───── IN · Início por papel ───── */
add('in1-atendimento', `${home('inicio')}
${sec('', `${btn('Próximo caso', 'circle-play')}<div class="t-caption" style="text-align:center;margin-top:6px">Compras · pt-BR e en · 38 na fila</div>`)}
${sec('Meus casos', card(
  row('receipt', 'Festa do Branco', 'Reclamação · R$ 246,00', dot('hoje 18h')),
  row('message-square-text', '@lucas.m', 'Contato · ingresso não chegou', dot('em 2 h', 'ok')),
  row('hourglass', 'Buggy do Preá', 'Aguardando o parceiro · até amanhã', meta('pausado')),
))}
${sec('Minha semana', stats(stat('Resolvidos', '46'), stat('No prazo', '96%', '', 'ok'), stat('Qualidade', '4,6', 'de 5 · 8 revisões'), stat('Reabertos', '1')))}`,
'IN1 · Início do Atendimento: "Próximo caso" pega o primeiro da fila que o papel e os idiomas permitem');

add('in2-lider', `${home('inicio', { tiles: ['inicio', 'casos', 'turnos', 'ferramentas'] })}
${sec('Para você', card(
  row('clipboard-check', 'Aprovações', '3 decisões acima da alçada', '<span class="badge" style="position:static">3</span>'),
  row('forward', 'Encaminhados a você', '2 casos', '<span class="badge" style="position:static">2</span>'),
))}
${sec('Filas da equipe', card(
  row('inbox', 'Compras · pt-BR', '38 abertos · 12 pessoas', dot('4 em risco')),
  row('inbox', 'Compras · en e fr', '9 abertos · 3 pessoas', dot('no prazo', 'ok')),
  row('inbox', 'Parceiros', '14 abertos · 4 pessoas', dot('2 atrasados', 'danger')),
))}
${sec('Agora', stats(stat('On-line', '15', 'de 19 no turno'), stat('Em pausa', '3'), stat('No prazo hoje', '93%'), stat('Tempo médio', '11 min', 'por caso')))}`,
'IN2 · Início do Líder: aprovações, encaminhados, filas da equipe e quem está on-line');

add('in3-gestao', `${home('inicio', { tiles: ['inicio', 'casos', 'relatorios', 'ferramentas'], badges: {} })}
${sec('', note('Sistema · webhooks do Stripe com 3 falhas na última hora. Reenvio automático em andamento.', 'warnb', 'activity'))}
${sec('Operação', stats(stat('Casos abertos', '212', '18 em risco'), stat('No prazo', '94%', 'últimos 7 dias'), stat('Equipe on-line', '146', '3 organizações'), stat('Qualidade', '4,5', '312 revisões')))}
${sec('Decisões para você', card(
  row('key-round', 'Pedidos de acesso', '4 · 1 para Financeiro', '<span class="badge" style="position:static">4</span>'),
  row('sliders-horizontal', 'Mudança de configuração', 'Alçada do Atendimento 2', '<span class="badge" style="position:static">1</span>'),
  row('users-round', 'Revisão de acessos', 'Termina em 6 dias · 71% feita'),
))}`,
'IN3 · Início da gestão: saúde, operação, pedidos de acesso e mudanças para aprovar');

add('in4-ferramentas', `${home('ferramentas')}${sec('', `<div class="tools">${['casos', 'busca', 'financeiro', 'confianca', 'catalogo', 'parceiros', 'comunicacao', 'procedimentos', 'qualidade', 'turnos', 'relatorios', 'sistema', 'configuracoes', 'equipe', 'auditoria', 'privacidade']
  .map((k) => { const off = ['financeiro', 'confianca', 'sistema', 'configuracoes', 'equipe', 'auditoria', 'privacidade', 'turnos'].includes(k); return `<div class="tool ${off ? 'off' : ''}">${I(TOOLS[k][0], 20)}<div class="n">${TOOLS[k][1]}</div><div class="d">${off ? 'Sem acesso' : TOOLS[k][2]}</div></div>`; }).join('')}</div>`)}`,
'IN4 · Ferramentas: as outras 16 do console; as que o papel não abre aparecem apagadas e levam ao pedido de acesso');

add('in5-financeiro', `${home('inicio', { tiles: ['inicio', 'financeiro', 'busca', 'ferramentas'], badges: { financeiro: 5 } })}
${sec('Resolva agora', card(
  row('hand-coins', 'Buggy do Preá', 'Reembolso não saiu · R$ 380,00', dot('agora', 'danger')),
  row('credit-card', 'Buggy do Preá', 'Contestação · com check-in', dot('6 dias')),
  row('clipboard-check', 'Aprovação', 'Reembolso de R$ 2.400,00 · Diego S.', dot('hoje')),
))}
${sec('Dinheiro hoje', stats(stat('Repasses que saem', 'R$ 3.240,00', '4 vendas · 3 CNPJs'), stat('Retidos', 'R$ 1.244,00', '4 reclamações · 1 contestação'), stat('Dívidas vencidas', 'R$ 96,00', '1 CNPJ bloqueado'), stat('Conciliação', 'ok', 'Stripe e Use Guide batem', 'ok')))}`,
'IN5 · Os blocos do topo seguem o papel: para o Analista financeiro, Financeiro no lugar de Casos');

/* ───── X · Por onde o caso chega (app e painel) ───── */
add('ap1-pedir-ajuda', sheet('Pedir ajuda', `${card(row('ticket', 'Festa do Branco', '2 ingressos · sáb, 5 de dez', '', false))}
${lbl('O que aconteceu?')}${chips('O ingresso não aparece', ['O ingresso não aparece', 'Cobrança errada', 'Quero cancelar', 'O evento mudou', 'Outro'])}
${lbl('Conte em poucas palavras')}${area('Comprei às 14h, o Pix foi aprovado e os ingressos não aparecem em Meus ingressos.', true)}
${lbl('Fotos ou prints (opcional)')}${btn2('Adicionar', 'paperclip')}`, btn('Enviar')),
'AP1 · App do comprador: "Pedir ajuda" na compra cria o caso já ligado ao pedido (ponto 4)');

add('ap2-conversa', sheet('Ajuda · Festa do Branco', `<div class="t-caption" style="text-align:center;margin:4px 0 12px">Caso #C-48213 · respondemos em até 24 h</div>
<div class="msg us"><div class="w">Você</div>Comprei às 14h, o Pix foi aprovado e os ingressos não aparecem.</div>
<div class="msg them"><div class="w">Carla · Use Guide</div>Oi, Ana! O pagamento foi confirmado às 14:06 e os 2 ingressos já estão em Meus ingressos. Pode conferir?</div>
<div class="msg us"><div class="w">Você</div>Apareceram agora, obrigada!</div>
<div class="msg them"><div class="w">Carla · Use Guide</div>Que bom! Vou encerrar o caso. Se precisar, é só responder aqui.</div>`,
field('Escreva uma mensagem', 'message-square-text', true, true)),
'AP2 · App do comprador: conversa do caso com a equipe, só o primeiro nome de quem atende');

add('ap3-parceiro-info', sheet('Pedido de informação', `${note('O Use Guide precisa da sua versão até amanhã, 18:00. Sem resposta, a reclamação é decidida com o que já existe.', 'warnb', 'hourglass')}
${lbl('Reclamação')}${kvs([['Serviço', 'Passeio de buggy · 28 de nov'], ['Motivo do cliente', 'Muito diferente do anunciado'], ['Check-in', '08:04 · 3 pessoas']])}
${lbl('Pergunta do Use Guide')}<div class="t-body">O roteiro incluiu a Pedra Furada, como está no anúncio?</div>
${lbl('Sua resposta')}${area('Sim. Fomos à Pedra Furada às 9h30; o cliente pediu para voltar antes por causa da maré.', true)}${gap(8)}${btn2('Anexar fotos', 'paperclip')}`, btn('Enviar resposta')),
'AP3 · Painel do parceiro: resposta a um pedido de informação, com prazo (CA11)');
