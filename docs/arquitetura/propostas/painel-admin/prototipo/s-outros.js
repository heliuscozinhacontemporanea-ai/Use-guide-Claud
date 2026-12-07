/* ───── D · Catálogo (catálogo e conteúdo) ───── */
add('ct1-catalogo', `${toolTop('catalogo')}<div class="pad" style="margin-top:14px">${stats(stat('Publicados', '214', '38 do Use Guide'), stat('Pausados', '6'), stat('Traduções pendentes', '9', 'en e fr'), stat('Qualidade', '12', 'itens para revisar', 'warn'))}
${gap()}${card(row('map-pinned', 'Guia local', 'Anúncios e dicas do Use Guide'), row('calendar', 'Agenda', 'Eventos do Use Guide'), row('map', 'Destinos', '4 destinos'), row('sparkles', 'Em destaque', 'Curadoria da Explorar'), row('list-checks', 'Qualidade do catálogo', '12 itens', dot('revisar')))}</div>`,
'CT1 · Catálogo: os itens do Use Guide e a fila de qualidade');

add('ct2-guia', page('Guia local', `${pills(['layout-grid', 'Todos'], [], ['Do Use Guide', 'De parceiros', 'Dicas'])}${card(
  row('store', 'Buggy do Preá', 'Passeio · Preá', tag('Parceiro')), row('store', 'Cantinho do Preá', 'Restaurante · Preá', tag('Parceiro')),
  row('store', 'Pedra Furada', 'Atração pública · Jericoacoara', tag('Use Guide')), row('store', 'Lagoa do Paraíso', 'Atração pública · Jijoca', tag('Use Guide')),
  row('sparkles', 'Melhor hora para o pôr do sol', 'Dica · Jericoacoara', tag('Use Guide')),
)}`, btn('Novo anúncio', 'plus')),
'CT2 · Guia local (a aba de hoje, refeita): anúncios do Use Guide e de parceiros, dicas; editor em páginas, como hoje');

add('ct3-agenda', page('Agenda', `${seg(['Próximos', 'Anteriores', 'Rascunhos'], 0)}${card(
  row('calendar', 'Pôr do sol na Duna', 'sáb, 12 de dez · 17:00 · gratuito', tag('Use Guide')),
  row('calendar', 'Feira de artesanato', 'dom, 13 de dez · 09:00 · gratuito', tag('Use Guide')),
)}`, btn('Novo evento', 'plus')),
'CT3 · Agenda do Use Guide (aba de hoje, refeita) com o editor de evento do parceiro');

add('ct4-destinos', page('Destinos', `${card(row('map', 'Jericoacoara', '142 itens · capa e "Agora em" ok'), row('map', 'Preá', '48 itens'), row('map', 'Barrinha de Baixo', '12 itens'), row('map', 'Jijoca', '12 itens · sem capa', dot('falta capa')))}`, btn2('Novo destino', 'plus')),
'CT4 · Destinos: ordem, capa e itens de cada um');

add('ct5-qualidade', page('Qualidade do catálogo', `${pills(['layout-grid', 'Todos'], ['image', 'languages', 'clock', 'tag'])}${card(
  row('image', 'Jijoca', 'Destino sem capa', meta('auto')),
  row('languages', 'Passeio de buggy', 'Política em inglês pendente', meta('auto')),
  row('clock', 'Sabores do Preá', 'Horário não muda há 1 ano', meta('auto')),
  row('tag', 'Aluguel de quadriciclo', 'Preço 3× acima da média da região', dot('olhar')),
)}${gap()}${note('Itens de parceiro: o Catálogo avisa o parceiro; não edita o anúncio dele.', '', 'circle-exclamation-point')}`),
'CT5 · Qualidade do catálogo: checagens automáticas; anúncio de parceiro só recebe aviso, nunca edição');

add('ct6-destaque', page('Em destaque', `${card(row('sparkles', 'Passeio de buggy', 'Explorar · posição 1 · até 31 de dez'), row('sparkles', 'Festa do Branco', 'Explorar · posição 2 · até 5 de dez', dot('terminou')), row('sparkles', 'Lagoa do Paraíso', 'Jericoacoara · posição 1'))}
${gap()}${note('Vagas pagas pelos parceiros são a fase F da Explorar (em aberto). Aqui fica só a curadoria do Use Guide.', '', 'sparkles')}`, btn2('Adicionar', 'plus')),
'CT6 · Em destaque: curadoria do Use Guide; publicidade paga continua em aberto');

