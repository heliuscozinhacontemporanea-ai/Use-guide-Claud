/* ───── R · Confiança (confiança e segurança) ───── */
add('co1-confianca', `${toolTop('confianca')}<div class="pad" style="margin-top:14px">${lbl('Sinais de hoje')}${card(
  row('shield-exclamation-point', 'Festa do Branco', '120 vendidos, 0 check-ins, 3 reclamações', dot('novo', 'danger')),
  row('shield-exclamation-point', '@novo.passeio', '5 anúncios em 1 h com as mesmas fotos', dot('novo')),
  row('shield-exclamation-point', 'Carla M. · equipe', '34 fichas abertas sem caso hoje', dot('equipe')),
)}${lbl('Filas')}${card(row('shield-check', 'Verificações', '4 em análise', meta('2 dias')), row('key-round', 'Assumir anúncio', '2 pedidos', meta('3 dias')), row('flag', 'Denúncias', '3 abertas', dot('amanhã')), row('eye', 'Lista de observação', '7 contas e estabelecimentos'))}</div>`,
'CO1 · Confiança: sinais automáticos (regras simples, sem modelo de risco) e as filas de confiança');

add('co2-verificacoes', page('Verificações', `${seg(['Em análise · 4', 'Aprovadas', 'Recusadas'], 0)}${card(
  row('shield-check', 'Quadri Jeri', 'CNPJ ***/0001-** · 3 arquivos', meta('2 dias')),
  row('shield-check', 'Lucas Kite School', 'CNPJ ***/0001-** · 2 arquivos', meta('1 dia')),
  row('shield-check', 'Luau da Lagoa', 'CNPJ ***/0001-** · 2 arquivos · reenvio', meta('5 h')),
  row('shield-check', 'Sabores do Preá', 'CNPJ ***/0001-** · 3 arquivos', meta('2 h')),
)}`),
'CO2 · Verificações de estabelecimento (D12) como fila da Confiança');

add('co3-verificacao', sheet('Verificação', `<div class="h-heading">Quadri Jeri</div><div class="t-caption" style="margin-top:2px">Aluguel · Jericoacoara · enviado em 5 de dez</div>
${lbl('Documentos (abrem só aqui)')}${card(row('file-text', 'Cartão CNPJ', 'PDF · 1 página'), row('id-card', 'Documento do responsável', 'foto · frente e verso'), row('file-text', 'Alvará municipal', 'PDF · 2 páginas'))}
${lbl('Conferir')}${card(swrow('Razão social igual ao cadastro', '', true), swrow('Responsável é sócio ou procurador', '', true), swrow('Endereço na região do anúncio', '', false))}
<div class="t-caption" style="margin-top:10px">O CNPJ só aparece mascarado; a busca por CNPJ repetido funciona sem abrir o número.</div>`, btn('Decidir')),
'CO3 · Verificação: documentos privados, conferência guiada pelo procedimento e decisão com motivo');

add('co4-assumir', sheet('Assumir anúncio', `<div class="h-heading">Pousada Vila Preá</div><div class="t-caption" style="margin-top:2px">Anúncio do Use Guide · 2 pedidos</div>
${lbl('Pedidos')}${card(row(av('M'), '@marcos.vp', 'CNPJ verificado · conta de luz no endereço', dot('mais forte', 'ok')), row(av('S'), '@sol.hospedagens', 'Sem CNPJ verificado · só fotos', meta('fraco')))}
${gap()}${note('Aprovar um recusa o outro com o motivo "outro dono comprovado". Os dois são avisados.', '', 'key-round')}`, btn('Decidir')),
'CO4 · "Assumir anúncio" (D35): pedidos concorrentes lado a lado');

add('co5-denuncias', page('Denúncias', `${pills(['layout-grid', 'Todas'], ['message-square-text', 'map-pinned', 'star', 'user'])}${card(
  row('message-square-text', 'Cantinho do Preá', 'Resposta · ofensiva ou desrespeitosa', dot('amanhã')),
  row('message-square-text', 'Trilhas de Jeri', 'Resposta · expõe dados pessoais', dot('em 2 dias', 'ok')),
  row('message-square-text', 'Quadri Jeri', 'Resposta · fraude ou golpe', dot('em 3 dias', 'ok')),
)}${gap()}${note('Cada denúncia tem prazo de 3 dias e decisão com motivo.', '', 'flag')}`),
'CO5 · Denúncias: hoje só de resposta (prazo de 3 dias); os outros tipos dependem do ponto 14');

add('co6-observacao', page('Lista de observação', `${card(
  row('store', 'Luau da Lagoa', '10 reclamações no mesmo dia · até 6 de jan', meta('Gustavo R.')),
  row('user', '@joao.p', '3 contestações em 60 dias · até 3 de mar', meta('Gustavo R.')),
  row('store', '@novo.passeio', 'Fotos repetidas · até 14 de dez', meta('automático')),
)}${gap()}${note('Estar na lista não bloqueia nada: os casos dessa conta vão para a Confiança e o sinal fica em destaque. Toda entrada tem motivo e data para sair.', '', 'eye')}`),
'CO6 · Lista de observação: atenção sem punição, sempre com motivo e validade');

add('co7-suspender', sheet('Suspender parceiro', `<div class="h-heading">Luau da Lagoa</div><div class="t-caption" style="margin-top:2px">@lagoa.eventos · 1 estabelecimento</div>
${lbl('O que acontece')}${card(row('ban', 'Perde o painel de parceiro', 'o painel mostra "conta suspensa"', '', false), row('ticket', '12 vendas futuras · R$ 4.380,00', 'veja o que acontece com elas antes de confirmar', '', false))}
${lbl('Motivo')}${chips('Fraude', ['Fraude', 'Reclamações repetidas', 'Pedido do parceiro', 'Outro'])}
${lbl('Caso')}${field('#C-48233 · 10 reclamações do luau', 'file-text')}${gap()}
${note('Parceiro com vendas futuras: a suspensão precisa da aprovação de um Líder de confiança (quatro olhos).', 'warnb', 'clipboard-check')}`, btn('Pedir aprovação', 'send')),
'CO7 · Suspender parceiro: efeitos da D8, motivo, caso ligado e aprovação quando há dinheiro em jogo');

add('co8-bloquear', sheet('Bloquear conta', `<div class="h-heading">@joao.p</div><div class="t-caption" style="margin-top:2px">Comprador · desde junho de 2026</div>
${lbl('Por quê')}${chips('Fraude confirmada', ['Fraude confirmada'])}${gap(8)}${field('#C-48102 · "cliente sem código" e serviço negado', 'file-text')}
${lbl('O que acontece')}${card(row('log-out', 'Sai de todos os aparelhos', 'e não entra mais', '', false), row('ticket', '1 reserva futura', 'cancelada com reembolso integral', '', false))}
${gap()}${note('A pessoa é avisada com o motivo e pode pedir revisão pelo Pedir ajuda. Desbloquear também fica na Auditoria.', '', 'circle-exclamation-point')}`, btn('Bloquear')),
'CO8 · Bloquear comprador por fraude confirmada (D20), só com caso; efeito nas compras futuras é o ponto 9');
