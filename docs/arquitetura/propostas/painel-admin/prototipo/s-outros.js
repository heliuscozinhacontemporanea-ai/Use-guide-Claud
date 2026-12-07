/* ───── D · Duna (catálogo e conteúdo) ───── */
add('d1-duna', `${toolTop('duna')}<div class="pad" style="margin-top:14px">${stats(stat('Publicados', '214', '38 do Use Guide'), stat('Pausados', '6'), stat('Traduções pendentes', '9', 'en e fr'), stat('Qualidade', '12', 'itens para revisar', 'warn'))}
${gap()}${card(row('map-pinned', 'Guia local', 'Anúncios e dicas do Use Guide'), row('calendar', 'Agenda', 'Eventos do Use Guide'), row('map', 'Destinos', '4 destinos'), row('sparkles', 'Em destaque', 'Curadoria da Explorar'), row('list-checks', 'Qualidade do catálogo', '12 itens', dot('revisar')))}</div>`,
'D1 · Duna: o catálogo do Use Guide e a fila de qualidade');

add('d2-guia', page('Guia local', `${pills(['layout-grid', 'Todos'], [], ['Do Use Guide', 'De parceiros', 'Dicas'])}${card(
  row('store', 'Buggy do Preá', 'Passeio · Preá', tag('Parceiro')), row('store', 'Cantinho do Preá', 'Restaurante · Preá', tag('Parceiro')),
  row('store', 'Pedra Furada', 'Atração pública · Jericoacoara', tag('Use Guide')), row('store', 'Lagoa do Paraíso', 'Atração pública · Jijoca', tag('Use Guide')),
  row('sparkles', 'Melhor hora para o pôr do sol', 'Dica · Jericoacoara', tag('Use Guide')),
)}`, btn('Novo anúncio', 'plus')),
'D2 · Guia local (a aba de hoje, refeita): anúncios do Use Guide e de parceiros, dicas; editor em páginas, como hoje');

add('d3-agenda', page('Agenda', `${seg(['Próximos', 'Anteriores', 'Rascunhos'], 0)}${card(
  row('calendar', 'Pôr do sol na Duna', 'sáb, 12 de dez · 17:00 · gratuito', tag('Use Guide')),
  row('calendar', 'Feira de artesanato', 'dom, 13 de dez · 09:00 · gratuito', tag('Use Guide')),
)}`, btn('Novo evento', 'plus')),
'D3 · Agenda do Use Guide (aba de hoje, refeita) com o editor de evento do parceiro');

add('d4-destinos', page('Destinos', `${card(row('map', 'Jericoacoara', '142 itens · capa e "Agora em" ok'), row('map', 'Preá', '48 itens'), row('map', 'Barrinha de Baixo', '12 itens'), row('map', 'Jijoca', '12 itens · sem capa', dot('falta capa')))}`, btn2('Novo destino', 'plus')),
'D4 · Destinos: ordem, capa e itens de cada um');

add('d5-qualidade', page('Qualidade do catálogo', `${pills(['layout-grid', 'Todos'], ['image', 'languages', 'clock', 'tag'])}${card(
  row('image', 'Jijoca', 'Destino sem capa', meta('auto')),
  row('languages', 'Passeio de buggy', 'Política em inglês pendente', meta('auto')),
  row('clock', 'Sabores do Preá', 'Horário não muda há 1 ano', meta('auto')),
  row('tag', 'Aluguel de quadriciclo', 'Preço 3× acima da média da região', dot('olhar')),
)}${gap()}${note('Itens de parceiro: a Duna avisa o parceiro; não edita o anúncio dele.', '', 'circle-exclamation-point')}`),
'D5 · Qualidade do catálogo: checagens automáticas; anúncio de parceiro só recebe aviso, nunca edição');

add('d6-destaque', page('Em destaque', `${card(row('sparkles', 'Passeio de buggy', 'Explorar · posição 1 · até 31 de dez'), row('sparkles', 'Festa do Branco', 'Explorar · posição 2 · até 5 de dez', dot('terminou')), row('sparkles', 'Lagoa do Paraíso', 'Jericoacoara · posição 1'))}
${gap()}${note('Vagas pagas pelos parceiros são a fase F da Explorar (em aberto). Aqui fica só a curadoria do Use Guide.', '', 'sparkles')}`, btn2('Adicionar', 'plus')),
'D6 · Em destaque: curadoria do Use Guide; publicidade paga continua em aberto');