/* ───── J · Parceiros (parceiros e planos) ───── */
add('pa1-parceiros', `${toolTop('parceiros')}<div class="pad" style="margin-top:14px">${pills(['layout-grid', 'Todos'], [], ['Novos', 'Com alerta', 'Suspensos'])}${card(
  row(av('B'), 'Buggy do Preá', 'Anual · 1 estabelecimento', dot('saudável', 'ok')),
  row(av('L'), 'Luau da Lagoa', 'Mensal · 10 reclamações', dot('alerta', 'danger')),
  row(av('J'), 'Jeri Transfer', 'Semestral · dívida vencida', dot('bloqueado')),
  row(av('Q'), 'Quadri Jeri', 'Trial · verificação em análise', meta('novo')),
)}</div>`,
'PA1 · Parceiros: cada parceiro com plano e saúde (reclamações, dívidas, verificação)');

add('pa2-parceiro', sheet('Parceiro', `<div style="display:flex;gap:12px;align-items:center">${av('L', 56)}<div><div class="h-heading">Luau da Lagoa</div><div class="t-meta">@lagoa.eventos · desde set de 2026</div></div></div>
${gap()}${kvs([['Situação', 'ativo'], ['Plano', 'Mensal · renova 12 de dez'], ['Estabelecimentos', '1 · verificado'], ['Stripe', 'recebe e repassa', 'ok']])}
${lbl('Atenção')}${card(row('receipt', '10 reclamações', 'Luau de 5 de dez · casos abertos', dot('hoje')), row('eye', 'Na lista de observação', 'até 6 de jan'))}`, '', I('ellipsis', 22)),
'PA2 · Parceiro: situação, plano e o que pede atenção; ações no "…" seguem o papel (PA2b)');

add('pa2b-acoes', half(`<div class="t-title" style="margin-bottom:10px">Luau da Lagoa</div>${card(
  row('message-square-text', 'Enviar aviso', 'Pela Comunicação, só para ele'),
  row('ban', 'Suspender', 'Confiança · com aprovação'),
  row('trash', 'Excluir parceiro', 'Bloqueado: 12 vendas futuras', dot('bloqueado'), false),
)}`),
'PA2b · Ações no parceiro: excluir mostra por que está bloqueado (resolve B71)');

add('pa3-planos', page('Planos', `${card(
  row('award', 'Mensal', 'R$ 89,00 por mês', meta('41 assinantes')),
  row('award', 'Semestral', 'R$ 479,00 a cada 6 meses', meta('18')),
  row('award', 'Anual', 'R$ 890,00 por ano', meta('27')),
  row('award', 'Trial', '30 dias grátis', meta('9')),
)}${gap()}${note('O preço vem do servidor, em centavos. Mudar preço mexe com dinheiro e precisa de aprovação.', '', 'circle-exclamation-point')}`),
'PA3 · Planos: preços vindos do servidor e assinantes');

add('pa4-preco', sheet('Mudar preço', `<div class="h-heading">Plano Mensal</div>${lbl('Preço novo')}${field('R$ 99,00 por mês', 'tag')}
${lbl('Vale para')}${radio(true, 'Novas assinaturas e próximas renovações', 'Quem já assina vê o preço novo na renovação, com aviso 30 dias antes')}${radio(false, 'Só novas assinaturas', 'Quem já assina mantém R$ 89,00')}
${lbl('Motivo')}${area('Reajuste anual.', true)}${gap()}${note('Precisa do Aprovador financeiro e do Responsável do produto, porque mexe com dinheiro.', 'warnb', 'clipboard-check')}`, btn('Pedir aprovação', 'send')),
'PA4 · Mudar preço de plano: proposta com vigência e aviso; aprovação dupla');

