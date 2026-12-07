/* ───── T · Equipe (equipe e acesso) ───── */
add('eq1-equipe', `${toolTop('equipe')}<div class="pad" style="margin-top:14px">${stats(stat('Pessoas', '152', '146 com segunda etapa'), stat('Organizações', '3', 'Use Guide e 2 fornecedores'))}
${gap()}${card(row('user', 'Pessoas', '152 · 6 sem acesso há 30 dias'), row('users-round', 'Grupos', '14'), row('key-round', 'Papéis', '22 em 4 camadas'), row('clipboard-check', 'Pedidos de acesso', '4 para você', '<span class="badge" style="position:static">4</span>'), row('list-checks', 'Revisão de acessos', 'dezembro · 71% feita', dot('6 dias')), row('building-complex', 'Organizações', 'Use Guide, Atende+, Língua Viva'), row('siren', 'Acesso de emergência', 'nenhum ativo'))}</div>`,
'EQ1 · Equipe: quem é da equipe, em que grupo, com que papel, e os pedidos de acesso');

add('eq2-pessoas', page('Pessoas', `${field('Buscar pela pessoa ou e-mail', 'search', true, true)}${gap(10)}${pills(['layout-grid', 'Todas'], [], ['Use Guide', 'Atende+', 'Língua Viva'])}${card(
  row(av('C'), 'Carla M.', 'Atendimento 1 · Atende+', meta('agora')),
  row(av('E'), 'Elisa T.', 'Líder de atendimento · Use Guide', meta('agora')),
  row(av('F'), 'Fábio L.', 'Atendimento 1 → 2 pedido · Atende+', meta('ontem')),
  row(av('G'), 'Gustavo R.', 'Analista de confiança · Use Guide', meta('agora')),
  row(av('I'), 'Inês V.', 'Privacidade · Use Guide', meta('2 dias')),
)}`, btn('Convidar pessoa', 'user-plus')),
'EQ2 · Pessoas da equipe, por organização');

add('eq3-pessoa', sheet('Pessoa da equipe', `<div style="display:flex;gap:12px;align-items:center">${av('F', 56)}<div><div class="h-heading">Fábio L.</div><div class="t-meta">fabio.l@atendemais.com.br · Atende+</div></div></div>
${gap()}${kvs([['Segunda etapa', 'app autenticador', 'ok'], ['Último acesso', 'ontem, 16:02'], ['Treinamentos', 'em dia até out de 2027'], ['Contas declaradas', '1 pessoal']])}
${lbl('Papéis')}${card(row('key-round', 'Atendimento 1', 'Grupo Compras pt-BR · pt-BR, fr · até 5 de jun', '', false), row('hourglass', 'Atendimento 2', 'pedido por Elisa T. · aguardando', dot('pedido'), false))}`, btn2('Desligar da equipe', 'user-minus')),
'EQ3 · Pessoa da equipe: papéis com escopo e validade, segunda etapa, treinamentos e desligamento');

add('eq3b-desligar', half(`<div class="h-heading">Desligar Fábio L.?</div><div class="t-meta" style="margin:6px 0 12px">Na hora: sai de todos os aparelhos e perde os papéis. Os 2 casos dele voltam à fila. O histórico fica na Auditoria.</div>
${chips('Saiu da empresa', ['Saiu da empresa', 'Mudou de função', 'Fim do contrato', 'Segurança'])}`, btn('Desligar agora')),
'EQ3b · Desligar: revoga sessões (revokeRefreshTokens) e papéis no mesmo instante');

add('eq4-grupos', page('Grupos', `${card(
  row('users-round', 'Compras pt-BR · Atende+', '12 pessoas · Atendimento 1 · líder Elisa T.'),
  row('users-round', 'Compras en e fr · Língua Viva', '3 pessoas · Atendimento 1'),
  row('users-round', 'Atendimento 2 · Use Guide', '4 pessoas · Atendimento 2'),
  row('users-round', 'Confiança · Use Guide', '3 pessoas · Analista e Líder'),
  row('users-round', 'Financeiro · Use Guide', '2 pessoas · Analista e Aprovador'),
)}`, btn2('Novo grupo', 'plus')),
'EQ4 · Grupos: cada grupo tem um papel, um escopo e um dono');