/* ───── J · Jangada (parceiros e planos) ───── */
add('j1-parceiros', `${toolTop('jangada')}<div class="pad" style="margin-top:14px">${pills(['layout-grid', 'Todos'], [], ['Novos', 'Com alerta', 'Suspensos'])}${card(
  row(av('B'), 'Buggy do Preá', 'Anual · 1 estabelecimento', dot('saudável', 'ok')),
  row(av('L'), 'Luau da Lagoa', 'Mensal · 10 reclamações', dot('alerta', 'danger')),
  row(av('J'), 'Jeri Transfer', 'Semestral · dívida vencida', dot('bloqueado')),
  row(av('Q'), 'Quadri Jeri', 'Trial · verificação em análise', meta('novo')),
)}</div>`,
'J1 · Jangada: parceiros com plano e saúde (reclamações, dívidas, verificação)');

add('j2-parceiro', sheet('Parceiro', `<div style="display:flex;gap:12px;align-items:center">${av('L', 56)}<div><div class="h-heading">Luau da Lagoa</div><div class="t-meta">@lagoa.eventos · desde set de 2026</div></div></div>
${gap()}${kvs([['Situação', 'ativo'], ['Plano', 'Mensal · renova 12 de dez'], ['Estabelecimentos', '1 · verificado'], ['Stripe', 'recebe e repassa', 'ok']])}
${lbl('Atenção')}${card(row('receipt', '10 reclamações', 'Luau de 5 de dez · casos abertos', dot('hoje')), row('eye', 'Na lista de observação', 'até 6 de jan'))}`, '', I('ellipsis', 22)),
'J2 · Parceiro: situação, plano e o que pede atenção; ações no "…" seguem o papel (J2b)');

add('j2b-acoes', half(`<div class="t-title" style="margin-bottom:10px">Luau da Lagoa</div>${card(
  row('message-square-text', 'Enviar aviso', 'Pelo Mural, só para ele'),
  row('ban', 'Suspender', 'Rede · com aprovação'),
  row('trash', 'Excluir parceiro', 'Bloqueado: 12 vendas futuras', dot('bloqueado'), false),
)}`),
'J2b · Ações no parceiro: excluir mostra por que está bloqueado (resolve B71)');

add('j3-planos', page('Planos', `${card(
  row('award', 'Mensal', 'R$ 89,00 por mês', meta('41 assinantes')),
  row('award', 'Semestral', 'R$ 479,00 a cada 6 meses', meta('18')),
  row('award', 'Anual', 'R$ 890,00 por ano', meta('27')),
  row('award', 'Trial', '30 dias grátis', meta('9')),
)}${gap()}${note('O preço vem do servidor, em centavos. Mudar preço mexe com dinheiro e precisa de aprovação.', '', 'circle-exclamation-point')}`),
'J3 · Planos: preços vindos do servidor e assinantes');

add('j4-preco', sheet('Mudar preço', `<div class="h-heading">Plano Mensal</div>${lbl('Preço novo')}${field('R$ 99,00 por mês', 'tag')}
${lbl('Vale para')}${radio(true, 'Novas assinaturas e próximas renovações', 'Quem já assina vê o preço novo na renovação, com aviso 30 dias antes')}${radio(false, 'Só novas assinaturas', 'Quem já assina mantém R$ 89,00')}
${lbl('Motivo')}${area('Reajuste anual.', true)}${gap()}${note('Precisa do Aprovador financeiro e do Responsável do produto, porque mexe com dinheiro.', 'warnb', 'clipboard-check')}`, btn('Pedir aprovação', 'send')),
'J4 · Mudar preço de plano: proposta com vigência e aviso; aprovação dupla');