add('pa5-parados', page('Cadastros parados', `${card(
  row('user-plus', '@sabores.preá', 'Parou na verificação · há 6 dias', meta('lembrete enviado')),
  row('user-plus', '@kite.jeri', 'Stripe pede documento · há 3 dias'),
  row('user-plus', '@trilha.norte', 'Rascunho do anúncio · há 12 dias'),
)}`, btn2('Enviar lembrete aos 3', 'send')),
'PA5 · Cadastros parados: onde cada parceiro novo travou (guia de passos da D34)');

/* ───── U · Comunicação (avisos e respostas prontas) ───── */
add('cm1-comunicacao', `${toolTop('comunicacao')}<div class="pad" style="margin-top:14px">${seg(['Avisos', 'Respostas prontas'], 0)}${card(
  row('megaphone', 'Novas regras de reembolso', 'Todos os parceiros · 7 de dez', meta('enviado')),
  row('megaphone', 'Feriado de Natal', 'Parceiros de Jericoacoara · 20 de dez', dot('agendado', 'info')),
  row('megaphone', 'Documento pendente', 'Lucas Kite School · 5 de dez', meta('enviado')),
)}</div>`, 'CM1 · Comunicação: avisos aos parceiros (a aba Avisos de hoje, refeita)');

add('cm2-aviso', sheet('Novo aviso', `${lbl('Para')}${chips('Por destino', ['Um parceiro', 'Vários', 'Por destino', 'Todos'])}${gap(8)}${field('Jericoacoara · 142 parceiros', 'map')}
${lbl('Título')}${field('Feriado de Natal')}${lbl('Mensagem (português)')}${area('No dia 25, o suporte atende das 10h às 16h. Repasses seguem normalmente.', true)}
<div class="t-caption" style="margin-top:6px">Inglês e francês traduzidos automaticamente, com o aviso "Traduzido automaticamente".</div>`, btn('Agendar para 20 de dez, 09:00')),
'CM2 · Novo aviso: público, texto e agenda; "Todos" pede aprovação do Líder de comunicação');

add('cm3-respostas', page('Respostas prontas', `${pills(['layout-grid', 'Todas'], ['ticket', 'map-pinned', 'hand-coins', 'user'])}${card(
  row('message-square-text', 'Ingresso em Meus ingressos', 'Ingressos · usada 312 vezes'),
  row('message-square-text', 'Pix ainda em análise', 'Pagamento · 128'),
  row('message-square-text', 'Reembolso em até 10 dias', 'Reembolso · 96'),
  row('message-square-text', 'Como transferir um ingresso', 'Ingressos · 54'),
)}`, btn2('Nova resposta', 'plus')),
'CM3 · Respostas prontas por tema, com o quanto são usadas');

add('cm4-resposta', sheet('Resposta pronta', `${lbl('Nome')}${field('Reembolso em até 10 dias')}${lbl('Texto (português)')}${area('Oi, {primeiro_nome}! Seu reembolso de {valor} foi enviado em {data}. No cartão, pode levar até 10 dias para aparecer na fatura.', true)}
<div class="t-caption" style="margin-top:6px">Campos entre chaves são preenchidos pelo caso. Valor e data saem no formato do idioma da pessoa.</div>
${lbl('Usada em')}${chips(['Reclamação', 'Reembolso'], ['Reclamação', 'Reembolso', 'Contato'])}`, btn('Salvar')),
'CM4 · Editar resposta pronta: campos do caso, sem concatenar frases (§12.3)');

/* ───── C · Procedimentos (procedimentos) ───── */
add('pr1-procedimentos', `${toolTop('procedimentos')}<div class="pad" style="margin-top:14px">${field('Buscar procedimento', 'search', true, true)}${gap(10)}${card(
  row('book-open', 'Reclamação: não aconteceu', 'Atendimento · v4 · 2 de dez'),
  row('book-open', 'Força maior e reagendamento', 'Parcerias · v2'),
  row('book-open', 'Contestação no Stripe', 'Financeiro · v3'),
  row('book-open', 'Verificação de estabelecimento', 'Confiança · v5'),
  row('book-open', 'Pedido de dados (LGPD)', 'Privacidade · v1'),
)}</div>`, 'PR1 · Procedimentos: o passo a passo de cada tipo de caso, com versão');