add('eq5-grupo', sheet('Grupo', `<div class="h-heading">Compras pt-BR · Atende+</div><div class="t-caption" style="margin-top:2px">Dono: Elisa T. · Líder de atendimento</div>
${lbl('Papel do grupo')}${kvs([['Papel', 'Atendimento 1'], ['Filas', 'Compras pt-BR, Contatos sem compra'], ['Idiomas', 'pt-BR'], ['Destinos', 'todos'], ['Validade', '180 dias, renova na revisão']])}
${lbl('Quem põe pessoas aqui')}${card(row('user-check', 'O dono do grupo', 'sem aprovação extra · avisa o Administrador de acesso', '', false))}
${lbl('Pessoas · 12')}${card(row(av('C'), 'Carla M.', 'desde 2 de dez'), row(av('F'), 'Fábio L.', 'desde 15 de nov'))}`, btn2('Adicionar pessoa', 'user-plus')),
'EQ5 · Grupo: papel, escopo (filas, idiomas, destinos), validade e quem pode pôr pessoas (delegação)');

add('eq6-papeis', page('Papéis', `${lbl('Camada 1 · linha de frente')}${card(row('key-round', 'Atendimento 1', 'até R$ 500,00'), row('key-round', 'Moderação', 'denúncias'), row('key-round', 'Editor de catálogo', 'Use Guide'))}
${lbl('Camada 2 · especialistas')}${card(row('key-round', 'Atendimento 2', 'até R$ 2.000,00'), row('key-round', 'Analista de confiança'), row('key-round', 'Analista financeiro'), row('key-round', 'Parcerias'))}
${lbl('Camada 3 · líderes')}${card(row('key-round', 'Líder de atendimento', 'até R$ 5.000,00 · aprova'), row('key-round', 'Aprovador financeiro'))}
<div class="t-caption" style="margin-top:8px">+ 13 papéis (camadas 3 e 4 e transversais). Papéis são definidos no código; o console só concede.</div>`),
'EQ6 · Papéis por camada; o catálogo completo está na proposta (seção 4)');

add('eq7-papel', page('Atendimento 2', `<div class="t-meta" style="margin-bottom:10px">Camada 2 · especialista</div>${kvs([['Ferramentas', 'Início, Casos, Busca, Procedimentos, Comunicação (usar)'], ['Pode', 'decidir casos de compra, pedir informação, encaminhar'], ['Alçada', 'até R$ 2.000,00'], ['Passa adiante para', 'Líder de atendimento, Confiança, Financeiro, Jurídico'], ['Quem concede', 'Líder de atendimento'], ['Aprovação', 'Administrador de acesso'], ['Validade', '180 dias'], ['Exige', 'treinamento Atendimento 2 · segunda etapa']])}`),
'EQ7 · Papel: o que pode, alçada, para quem passa adiante, quem concede, quem aprova e por quanto tempo');

add('eq8-pedir', sheet('Pedir acesso', `${lbl('Para')}${card(row(av('F'), 'Fábio L.', 'Atende+ · Atendimento 1', '', false))}${lbl('Papel')}${field('Atendimento 2', 'key-round')}
${lbl('Escopo')}${chips(['pt-BR', 'fr'], ['pt-BR', 'en', 'fr'])}${lbl('Por quanto tempo')}${chips('180 dias', ['30 dias', '90 dias', '180 dias'])}
${lbl('Por quê')}${area('Fábio tem nota 4,8 na Qualidade e fala francês; a fila en e fr está sem Atendimento 2.', true)}
<div class="t-caption" style="margin-top:8px">Vai para: Hugo P. · Administrador de acesso. A Atende+ pode ter Atendimento 2.</div>`, btn('Enviar pedido', 'send')),
'EQ8 · Pedir acesso (para si ou para alguém do grupo): papel, escopo, validade e motivo');