add('j5-parados', page('Cadastros parados', `${card(
  row('user-plus', '@sabores.preá', 'Parou na verificação · há 6 dias', meta('lembrete enviado')),
  row('user-plus', '@kite.jeri', 'Stripe pede documento · há 3 dias'),
  row('user-plus', '@trilha.norte', 'Rascunho do anúncio · há 12 dias'),
)}`, btn2('Enviar lembrete aos 3', 'send')),
'J5 · Cadastros parados: onde cada parceiro novo travou (guia de passos da D34)');

/* ───── U · Mural (avisos e respostas prontas) ───── */
add('u1-mural', `${toolTop('mural')}<div class="pad" style="margin-top:14px">${seg(['Avisos', 'Respostas prontas'], 0)}${card(
  row('megaphone', 'Novas regras de reembolso', 'Todos os parceiros · 7 de dez', meta('enviado')),
  row('megaphone', 'Feriado de Natal', 'Parceiros de Jericoacoara · 20 de dez', dot('agendado', 'info')),
  row('megaphone', 'Documento pendente', 'Lucas Kite School · 5 de dez', meta('enviado')),
)}</div>`, 'U1 · Mural: avisos aos parceiros (a aba Avisos de hoje, refeita)');

add('u2-aviso', sheet('Novo aviso', `${lbl('Para')}${chips('Por destino', ['Um parceiro', 'Vários', 'Por destino', 'Todos'])}${gap(8)}${field('Jericoacoara · 142 parceiros', 'map')}
${lbl('Título')}${field('Feriado de Natal')}${lbl('Mensagem (português)')}${area('No dia 25, o suporte atende das 10h às 16h. Repasses seguem normalmente.', true)}
<div class="t-caption" style="margin-top:6px">Inglês e francês traduzidos automaticamente, com o aviso "Traduzido automaticamente".</div>`, btn('Agendar para 20 de dez, 09:00')),
'U2 · Novo aviso: público, texto e agenda; "Todos" pede aprovação do Líder de comunicação');

add('u3-respostas', page('Respostas prontas', `${pills(['layout-grid', 'Todas'], ['ticket', 'map-pinned', 'hand-coins', 'user'])}${card(
  row('message-square-text', 'Ingresso em Meus ingressos', 'Ingressos · usada 312 vezes'),
  row('message-square-text', 'Pix ainda em análise', 'Pagamento · 128'),
  row('message-square-text', 'Reembolso em até 10 dias', 'Reembolso · 96'),
  row('message-square-text', 'Como transferir um ingresso', 'Ingressos · 54'),
)}`, btn2('Nova resposta', 'plus')),
'U3 · Respostas prontas por tema, com o quanto são usadas');

add('u4-resposta', sheet('Resposta pronta', `${lbl('Nome')}${field('Reembolso em até 10 dias')}${lbl('Texto (português)')}${area('Oi, {primeiro_nome}! Seu reembolso de {valor} foi enviado em {data}. No cartão, pode levar até 10 dias para aparecer na fatura.', true)}
<div class="t-caption" style="margin-top:6px">Campos entre chaves são preenchidos pelo caso. Valor e data saem no formato do idioma da pessoa.</div>
${lbl('Usada em')}${chips(['Reclamação', 'Reembolso'], ['Reclamação', 'Reembolso', 'Contato'])}`, btn('Salvar')),
'U4 · Editar resposta pronta: campos do caso, sem concatenar frases (§12.3)');

/* ───── C · Carta (procedimentos) ───── */
add('c1-carta', `${toolTop('carta')}<div class="pad" style="margin-top:14px">${field('Buscar procedimento', 'search', true, true)}${gap(10)}${card(
  row('map', 'Reclamação: não aconteceu', 'Atendimento · v4 · 2 de dez'),
  row('map', 'Força maior e reagendamento', 'Parcerias · v2'),
  row('map', 'Contestação no Stripe', 'Financeiro · v3'),
  row('map', 'Verificação de estabelecimento', 'Confiança · v5'),
  row('map', 'Pedido de dados (LGPD)', 'Privacidade · v1'),
)}</div>`, 'C1 · Carta: os procedimentos de cada tipo de caso, com versão');