add('pr2-procedimento', page('Reclamação: não aconteceu', `<div class="t-meta" style="margin-bottom:10px">v4 · aprovado por Elisa T. · Líder de atendimento</div>${tl([
  ['1. Confira o check-in', 'Com check-in, a reclamação quase nunca procede. Veja a ficha do pedido.'],
  ['2. Veja outras reclamações do mesmo serviço', '3 ou mais com o mesmo motivo: encaminhe à Confiança.'],
  ['3. Peça a versão do parceiro', 'Pedido de informação, prazo de 24 h.'],
  ['4. Decida', 'Reembolso integral + multa quando o serviço não aconteceu. Acima da alçada, peça aprovação.'],
  ['5. Responda com a resposta pronta', '"Reembolso em até 10 dias".'],
])}`),
'PR2 · Procedimento: passo a passo, abre também de dentro do caso');

/* ───── P · Qualidade (qualidade) ───── */
add('qu1-qualidade', `${toolTop('qualidade')}<div class="pad" style="margin-top:14px">${seg(['Para revisar · 14', 'Revisados'], 0)}${card(
  row('receipt', 'Festa do Branco', 'Carla M. · reembolso integral · hoje', meta('sorteado')),
  row('message-square-text', '@lucas.m', 'Bruno A. · contato · ontem', meta('sorteado')),
  row('receipt', 'Trilhas de Jeri', 'Elisa T. · não procede · ontem', dot('reaberto')),
)}${gap()}${note('5% dos casos decididos de cada pessoa por semana, mais todo caso reaberto. Ninguém revisa o próprio caso.', '', 'badge-check')}</div>`,
'QU1 · Qualidade: amostra de casos decididos para revisão');

add('qu2-revisar', sheet('Revisar caso', `<div class="t-meta" style="margin-bottom:6px">Festa do Branco · Carla M. · Atendimento 1</div>
${['Seguiu o procedimento', 'Motivo certo', 'Mensagem clara e educada', 'Dentro do prazo'].map((t, i) => `<div class="lbl" style="margin-top:12px">${t}</div>${chips(String([5, 5, 4, 5][i]), ['1', '2', '3', '4', '5'])}`).join('')}
${lbl('Comentário para a Carla')}${area('Boa decisão. Na mensagem, diga em quantos dias o Pix chega.', true)}`, btn('Enviar revisão')),
'QU2 · Revisar: nota por critério e comentário; discordar da decisão avisa o Líder, sem desfazer nada');

add('qu3-minha', `${home('inicio')}${sec('Minha qualidade', `${stats(stat('Nota', '4,6', 'últimas 30 revisões'), stat('Reabertos', '1', 'de 182 casos'))}${lbl('Último comentário')}${card('<div class="kv" style="display:block"><div class="t-meta">Gustavo R. · Qualidade · ontem</div><div class="t-body" style="margin-top:4px">Boa decisão. Na mensagem, diga em quantos dias o Pix chega.</div></div>')}`)}`,
'QU3 · Minha qualidade: a pessoa vê as próprias notas e comentários');

