/* ───── W · Computador (lg e acima): lista e detalhe lado a lado ───── */
addWide('pc1-casos', `${rail('casos')}<div class="dmain">${dtop('Casos', 'Compras · pt-BR · 38 abertos')}<div class="dcols">
<div class="dcol" style="width:380px"><div class="hd">${pills(['layout-grid', 'Todos'], ['receipt', 'message-square-text', 'ticket', 'map-pinned'])}${seg(['Abertos · 38', 'Meus · 3', 'Aguardando'], 0)}</div><div class="bd">${card(
  `<div class="selrow">${row('receipt', 'Festa do Branco', 'Reclamação · R$ 246,00 · você', dot('hoje 18h'), false)}</div>`,
  row('receipt', 'Luau da Lagoa', 'Reclamação · R$ 1.230,00', dot('hoje 20h'), false),
  row('message-square-text', '@lucas.m', 'Ingresso não chegou · Bruno A.', dot('em 2 h', 'ok'), false),
  row('ticket', '@marie.d', 'Transferência', dot('em 5 h', 'ok'), false),
  row('map-pinned', 'Passeio de buggy', 'Prestador não veio', dot('atrasado', 'danger'), false),
  row('message-square-text', '@joao.p', 'Cobrança em dobro', dot('amanhã', 'ok'), false),
)}</div></div>
<div class="dcol" style="flex:1"><div class="hd"><div style="display:flex;align-items:flex-start;gap:12px"><div style="flex:1"><div class="h-heading">Festa do Branco</div><div class="t-caption" style="margin-top:2px">Reclamação · caso #C-48190 · pedido #vdV5jh456n · Atendimento 1 · você</div>
<div style="margin-top:8px;display:flex;gap:8px">${dot('decidir até hoje, 18:00')}${tag('Sua alçada: até R$ 500,00')}</div></div></div><div class="dact" style="display:flex;gap:8px;margin-top:14px"><div class="btn" style="padding:0 22px;height:44px;flex:none">Decidir</div>${btn2('Encaminhar', 'forward')}${btn2('Pedir informação', 'message-square-text')}</div></div>
<div class="bd" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
<div>${lbl('O que o comprador relatou')}${card(kv('Motivo', 'Não aconteceu'), '<div class="kv"><span class="t-body">“Cheguei às 23h e a portaria estava fechada.”</span></div>')}
${lbl('A compra')}${kvs([['Pago (Pix)', 'R$ 246,00'], ['2 ingressos', 'R$ 240,00'], ['Taxa de serviço', 'R$ 6,00'], ['Check-in', 'nenhum'], ['Repasse', 'R$ 216,00 retido', 'warn']])}</div>
<div>${lbl('Conversa')}<div class="msg them"><div class="w">Organizador · dom 15:30</div>A portaria abriu às 23h30. Seguem 2 fotos.</div>
${lbl('Neste evento')}${card(row('receipt', '3 reclamações abertas', 'Mesmo motivo · 0 check-ins', '', false))}
${lbl('Procedimento', 'Abrir o procedimento')}<div class="t-meta">Reclamação: não aconteceu · v4 · passo 4 de 5</div></div>
</div></div>
<div class="dcol" style="width:300px"><div class="hd"><div class="t-title">Comprador</div></div><div class="bd">${card(row(av('A'), '@ana.souza', 'desde mar de 2026 · pt-BR', '', false), kv('Compras', '4'), kv('Casos', '1'))}
${lbl('Histórico do caso')}${tl([['Aberto pelo comprador', 'sáb, 23:40'], ['Repasse retido', 'automático'], ['Organizador respondeu', 'dom, 15:30'], ['Pego por você', 'hoje, 10:41']])}
${lbl('Notas')}<div class="t-meta">Bruno A.: outros 2 compradores relatam portaria fechada.</div></div></div>
</div></div>`,
'PC1 · Casos no computador: fila, caso e contexto lado a lado (regra 10); o mesmo conteúdo do celular');

addWide('pc2-pessoa', `${rail('busca')}<div class="dmain">${dtop('Busca', '@ana.souza')}<div class="dcols"><div class="dcol" style="flex:1"><div class="bd" style="padding-top:20px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px">
<div><div style="display:flex;gap:12px;align-items:center">${av('A', 56)}<div><div class="h-heading">@ana.souza</div><div class="t-meta">Ana Souza · desde mar de 2026</div></div></div>${gap()}${kvs([['E-mail', 'a***@g***.com'], ['Telefone', '+55 88 9****-**12'], ['Conta', 'ativa', 'ok'], ['Idioma', 'pt-BR']])}</div>
<div>${lbl('Compras e reservas')}${card(row('ticket', 'Festa do Branco', '2 ingressos · 5 de dez', val('R$ 246,00')), row('map-pinned', 'Passeio de buggy', '3 pessoas · 28 de nov', val('R$ 450,00')), row('ticket', 'Pôr do sol na Duna', 'gratuito · 12 de dez', ''))}</div>
<div>${lbl('Casos')}${card(row('receipt', 'Festa do Branco', 'Reclamação · decidida hoje', dot('procedente', 'ok')))}${lbl('Avaliações')}${card(row('star', 'Buggy do Preá', '5 estrelas · 29 de nov'), row('star', 'Cantinho do Preá', '4 estrelas · 30 de nov'))}</div>
</div></div></div></div>`,
'PC2 · Ficha da pessoa no computador: as mesmas seções da BU2 em colunas');