add('c2-procedimento', page('Reclamação: não aconteceu', `<div class="t-meta" style="margin-bottom:10px">v4 · aprovado por Elisa T. · Líder de atendimento</div>${tl([
  ['1. Confira o check-in', 'Com check-in, a reclamação quase nunca procede. Veja a ficha do pedido.'],
  ['2. Veja outras reclamações do mesmo serviço', '3 ou mais com o mesmo motivo: encaminhe à Confiança.'],
  ['3. Peça a versão do parceiro', 'Pedido de informação, prazo de 24 h.'],
  ['4. Decida', 'Reembolso integral + multa quando o serviço não aconteceu. Acima da alçada, peça aprovação.'],
  ['5. Responda com a resposta pronta', '"Reembolso em até 10 dias".'],
])}`),
'C2 · Procedimento: passo a passo, abre também de dentro do caso');

/* ───── P · Prumo (qualidade) ───── */
add('p1-prumo', `${toolTop('prumo')}<div class="pad" style="margin-top:14px">${seg(['Para revisar · 14', 'Revisados'], 0)}${card(
  row('receipt', 'Festa do Branco', 'Carla M. · reembolso integral · hoje', meta('sorteado')),
  row('message-square-text', '@lucas.m', 'Bruno A. · contato · ontem', meta('sorteado')),
  row('receipt', 'Trilhas de Jeri', 'Elisa T. · não procede · ontem', dot('reaberto')),
)}${gap()}${note('5% dos casos decididos de cada pessoa por semana, mais todo caso reaberto. Ninguém revisa o próprio caso.', '', 'badge-check')}</div>`,
'P1 · Prumo: amostra de casos decididos para revisão de qualidade');

add('p2-revisar', sheet('Revisar caso', `<div class="t-meta" style="margin-bottom:6px">Festa do Branco · Carla M. · Atendimento 1</div>
${['Seguiu o procedimento', 'Motivo certo', 'Mensagem clara e educada', 'Dentro do prazo'].map((t, i) => `<div class="lbl" style="margin-top:12px">${t}</div>${chips(String([5, 5, 4, 5][i]), ['1', '2', '3', '4', '5'])}`).join('')}
${lbl('Comentário para a Carla')}${area('Boa decisão. Na mensagem, diga em quantos dias o Pix chega.', true)}`, btn('Enviar revisão')),
'P2 · Revisar: nota por critério e comentário; discordar da decisão avisa o Líder, sem desfazer nada');

add('p3-minha', `${home('hoje')}${sec('Minha qualidade', `${stats(stat('Nota', '4,6', 'últimas 30 revisões'), stat('Reabertos', '1', 'de 182 casos'))}${lbl('Último comentário')}${card('<div class="kv" style="display:block"><div class="t-meta">Gustavo R. · Prumo · ontem</div><div class="t-body" style="margin-top:4px">Boa decisão. Na mensagem, diga em quantos dias o Pix chega.</div></div>')}`)}`,
'P3 · Minha qualidade: a pessoa vê as próprias notas e comentários');