/* ───── S · Turnos (turnos e distribuição) ───── */
add('tu1-turnos', `${home('turnos', { tiles: ['inicio', 'casos', 'turnos', 'ferramentas'] })}${sec('Agora', `${card(
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Compras · pt-BR</b><span class="muted">12 on-line · 38 casos</span></div>${gap(6)}${meter(78, 'w')}</div>`,
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Compras · en e fr</b><span class="muted">3 · 9</span></div>${gap(6)}${meter(40)}</div>`,
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Pedidos de parceiros</b><span class="muted">4 · 14</span></div>${gap(6)}${meter(95, 'd')}</div>`,
)}<div class="t-caption" style="margin-top:8px">A barra é a carga: casos por pessoa on-line contra o limite da fila.</div>`)}
${sec('', card(row('calendar-clock', 'Turnos da semana', '19 pessoas · 2 buracos sáb à noite', dot('ver')), row('arrow-down-up', 'Regras de distribuição', 'Idioma, papel, alçada e prazo')))}`,
'TU1 · Turnos: carga de cada fila agora, turnos e regras de distribuição');

add('tu2-turnos', page('Turnos da semana', `${seg(['Compras pt-BR', 'en e fr', 'Parceiros'], 0)}${card(
  row('calendar-clock', 'Segunda', '08–16 h: 8 · 16–24 h: 5', dot('ok', 'ok'), false),
  row('calendar-clock', 'Sábado', '08–16 h: 6 · 16–24 h: 2', dot('faltam 2'), false),
  row('calendar-clock', 'Domingo', '08–16 h: 6 · 16–24 h: 4', dot('ok', 'ok'), false),
)}<div class="t-caption" style="margin-top:8px">Necessidade calculada pelos casos das últimas 4 semanas no mesmo dia e hora.</div>`, btn2('Editar turnos', 'pencil')),
'TU2 · Turnos: quantas pessoas por faixa e onde faltam');

add('tu3-distribuicao', page('Distribuição · Compras pt-BR', `${kvs([['Quem pega', 'Atendimento 1 e 2'], ['Idiomas', 'pt-BR'], ['Ordem', 'prazo mais curto primeiro'], ['Até', '8 casos abertos por pessoa'], ['Fim do turno', 'casos sem resposta voltam à fila']])}
${lbl('Vai direto para Atendimento 2')}${card(row('receipt', 'Valor acima de R$ 500,00', 'alçada do Atendimento 1', '', false), row('eye', 'Conta na lista de observação', 'e avisa a Confiança', '', false))}
${gap()}${note('Mudar estas regras passa por Configurações, com aprovação.', '', 'sliders-horizontal')}`),
'TU3 · Regras de distribuição de uma fila; mudanças passam por Configurações');

/* ───── Z · Relatórios (relatórios e dados) ───── */
add('re1-relatorios', `${toolTop('relatorios')}<div class="pad" style="margin-top:14px">${seg(['7 dias', '30 dias', 'Ano'], 1)}${stats(stat('Vendido', 'R$ 61.820,00', '+12% sobre outubro'), stat('Casos', '1.284', '6,1 por 100 vendas'), stat('No prazo', '94%'), stat('Catálogo', '214', '+18 publicados'))}
${gap()}${card(row('chart-column', 'Vendas', 'Por destino, produto e dia'), row('inbox', 'Casos e filas', 'Prazo, tempo e reabertos'), row('layers', 'Catálogo', 'Publicados, buscas sem resultado'), row('users-round', 'Equipe', 'Produção e qualidade por grupo'), row('download', 'Exportar', 'Sem dado pessoal por padrão'))}</div>`,
'RE1 · Relatórios: os de hoje (a aba Relatórios, refeita) e os novos da operação');

add('re2-filas', page('Casos e filas', `${seg(['7 dias', '30 dias'], 0)}${card(
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Compras · pt-BR</b><span>96% no prazo</span></div>${gap(6)}${meter(96)}<div class="t-caption" style="margin-top:6px">11 min por caso · 2% reabertos · 702 casos</div></div>`,
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Pedidos de parceiros</b><span>81% no prazo</span></div>${gap(6)}${meter(81, 'w')}<div class="t-caption" style="margin-top:6px">24 min por caso · 5% reabertos · 210 casos</div></div>`,
  `<div class="kv" style="display:block"><div style="display:flex;justify-content:space-between"><b>Verificações</b><span>99% no prazo</span></div>${gap(6)}${meter(99)}<div class="t-caption" style="margin-top:6px">18 min por caso · 41 casos</div></div>`,
)}`),
'RE2 · Desempenho das filas: prazo, tempo e reabertos');

add('re3-exportar', sheet('Exportar', `${lbl('Relatório')}${chips('Vendas por destino', ['Vendas por destino', 'Casos', 'Repasses', 'Equipe'])}${lbl('Período')}${field('1 a 30 de novembro', 'calendar')}
${lbl('Dados pessoais')}${radio(true, 'Sem dados pessoais', 'Pessoas aparecem como código')}${radio(false, 'Com dados pessoais', 'Precisa da aprovação da Privacidade')}
<div class="t-caption" style="margin-top:6px">O arquivo fica no bucket privado; o link vale 24 h e o download fica na Auditoria.</div>`, btn('Gerar arquivo', 'download')),
'RE3 · Exportar: sem PII por padrão; com PII, aprovação e bucket privado');

/* ───── F · Sistema (saúde e incidentes) ───── */
add('si1-sistema', `${toolTop('sistema')}<div class="pad" style="margin-top:14px">${card(
  row('activity', 'API', '99,98% · 210 ms (p95)', dot('ok', 'ok')),
  row('webhook', 'Webhooks do Stripe', '3 falhas na última hora · reenvio', dot('atenção')),
  row('send', 'Fila de avisos (outbox)', '0 pendentes', dot('ok', 'ok')),
  row('timer', 'Jobs', '9 de 9 rodaram no horário', dot('ok', 'ok')),
  row('circle-exclamation-point', 'Erros no app', '14 hoje · 2 novos', dot('ver')),
)}${lbl('Incidentes')}${card(row('siren', 'Nenhum aberto', 'último: 28 de nov · resolvido'))}
<div class="t-caption" style="margin-top:10px">Os detalhes técnicos abrem no Cloud Logging e no Error Reporting.</div></div>`,
'SI1 · Sistema: saúde do que a operação sente; o técnico continua no Google Cloud');

add('si2-webhook', sheet('Evento com falha', `<div class="h-heading">charge.refunded</div><div class="t-caption" style="margin-top:2px">evt_3Qz…8Mn · recebido 10:12 · 3 tentativas</div>
${gap()}${kvs([['Erro', 'REFUND_NOT_FOUND'], ['Próxima tentativa do Stripe', '11:12'], ['Reservado', 'liberado após a falha'], ['requestId', 'a91f…c2']])}
${gap()}${note('Reprocessar é seguro: o evento nunca é aplicado duas vezes.', '', 'refresh-cw')}`, btn('Reprocessar agora', 'refresh-cw')),
'SI2 · Evento do Stripe com falha: estado da idempotência e reprocessar (Operação técnica)');

add('si3-jobs', page('Jobs', `${card(
  row('timer', 'Repasses', 'a cada hora · 10:00 ok · 4 transferências', dot('ok', 'ok'), false),
  row('timer', 'Lembretes', 'a cada 15 min · 10:45 ok', dot('ok', 'ok'), false),
  row('timer', 'Expirar reservas de estoque', 'a cada 5 min · 10:50 ok', dot('ok', 'ok'), false),
  row('timer', 'Conciliação', 'diário · 03:00 ok · 1 diferença', dot('ver'), false),
  row('timer', 'Avisos do dia', 'diário · 18:00 · ontem ok', dot('ok', 'ok'), false),
)}`),
'SI3 · Jobs: último resultado de cada um; não há "rodar agora" para job com dinheiro');

add('si4-incidente', sheet('Incidente', `<div class="h-heading">Pagamentos lentos</div><div class="t-caption" style="margin-top:2px">#INC-012 · aberto 28 de nov, 21:10 · Operação técnica</div>
<div style="margin-top:8px">${dot('resolvido 22:04', 'ok')}</div>
${lbl('Linha do tempo')}${tl([['21:10 · aberto por alerta', 'p95 de pagamento acima de 5 s'], ['21:25 · causa', 'Stripe com lentidão na região'], ['22:04 · resolvido', 'voltou ao normal']])}
${lbl('Envolve dado pessoal?')}${seg(['Não', 'Sim · vai à Privacidade'], 0)}`),
'SI4 · Incidente: linha do tempo e a pergunta que leva à Privacidade quando há dado pessoal');

/* ───── L · Configurações (regras e configuração) ───── */
add('cf1-configuracoes', `${toolTop('configuracoes')}<div class="pad" style="margin-top:14px">${card(
  row('scale', 'Regras vigentes', 'Taxas, prazos e políticas · só leitura'),
  row('sliders-horizontal', 'Configuração da operação', 'Alçadas, prazos internos, distribuição'),
  row('clipboard-check', 'Mudanças para aprovar', '1 · alçada do Atendimento 2', '<span class="badge" style="position:static">1</span>'),
  row('toggle-right', 'Chaves de funções', 'Ligar uma função aos poucos'),
)}<div class="t-caption" style="margin-top:10px;line-height:18px">Regra de dinheiro e de política (taxas, multa, prazos do comprador) muda por decisão do responsável e publicação. Em Configurações muda só a configuração da operação.</div></div>`,
'CF1 · Configurações: o que é regra (só leitura) e o que é configuração da operação (com aprovação)');

add('cf2-regras', page('Regras vigentes', `${lbl('Taxas da plataforma')}${kvs([['Passeio, aluguel, translado e entrada', '15%'], ['Ingresso', '10% + R$ 3,00 por ingresso'], ['Ingresso, organizador absorve', '12,5%']])}
${lbl('Prazos')}${kvs([['Repasse', '48 h depois do serviço'], ['Reclamação', 'até 48 h · decisão em 5 dias'], ['Denúncia de resposta', 'decisão em 3 dias'], ['Multa do proprietário', '20% · paga em 24 h'], ['Pix', 'serviço até 80 dias']])}`),
'CF2 · Regras vigentes: valores que o servidor usa agora (D14), só leitura');

add('cf3-config', page('Configuração da operação', `${lbl('Alçadas · reembolso e liberação')}${kvs([['Atendimento 1', 'até R$ 500,00'], ['Atendimento 2', 'até R$ 2.000,00'], ['Líder de atendimento', 'até R$ 5.000,00'], ['Aprovador financeiro', 'acima, com segunda pessoa a partir de R$ 20.000,00']])}
${lbl('Prazos internos')}${kvs([['Contato', 'primeira resposta em 24 h'], ['Verificação', '3 dias'], ['Força maior', '2 dias']])}
<div class="t-caption" style="margin-top:8px">Versão 7 · aprovada por Elisa T. e Hugo P. em 2 de dez</div>`, btn2('Propor mudança', 'pencil')),
'CF3 · Configuração da operação, com versão e quem aprovou (valores sugeridos: ponto 12)');

add('cf4-aprovar', sheet('Aprovar mudança', `<div class="h-heading">Alçada do Atendimento 2</div><div class="t-caption" style="margin-top:2px">Proposta por Elisa T. · Líder de atendimento · ontem</div>
${lbl('Mudança')}${kvs([['Hoje', 'até R$ 2.000,00'], ['Proposto', 'até R$ 3.000,00', 'acc'], ['A partir de', 'aprovação']])}
${lbl('Por quê')}<div class="t-body">42% dos casos de Atendimento 2 entre R$ 2.000 e R$ 3.000 esperam mais de 4 h por aprovação.</div>
${gap()}<div class="tbtn" style="padding:4px 0;color:var(--danger)">Recusar com motivo</div>`, btn('Aprovar')),
'CF4 · Aprovar mudança: antes e depois, motivo e vigência; desfazer é outra mudança');

add('cf5-chaves', page('Chaves de funções', `${card(
  swrow('Pedir ajuda no app', 'Jericoacoara · 25% das contas', true),
  swrow('Próximo caso', 'Grupos Atende+ · todos', true),
  swrow('Revelar dado pessoal', 'desligado', false),
)}${gap()}${note('Cada chave tem dono, motivo e data para sair do código.', '', 'toggle-right')}`),
'CF5 · Chaves de funções (ponto 11): ligar uma função para parte das contas e desligar sem publicar');

/* ───── G · Auditoria (registro) ───── */
add('au1-auditoria', `${toolTop('auditoria')}<div class="pad" style="margin-top:14px">${pills(['layout-grid', 'Todos'], ['wallet', 'user', 'layers', 'key-round', 'eye'])}${card(
  row(av('C'), 'Decidiu reclamação #C-48190', 'Carla M. · reembolso integral · serviço não aconteceu', meta('10:48')),
  row(av('C'), 'Abriu ficha de @ana.souza', 'Carla M. · pelo caso #C-48190', meta('10:42')),
  row(av('E'), 'Aprovou papel Atendimento 2', 'Elisa T. · para Fábio L. · até 7 de jun', meta('09:30')),
  row(av('H'), 'Aprovou mudança de configuração', 'Hugo P. · alçadas v7', meta('ontem')),
  row(av('G'), 'Pôs na lista de observação', 'Gustavo R. · Luau da Lagoa', meta('ontem')),
)}</div>`,
'AU1 · Auditoria: tudo que a equipe faz e lê, com motivo; ninguém edita ou apaga');

add('au2-entrada', sheet('Entrada da Auditoria', `${kvs([['Quem', 'Carla M. · Atendimento 1 · Atende+'], ['O quê', 'Decidiu reclamação'], ['Alvo', 'caso #C-48190 · pedido #vdV5jh456n'], ['Decisão', 'reembolso integral + multa'], ['Motivo', 'Serviço não aconteceu'], ['Nota', 'portaria fechada, 3 compradores'], ['Quando', 'hoje, 10:48:12 (Brasília)'], ['De onde', 'sessão 7f2… · Chrome · Brasil'], ['requestId', 'b42c…91']])}`),
'AU2 · Entrada: quem, o quê, alvo, motivo, nota, quando e de onde (sem PII de terceiros)');

/* ───── V · Privacidade (privacidade e pedidos legais) ───── */
add('pv1-privacidade', `${toolTop('privacidade')}<div class="pad" style="margin-top:14px">${card(
  row('user', 'Pedidos de titulares', '2 exportar · 1 excluir', dot('12 dias')),
  row('gavel', 'Pedidos de autoridades', '1 ofício · Polícia Civil', dot('5 dias')),
  row('siren', 'Incidentes com dado pessoal', 'nenhum aberto'),
  row('eye', 'Leituras fora do padrão', '1 pessoa da equipe hoje', dot('ver')),
)}<div class="t-caption" style="margin-top:10px">Encarregado (DPO): Inês V. · Privacidade</div></div>`,
'PV1 · Privacidade: pedidos de titulares e de autoridades, incidentes e leituras fora do padrão');

add('pv2-titular', sheet('Pedido do titular', `<div class="h-heading">Excluir conta</div><div class="t-caption" style="margin-top:2px">@pedro.n · pedido por ajuda@ em 3 de dez · resposta até 18 de dez</div>
${lbl('Identidade')}${card(row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Confirmada', 'código enviado ao e-mail da conta', '', false))}
${lbl('O que a exclusão faz')}${card(row('trash', 'Apaga perfil, favoritos, avaliações', 'e o cache de tradução delas', '', false), row('receipt', 'Anonimiza 3 compras', 'retenção fiscal', '', false))}
${gap()}${note('Mesmo caminho da exclusão pelo app, com as mesmas travas.', '', 'lock-keyhole')}`, btn('Excluir agora')),
'PV2 · Pedido do titular vindo de fora do app: confere identidade e usa a mesma exclusão do app');

add('pv3-autoridade', sheet('Pedido de autoridade', `<div class="h-heading">Ofício nº 1.234/2026</div><div class="t-caption" style="margin-top:2px">Polícia Civil do Ceará · recebido 4 de dez · prazo 12 de dez</div>
${lbl('Pede')}${card(row('user', 'Dados cadastrais de @joao.p', 'nome, e-mail, telefone', '', false), row('receipt', 'Compras de 1 a 30 de nov', '2 pedidos', '', false))}
${lbl('Análise do Jurídico')}${card(row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Base legal conferida', 'Marco Civil, art. 10 §3º · Inês V.', '', false))}`, btn('Gerar pacote cifrado', 'lock-keyhole')),
'PV3 · Pedido de autoridade: Jurídico confere a base legal; o pacote sai cifrado e fica na Auditoria');

add('pv4-incidente', sheet('Incidente com dado pessoal', `<div class="h-heading">E-mail enviado à pessoa errada</div><div class="t-caption" style="margin-top:2px">#INC-013 · aberto hoje, 08:30 · Privacidade</div>
${lbl('Avaliação')}${kvs([['Titulares afetados', '1'], ['Dados', 'nome e código do pedido'], ['Risco', 'baixo']])}
${lbl('Comunicação (Res. CD/ANPD nº 15/2024)')}${card(row('clock', 'ANPD', 'até 3 dias úteis · se houver risco relevante', meta('não exige')), row('mail', 'Titular', 'avisado hoje, 09:10', dot('feito', 'ok')))}`),
'PV4 · Incidente com dado pessoal: avaliação, prazos da ANPD e comunicação ao titular');