addWide('pc3-financeiro', `${rail('financeiro', ['inicio', 'financeiro', 'busca', 'casos', 'ferramentas'])}<div class="dmain">${dtop('Financeiro', 'Repasses de hoje')}<div class="dcols"><div class="dcol" style="flex:1"><div class="bd" style="padding-top:16px">${seg(['Hoje · 4', 'Agendados · 31', 'Retidos · 5', 'Enviados', 'Falharam · 0'], 0)}
<table class="table"><tr><th>Estabelecimento</th><th>CNPJ</th><th>Serviço</th><th>Fim do serviço</th><th class="r">Venda</th><th class="r">Taxa</th><th class="r">Abatido</th><th class="r">Repasse</th><th>Sai</th></tr>
<tr><td>Buggy do Preá</td><td>***/0001-**</td><td>Passeio</td><td>28 nov, 12:00</td><td class="r">R$ 450,00</td><td class="r">R$ 67,50</td><td class="r">—</td><td class="r"><b>R$ 382,50</b></td><td>12:00</td></tr>
<tr><td>Quadri Jeri</td><td>***/0001-**</td><td>Aluguel · 2</td><td>5 dez, 10:00</td><td class="r">R$ 1.200,00</td><td class="r">R$ 180,00</td><td class="r">—</td><td class="r"><b>R$ 1.020,00</b></td><td>12:00</td></tr>
<tr><td>Pousada Vila Preá</td><td>***/0001-**</td><td>Entrada · 6</td><td>4 dez, 15:00</td><td class="r">R$ 540,00</td><td class="r">R$ 81,00</td><td class="r">—</td><td class="r"><b>R$ 459,00</b></td><td>15:00</td></tr>
<tr><td>Jeri Transfer</td><td>***/0001-**</td><td>Translado</td><td>4 dez, 18:00</td><td class="r">R$ 1.740,00</td><td class="r">R$ 261,00</td><td class="r">R$ 100,50</td><td class="r"><b>R$ 1.378,50</b></td><td>18:00</td></tr></table>
${gap()}<div class="t-caption">Valores em centavos vindos do servidor; datas no fuso do estabelecimento. Exportar sem dados pessoais em Relatórios.</div></div></div></div></div>`,
'PC3 · Financeiro no computador: tabela de repasses com a conta de cada um');

addWide('pc4-equipe', `${rail('equipe', ['inicio', 'equipe', 'auditoria', 'configuracoes', 'ferramentas'])}<div class="dmain">${dtop('Equipe', 'Grupo Compras pt-BR · Atende+')}<div class="dcols">
<div class="dcol" style="width:360px"><div class="bd" style="padding-top:16px">${kvs([['Dono', 'Elisa T. · Líder de atendimento'], ['Papel', 'Atendimento 1'], ['Filas', 'Compras pt-BR, Contatos'], ['Idiomas', 'pt-BR'], ['Validade', '180 dias'], ['Quem põe pessoas', 'o dono do grupo']])}${gap()}${btn2('Adicionar pessoa', 'user-plus')}</div></div>
<div class="dcol" style="flex:1"><div class="bd" style="padding-top:16px"><table class="table"><tr><th>Pessoa</th><th>Idiomas</th><th>Desde</th><th>Vence</th><th>Último acesso</th><th>2 etapas</th><th>Qualidade</th></tr>
<tr><td>Carla M.</td><td>pt-BR</td><td>2 dez</td><td>31 mai</td><td>agora</td><td class="ok">sim</td><td>4,6</td></tr>
<tr><td>Fábio L.</td><td>pt-BR, fr</td><td>15 nov</td><td>14 mai</td><td>ontem</td><td class="ok">sim</td><td>4,8</td></tr>
<tr><td>Kátia O.</td><td>pt-BR</td><td>20 ago</td><td>16 fev</td><td class="warn">41 dias</td><td class="ok">sim</td><td>4,1</td></tr>
<tr><td>Lia S.</td><td>pt-BR</td><td>convite</td><td>—</td><td>—</td><td class="warn">pendente</td><td>—</td></tr></table></div></div></div></div>`,
'PC4 · Equipe no computador: grupo com regras à esquerda e pessoas em tabela');