add('eq9-pedidos', page('Pedidos de acesso', `${seg(['Para você · 4', 'Feitos por você'], 0)}${card(
  row('key-round', 'Fábio L. → Atendimento 2', 'Atende+ · pt-BR, fr · 180 dias · Elisa T.', meta('ontem')),
  row('key-round', 'Joana P. → Analista financeiro', 'Use Guide · 90 dias · Hugo P.', meta('2 dias')),
  row('key-round', 'Lia S. → Moderação', 'Atende+ · 180 dias · Elisa T.', meta('2 dias')),
  row('siren', 'Diego S. → Emergência', 'Aprovador financeiro · 1 h', dot('agora', 'danger')),
)}${gap()}${note('Ninguém aprova pedido próprio nem papel acima do seu.', '', 'lock-keyhole')}`),
'EQ9 · Pedidos de acesso para aprovar; emergência no topo');

add('eq10-convidar', sheet('Convidar pessoa', `${lbl('E-mail de trabalho')}${field('lia.s@atendemais.com.br', 'mail')}${lbl('Organização')}${chips('Atende+', ['Use Guide', 'Atende+', 'Língua Viva'])}
${lbl('Grupo')}${field('Compras pt-BR · Atende+ (Atendimento 1)', 'users-round')}${gap()}
${note('O convite vale 72 h. A pessoa cria a conta da equipe, ativa a segunda etapa e faz os treinamentos antes de ver qualquer caso.', '', 'user-plus')}`, btn('Enviar convite', 'send')),
'EQ10 · Convidar: conta da equipe nasce pelo convite, nunca a partir de uma conta de comprador');

add('eq11-revisao', page('Revisão de acessos', `<div class="t-meta" style="margin-bottom:6px">Dezembro · termina em 6 dias · você revisa 12 pessoas</div>${meter(71)}${gap()}${card(
  row(av('C'), 'Carla M.', 'Atendimento 1 · usou hoje', '<div class="btns" style="gap:6px"><span class="tag" style="color:var(--accent)">Manter</span><span class="tag">Remover</span></div>', false),
  row(av('K'), 'Kátia O.', 'Atendimento 1 · sem uso há 41 dias', '<div class="btns" style="gap:6px"><span class="tag">Manter</span><span class="tag" style="color:var(--danger)">Remover</span></div>', false),
)}${gap()}${note('Papel não revisado até o fim da campanha expira sozinho.', '', 'hourglass')}`),
'EQ11 · Revisão de acessos trimestral: o dono do grupo mantém ou remove; sem revisão, expira');

add('eq12-emergencia', sheet('Acesso de emergência', `${note('Use só quando algo grave não pode esperar o pedido normal. Tudo que você fizer fica destacado na Auditoria e vai para o Responsável do produto.', 'dangerb', 'siren')}
${lbl('Papel')}${field('Aprovador financeiro', 'key-round')}${lbl('Por quê')}${area('Reembolsos em massa do Luau da Lagoa; o Aprovador está fora do turno.', true)}
${lbl('Segunda pessoa que confirma')}${field('Hugo P. · Administrador de acesso', 'user-check')}<div class="t-caption" style="margin-top:8px">Dura 1 hora e não renova.</div>`, btn('Pedir confirmação', 'send')),
'EQ12 · Acesso de emergência: 1 h, segunda pessoa confirma, tudo destacado na Auditoria');

add('eq13-organizacoes', page('Organizações', `${card(
  row('building-complex', 'Use Guide', '118 pessoas · todos os papéis'),
  row('building-complex', 'Atende+', 'fornecedor · 31 pessoas · até out de 2027'),
  row('building-complex', 'Língua Viva', 'fornecedor · 3 pessoas · en e fr'),
)}${lbl('O que a Atende+ pode ter')}${kvs([['Papéis', 'Atendimento 1 e 2, Moderação, Líder de atendimento'], ['Nunca', 'Financeiro, Privacidade, Configurações, Equipe'], ['Revelar dado', 'não'], ['Exportar', 'não']])}`),
'EQ13 · Organizações: o teto de papéis de cada fornecedor, pelo contrato');