/* ───── S · Escala (turnos e distribuição) ───── */
add('s1-escala', `${home('escala', { tiles: ['hoje', 'mare', 'escala', 'ferramentas'] })}${sec('Agora', `${card(
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Compras · pt-BR</b><span class="muted">12 on-line · 38 casos</span></div>${gap(6)}${meter(78, 'w')}</div>`,
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Compras · en e fr</b><span class="muted">3 · 9</span></div>${gap(6)}${meter(40)}</div>`,
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Pedidos de parceiros</b><span class="muted">4 · 14</span></div>${gap(6)}${meter(95, 'd')}</div>`,
)}<div class="t-caption" style="margin-top:8px">A barra é a carga: casos por pessoa on-line contra o limite da fila.</div>`)}
${sec('', card(row('calendar-clock', 'Turnos da semana', '19 pessoas · 2 buracos sáb à noite', dot('ver')), row('arrow-down-up', 'Regras de distribuição', 'Idioma, papel, alçada e prazo')))}`,
'S1 · Escala: carga de cada fila agora, turnos e regras de distribuição');

add('s2-turnos', page('Turnos da semana', `${seg(['Compras pt-BR', 'en e fr', 'Parceiros'], 0)}${card(
  row('calendar-clock', 'Segunda', '08–16 h: 8 · 16–24 h: 5', dot('ok', 'ok'), false),
  row('calendar-clock', 'Sábado', '08–16 h: 6 · 16–24 h: 2', dot('faltam 2'), false),
  row('calendar-clock', 'Domingo', '08–16 h: 6 · 16–24 h: 4', dot('ok', 'ok'), false),
)}<div class="t-caption" style="margin-top:8px">Necessidade calculada pelos casos das últimas 4 semanas no mesmo dia e hora.</div>`, btn2('Editar turnos', 'pencil')),
'S2 · Turnos: quantas pessoas por faixa e onde faltam');

add('s3-distribuicao', page('Distribuição · Compras pt-BR', `${kvs([['Quem pega', 'Atendimento 1 e 2'], ['Idiomas', 'pt-BR'], ['Ordem', 'prazo mais curto primeiro'], ['Até', '8 casos abertos por pessoa'], ['Fim do turno', 'casos sem resposta voltam à fila']])}
${lbl('Vai direto para Atendimento 2')}${card(row('receipt', 'Valor acima de R$ 500,00', 'alçada do Atendimento 1', '', false), row('eye', 'Conta na lista de observação', 'e avisa a Confiança', '', false))}
${gap()}${note('Mudar estas regras é uma mudança de configuração no Leme, com aprovação.', '', 'ship-wheel')}`),
'S3 · Regras de distribuição de uma fila; mudanças passam pelo Leme');

/* ───── Z · Horizonte (relatórios e dados) ───── */
add('z1-horizonte', `${toolTop('horizonte')}<div class="pad" style="margin-top:14px">${seg(['7 dias', '30 dias', 'Ano'], 1)}${stats(stat('Vendido', 'R$ 61.820,00', '+12% sobre outubro'), stat('Casos', '1.284', '6,1 por 100 vendas'), stat('No prazo', '94%'), stat('Catálogo', '214', '+18 publicados'))}
${gap()}${card(row('chart-column', 'Vendas', 'Por destino, produto e dia'), row('waves-horizontal', 'Casos e filas', 'Prazo, tempo e reabertos'), row('mountain', 'Catálogo', 'Publicados, buscas sem resultado'), row('users-round', 'Equipe', 'Produção e qualidade por grupo'), row('download', 'Exportar', 'Sem dado pessoal por padrão'))}</div>`,
'Z1 · Horizonte: os relatórios de hoje (Relatórios, refeitos) e os novos da operação');

add('z2-filas', page('Casos e filas', `${seg(['7 dias', '30 dias'], 0)}${card(
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Compras · pt-BR</b><span>96% no prazo</span></div>${gap(6)}${meter(96)}<div class="t-caption" style="margin-top:6px">11 min por caso · 2% reabertos · 702 casos</div></div>`,
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Pedidos de parceiros</b><span>81% no prazo</span></div>${gap(6)}${meter(81, 'w')}<div class="t-caption" style="margin-top:6px">24 min por caso · 5% reabertos · 210 casos</div></div>`,
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Verificações</b><span>99% no prazo</span></div>${gap(6)}${meter(99)}<div class="t-caption" style="margin-top:6px">18 min por caso · 41 casos</div></div>`,
)}`),
'Z2 · Desempenho das filas: prazo, tempo e reabertos');

add('z3-exportar', sheet('Exportar', `${lbl('Relatório')}${chips('Vendas por destino', ['Vendas por destino', 'Casos', 'Repasses', 'Equipe'])}${lbl('Período')}${field('1 a 30 de novembro', 'calendar')}
${lbl('Dados pessoais')}${radio(true, 'Sem dados pessoais', 'Pessoas aparecem como código')}${radio(false, 'Com dados pessoais', 'Precisa da aprovação da Privacidade')}
<div class="t-caption" style="margin-top:6px">O arquivo fica no bucket privado; o link vale 24 h e o download fica no Diário.</div>`, btn('Gerar arquivo', 'download')),
'Z3 · Exportar: sem PII por padrão; com PII, aprovação e bucket privado');

/* ───── F · Farol (saúde e incidentes) ───── */
add('f1-farol', `${toolTop('farol')}<div class="pad" style="margin-top:14px">${card(
  row('activity', 'API', '99,98% · 210 ms (p95)', dot('ok', 'ok')),
  row('webhook', 'Webhooks do Stripe', '3 falhas na última hora · reenvio', dot('atenção')),
  row('send', 'Fila de avisos (outbox)', '0 pendentes', dot('ok', 'ok')),
  row('timer', 'Jobs', '9 de 9 rodaram no horário', dot('ok', 'ok')),
  row('circle-exclamation-point', 'Erros no app', '14 hoje · 2 novos', dot('ver')),
)}${lbl('Incidentes')}${card(row('siren', 'Nenhum aberto', 'último: 28 de nov · resolvido'))}
<div class="t-caption" style="margin-top:10px">Os detalhes técnicos abrem no Cloud Logging e no Error Reporting.</div></div>`,
'F1 · Farol: saúde do que a operação sente; o técnico continua no Google Cloud');

add('f2-webhook', sheet('Evento com falha', `<div class="h-heading">charge.refunded</div><div class="t-caption" style="margin-top:2px">evt_3Qz…8Mn · recebido 10:12 · 3 tentativas</div>
${gap()}${kvs([['Erro', 'REFUND_NOT_FOUND'], ['Próxima tentativa do Stripe', '11:12'], ['Reservado', 'liberado após a falha'], ['requestId', 'a91f…c2']])}
${gap()}${note('Reprocessar é seguro: o evento nunca é aplicado duas vezes.', '', 'refresh-cw')}`, btn('Reprocessar agora', 'refresh-cw')),
'F2 · Evento do Stripe com falha: estado da idempotência e reprocessar (Operação técnica)');

add('f3-jobs', page('Jobs', `${card(
  row('timer', 'Repasses', 'a cada hora · 10:00 ok · 4 transferências', dot('ok', 'ok'), false),
  row('timer', 'Lembretes', 'a cada 15 min · 10:45 ok', dot('ok', 'ok'), false),
  row('timer', 'Expirar reservas de estoque', 'a cada 5 min · 10:50 ok', dot('ok', 'ok'), false),
  row('timer', 'Conciliação', 'diário · 03:00 ok · 1 diferença', dot('ver'), false),
  row('timer', 'Avisos do dia', 'diário · 18:00 · ontem ok', dot('ok', 'ok'), false),
)}`),
'F3 · Jobs: último resultado de cada um; não há "rodar agora" para job com dinheiro');

add('f4-incidente', sheet('Incidente', `<div class="h-heading">Pagamentos lentos</div><div class="t-caption" style="margin-top:2px">#INC-012 · aberto 28 de nov, 21:10 · Operação técnica</div>
<div style="margin-top:8px">${dot('resolvido 22:04', 'ok')}</div>
${lbl('Linha do tempo')}${tl([['21:10 · aberto por alerta', 'p95 de pagamento acima de 5 s'], ['21:25 · causa', 'Stripe com lentidão na região'], ['22:04 · resolvido', 'voltou ao normal']])}
${lbl('Envolve dado pessoal?')}${seg(['Não', 'Sim · vai ao Cofre'], 0)}`),
'F4 · Incidente: linha do tempo e a pergunta que leva ao Cofre quando há dado pessoal');

/* ───── L · Leme (regras e configuração) ───── */
add('l1-leme', `${toolTop('leme')}<div class="pad" style="margin-top:14px">${card(
  row('scale', 'Regras vigentes', 'Taxas, prazos e políticas · só leitura'),
  row('sliders-horizontal', 'Configuração da operação', 'Alçadas, prazos internos, distribuição'),
  row('clipboard-check', 'Mudanças para aprovar', '1 · alçada do Atendimento 2', '<span class="badge" style="position:static">1</span>'),
  row('toggle-right', 'Chaves de funções', 'Ligar uma função aos poucos'),
)}<div class="t-caption" style="margin-top:10px;line-height:18px">Regra de dinheiro e de política (taxas, multa, prazos do comprador) muda por decisão do responsável e publicação. No Leme muda só a configuração da operação.</div></div>`,
'L1 · Leme: o que é regra (só leitura) e o que é configuração da operação (com aprovação)');

add('l2-regras', page('Regras vigentes', `${lbl('Taxas da plataforma')}${kvs([['Passeio, aluguel, translado e entrada', '15%'], ['Ingresso', '10% + R$ 3,00 por ingresso'], ['Ingresso, organizador absorve', '12,5%']])}
${lbl('Prazos')}${kvs([['Repasse', '48 h depois do serviço'], ['Reclamação', 'até 48 h · decisão em 5 dias'], ['Denúncia de resposta', 'decisão em 3 dias'], ['Multa do proprietário', '20% · paga em 24 h'], ['Pix', 'serviço até 80 dias']])}`),
'L2 · Regras vigentes: valores que o servidor usa agora (D14), só leitura');

add('l3-config', page('Configuração da operação', `${lbl('Alçadas · reembolso e liberação')}${kvs([['Atendimento 1', 'até R$ 500,00'], ['Atendimento 2', 'até R$ 2.000,00'], ['Líder de atendimento', 'até R$ 5.000,00'], ['Aprovador financeiro', 'acima, com segunda pessoa a partir de R$ 20.000,00']])}
${lbl('Prazos internos')}${kvs([['Contato', 'primeira resposta em 24 h'], ['Verificação', '3 dias'], ['Força maior', '2 dias']])}
<div class="t-caption" style="margin-top:8px">Versão 7 · aprovada por Elisa T. e Hugo P. em 2 de dez</div>`, btn2('Propor mudança', 'pencil')),
'L3 · Configuração da operação, com versão e quem aprovou (valores sugeridos: ponto 12)');

add('l4-aprovar', sheet('Aprovar mudança', `<div class="h-heading">Alçada do Atendimento 2</div><div class="t-caption" style="margin-top:2px">Proposta por Elisa T. · Líder de atendimento · ontem</div>
${lbl('Mudança')}${kvs([['Hoje', 'até R$ 2.000,00'], ['Proposto', 'até R$ 3.000,00', 'acc'], ['A partir de', 'aprovação']])}
${lbl('Por quê')}<div class="t-body">42% dos casos de Atendimento 2 entre R$ 2.000 e R$ 3.000 esperam mais de 4 h por aprovação.</div>
${gap()}<div class="tbtn" style="padding:4px 0;color:var(--danger)">Recusar com motivo</div>`, btn('Aprovar')),
'L4 · Aprovar mudança: antes e depois, motivo e vigência; desfazer é outra mudança');

add('l5-chaves', page('Chaves de funções', `${card(
  swrow('Pedir ajuda no app', 'Jericoacoara · 25% das contas', true),
  swrow('Próximo caso', 'Grupos Atende+ · todos', true),
  swrow('Revelar dado pessoal', 'desligado', false),
)}${gap()}${note('Cada chave tem dono, motivo e data para sair do código.', '', 'toggle-right')}`),
'L5 · Chaves de funções (ponto 11): ligar uma função para parte das contas e desligar sem publicar');

/* ───── G · Diário (registro) ───── */
add('g1-diario', `${toolTop('diario')}<div class="pad" style="margin-top:14px">${pills(['layout-grid', 'Todos'], ['wallet', 'user', 'mountain', 'key-round', 'eye'])}${card(
  row(av('C'), 'Decidiu reclamação #C-48190', 'Carla M. · reembolso integral · serviço não aconteceu', meta('10:48')),
  row(av('C'), 'Abriu ficha de @ana.souza', 'Carla M. · pelo caso #C-48190', meta('10:42')),
  row(av('E'), 'Aprovou papel Atendimento 2', 'Elisa T. · para Fábio L. · até 7 de jun', meta('09:30')),
  row(av('H'), 'Aprovou mudança de configuração', 'Hugo P. · alçadas v7', meta('ontem')),
  row(av('G'), 'Pôs na lista de observação', 'Gustavo R. · Luau da Lagoa', meta('ontem')),
)}</div>`,
'G1 · Diário: tudo que a equipe faz e lê, com motivo; ninguém edita ou apaga');

add('g2-entrada', sheet('Entrada do Diário', `${kvs([['Quem', 'Carla M. · Atendimento 1 · Atende+'], ['O quê', 'Decidiu reclamação'], ['Alvo', 'caso #C-48190 · pedido #vdV5jh456n'], ['Decisão', 'reembolso integral + multa'], ['Motivo', 'Serviço não aconteceu'], ['Nota', 'portaria fechada, 3 compradores'], ['Quando', 'hoje, 10:48:12 (Brasília)'], ['De onde', 'sessão 7f2… · Chrome · Brasil'], ['requestId', 'b42c…91']])}`),
'G2 · Entrada: quem, o quê, alvo, motivo, nota, quando e de onde (sem PII de terceiros)');

/* ───── V · Cofre (privacidade e pedidos legais) ───── */
add('v1-cofre', `${toolTop('cofre')}<div class="pad" style="margin-top:14px">${card(
  row('user', 'Pedidos de titulares', '2 exportar · 1 excluir', dot('12 dias')),
  row('gavel', 'Pedidos de autoridades', '1 ofício · Polícia Civil', dot('5 dias')),
  row('siren', 'Incidentes com dado pessoal', 'nenhum aberto'),
  row('eye', 'Leituras fora do padrão', '1 pessoa da equipe hoje', dot('ver')),
)}<div class="t-caption" style="margin-top:10px">Encarregado (DPO): Inês V. · Privacidade</div></div>`,
'V1 · Cofre: pedidos de titulares e de autoridades, incidentes e leituras fora do padrão');

add('v2-titular', sheet('Pedido do titular', `<div class="h-heading">Excluir conta</div><div class="t-caption" style="margin-top:2px">@pedro.n · pedido por ajuda@ em 3 de dez · resposta até 18 de dez</div>
${lbl('Identidade')}${card(row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Confirmada', 'código enviado ao e-mail da conta', '', false))}
${lbl('O que a exclusão faz')}${card(row('trash', 'Apaga perfil, favoritos, avaliações', 'e o cache de tradução delas', '', false), row('receipt', 'Anonimiza 3 compras', 'retenção fiscal', '', false))}
${gap()}${note('Mesmo caminho da exclusão pelo app, com as mesmas travas.', '', 'lock-keyhole')}`, btn('Excluir agora')),
'V2 · Pedido do titular vindo de fora do app: confere identidade e usa a mesma exclusão do app');

add('v3-autoridade', sheet('Pedido de autoridade', `<div class="h-heading">Ofício nº 1.234/2026</div><div class="t-caption" style="margin-top:2px">Polícia Civil do Ceará · recebido 4 de dez · prazo 12 de dez</div>
${lbl('Pede')}${card(row('user', 'Dados cadastrais de @joao.p', 'nome, e-mail, telefone', '', false), row('receipt', 'Compras de 1 a 30 de nov', '2 pedidos', '', false))}
${lbl('Análise do Jurídico')}${card(row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Base legal conferida', 'Marco Civil, art. 10 §3º · Inês V.', '', false))}`, btn('Gerar pacote cifrado', 'lock-keyhole')),
'V3 · Pedido de autoridade: Jurídico confere a base legal; o pacote sai cifrado e fica no Diário');

add('v4-incidente', sheet('Incidente com dado pessoal', `<div class="h-heading">E-mail enviado à pessoa errada</div><div class="t-caption" style="margin-top:2px">#INC-013 · aberto hoje, 08:30 · Privacidade</div>
${lbl('Avaliação')}${kvs([['Titulares afetados', '1'], ['Dados', 'nome e código do pedido'], ['Risco', 'baixo']])}
${lbl('Comunicação (Res. CD/ANPD nº 15/2024)')}${card(row('clock', 'ANPD', 'até 3 dias úteis · se houver risco relevante', meta('não exige')), row('mail', 'Titular', 'avisado hoje, 09:10', dot('feito', 'ok')))}`),
'V4 · Incidente com dado pessoal: avaliação, prazos da ANPD e comunicação ao titular');