addWide('pc5-auditoria', `${rail('auditoria', ['inicio', 'equipe', 'auditoria', 'configuracoes', 'ferramentas'])}<div class="dmain">${dtop('Auditoria', 'Hoje · 1.912 entradas')}<div class="dcols"><div class="dcol" style="flex:1"><div class="bd" style="padding-top:16px">${pills(['layout-grid', 'Todos'], ['wallet', 'user', 'layers', 'key-round', 'eye'])}
<table class="table"><tr><th>Quando</th><th>Quem</th><th>Papel</th><th>O quê</th><th>Alvo</th><th>Motivo</th></tr>
<tr><td>10:48:12</td><td>Carla M.</td><td>Atendimento 1</td><td>Decidiu reclamação</td><td>#C-48190</td><td>Serviço não aconteceu</td></tr>
<tr><td>10:42:03</td><td>Carla M.</td><td>Atendimento 1</td><td>Abriu ficha</td><td>@ana.souza</td><td>caso #C-48190</td></tr>
<tr><td>09:30:44</td><td>Elisa T.</td><td>Líder de atendimento</td><td>Aprovou papel</td><td>Fábio L. → Atendimento 2</td><td>fila en e fr sem Atendimento 2</td></tr>
<tr><td>09:12:20</td><td>Gustavo R.</td><td>Analista de confiança</td><td>Abriu ficha</td><td>@joao.p</td><td>sem caso · conferir sinal</td></tr>
<tr><td>08:55:02</td><td>Hugo P.</td><td>Administrador de acesso</td><td>Concedeu emergência</td><td>Diego S. · 1 h</td><td>reembolsos do luau</td></tr></table></div></div></div></div>`,
'PC5 · Auditoria no computador: filtro por área e colunas fixas; exportar pede papel de Auditor');

addWide('pc6-inicio-gestao', `${rail('inicio', ['inicio', 'casos', 'relatorios', 'equipe', 'configuracoes', 'ferramentas'])}<div class="dmain">${dtop('Início', 'Segunda-feira, 7 de dezembro')}<div class="dcols"><div class="dcol" style="flex:1"><div class="bd" style="padding-top:16px">
${note('Sistema · webhooks do Stripe com 3 falhas na última hora. Reenvio automático em andamento.', 'warnb', 'activity')}${gap()}
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">${stat('Casos abertos', '212', '18 em risco')}${stat('No prazo', '94%', '7 dias')}${stat('Equipe on-line', '146', '3 organizações')}${stat('Qualidade', '4,5', '312 revisões')}</div>
<div style="display:grid;grid-template-columns:2fr 1fr;gap:16px;margin-top:8px"><div>${lbl('Filas')}${card(row('inbox', 'Compras · pt-BR', '38 abertos · 12 pessoas', dot('4 em risco')), row('inbox', 'Pedidos de parceiros', '14 abertos · 4 pessoas', dot('2 atrasados', 'danger')), row('inbox', 'Compras · en e fr', '9 abertos · 3 pessoas', dot('no prazo', 'ok')))}</div>
<div>${lbl('Decisões para você')}${card(row('key-round', 'Pedidos de acesso', '4'), row('sliders-horizontal', 'Mudança de configuração', '1'), row('list-checks', 'Revisão de acessos', '71%'))}</div></div>
</div></div></div></div>`,
'PC6 · Início da gestão no computador');

/* ───── tema claro e francês ───── */
add('in1-claro', `${home('inicio')}${sec('', `${btn('Próximo caso', 'circle-play')}<div class="t-caption" style="text-align:center;margin-top:6px">Compras · pt-BR e en · 38 na fila</div>`)}
${sec('Meus casos', card(row('receipt', 'Festa do Branco', 'Reclamação · R$ 246,00', dot('hoje 18h')), row('message-square-text', '@lucas.m', 'Contato · ingresso não chegou', dot('em 2 h', 'ok'))))}`,
'IN1 · tema claro: Início do Atendimento', 'light');

add('ca3-claro', sheet('Reclamação', `<div class="h-heading">Festa do Branco</div><div class="t-caption" style="margin-top:2px">Caso #C-48190 · Atendimento 1 · você</div>
<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${dot('decidir até hoje, 18:00')}${tag('Sua alçada: até R$ 500,00')}</div>
${lbl('A compra')}${kvs([['Pago (Pix)', 'R$ 246,00'], ['Check-in', 'nenhum ingresso usado'], ['Repasse ao organizador', 'R$ 216,00 retido', 'warn']])}`, btn('Decidir'), I('ellipsis', 22)),
'CA3 · tema claro: o caso', 'light');

add('ca2-fr', `${nav('Achats · pt-BR', I('funnel', 22))}<div class="pad">${pills(['layout-grid', 'Tous'], ['receipt', 'message-square-text', 'ticket', 'map-pinned'])}
${seg(['Ouverts · 38', 'Les miens · 3', 'En attente · 5'], 0)}${card(
  row('receipt', 'Festa do Branco', 'Réclamation · 246,00 R$ · vous', dot('auj. 18 h')),
  row('message-square-text', '@lucas.m', 'Billet non reçu · Bruno A.', dot('dans 2 h', 'ok')),
  row('map-pinned', 'Passeio de buggy', 'Le prestataire n’est pas venu', dot('en retard', 'danger')),
)}</div>`,
'CA2 · em francês: textos 20–30% maiores sem cortar o essencial (§12.3)');
