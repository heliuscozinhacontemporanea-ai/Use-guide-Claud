/* ───── B · Busca (busca e fichas) ───── */
add('bu1-buscar', `${home('busca')}${sec('', `${field('lucas', 'search', false, true)}${gap(10)}
${pills(['layout-grid', 'Todos'], ['user', 'store', 'receipt', 'map-pinned', 'calendar'])}
${lbl('Pessoas')}${card(row(av('L'), '@lucas.m', 'Lucas M. · desde agosto de 2026'), row(av('L'), '@lucasf', 'Lucas F. · parceiro · 1 estabelecimento'))}
${lbl('Estabelecimentos e anúncios')}${card(row('store', 'Lucas Kite School', 'Passeio · Preá · verificado'))}
<div class="t-caption" style="margin-top:12px;line-height:18px">Código do pedido ou da reserva, @, nome, e-mail ou telefone exatos, CNPJ completo. Nunca por parte de e-mail, telefone ou documento.</div>`)}`,
'BU1 · Busca: um campo só para pessoa, estabelecimento, anúncio, evento, pedido e reserva');

add('bu2-pessoa', sheet('Pessoa', `<div style="display:flex;gap:12px;align-items:center">${av('A', 56)}<div><div class="h-heading">@ana.souza</div><div class="t-meta">Ana Souza · desde março de 2026 · pt-BR</div></div></div>
${gap()}${kvs([['E-mail', 'a***@g***.com · confirmado'], ['Telefone', '+55 88 9****-**12'], ['Conta', 'ativa', 'ok'], ['Segunda etapa', 'não usa']])}
${gap(8)}<div class="stats" style="grid-template-columns:repeat(4,1fr)">${[['4', 'Compras'], ['1', 'Reservas'], ['2', 'Avaliações'], ['1', 'Casos']].map(([n, l]) => `<div class="stat" style="padding:10px;text-align:center"><div class="n" style="font-size:20px">${n}</div><div class="t-caption">${l}</div></div>`).join('')}</div>
${lbl('Casos')}${card(row('receipt', 'Festa do Branco', 'Reclamação · decidida hoje', dot('procedente', 'ok')))}
${lbl('Compras recentes')}${card(row('ticket', 'Festa do Branco', '2 ingressos · 5 de dez', val('R$ 246,00')), row('map-pinned', 'Passeio de buggy', '3 pessoas · 28 de nov', val('R$ 450,00')))}
<div class="t-caption" style="margin-top:10px;display:flex;gap:6px;align-items:center">${I('eye', 14)} Você abriu esta ficha pelo caso #C-48190. Isso fica na Auditoria.</div>`, '', I('ellipsis', 22)),
'BU2 · Ficha da pessoa: tudo ligado a ela, dado pessoal mascarado; abrir fica na Auditoria com o motivo (regra 3)');

add('bu3-estabelecimento', sheet('Estabelecimento', `<div style="display:flex;gap:12px;align-items:center">${av('B', 56)}<div><div class="h-heading">Buggy do Preá</div><div class="t-meta">Passeio · Preá · desde maio de 2026</div></div></div>
${gap()}${kvs([['CNPJ', '**.***.***/0001-** · verificado', 'ok'], ['Dono', '@beto.aventuras'], ['Stripe', 'recebe e repassa', 'ok'], ['Plano', 'Anual · até 3 de mai de 2027'], ['Dívidas', 'nenhuma']])}
${lbl('Últimos 30 dias')}${stats(stat('Vendido', 'R$ 8.940,00', '41 reservas'), stat('Reclamações', '2', '1 procedente'), stat('Cancelados por ele', '0'), stat('Nota', '4,8', '32 avaliações'))}
${lbl('Anúncios')}${card(row('map-pinned', 'Passeio de buggy', '2 ofertas · publicado'), row('map-pinned', 'Aluguel de quadriciclo', '1 oferta · pausado'))}`, '', I('ellipsis', 22)),
'BU3 · Ficha do estabelecimento: documento mascarado, Stripe, plano, saúde, dívidas e anúncios');

add('bu4-pedido', sheet('Pedido', `<div class="h-heading">Festa do Branco</div><div class="t-caption" style="margin-top:2px">#vdV5jh456n · comprado em 5 de dez, 14:06 · @ana.souza</div>
${lbl('Pagamento')}${kvs([['Pix', 'R$ 246,00 · pago', 'ok'], ['2 ingressos', 'R$ 240,00'], ['Taxa de serviço', 'R$ 6,00'], ['Política', 'Moderada · gravada na compra'], ['Termos', 'versão 2026-11-03']])}
${lbl('Ingressos')}${card(row('ticket', 'Ingresso 1 · Ana S.', 'sem check-in', meta('reembolsado')), row('ticket', 'Ingresso 2 · transferido', 'para @rafa.c em 5 de dez', meta('reembolsado')))}
${lbl('Dinheiro depois da compra')}${card(row('hand-coins', 'Reembolso integral', 'R$ 246,00 · hoje, 10:48 · caso #C-48190', dot('enviado', 'ok'), false))}`),
'BU4 · Ficha do pedido: pagamento, política e termos gravados, ingressos, transferências e reembolsos');

add('bu5-reserva', sheet('Reserva', `<div class="h-heading">Passeio de buggy</div><div class="t-caption" style="margin-top:2px">#Rb81kq0 · Buggy do Preá · @ana.souza</div>
${lbl('Serviço')}${kvs([['Horário', 'sáb, 28 de nov, 08:00 (Fortaleza)'], ['Pessoas', '3 · por grupo'], ['Pago', 'R$ 450,00 · cartão'], ['Política', 'Flexível']])}
${lbl('No dia')}${card(row('map-pinned', '"Cheguei" às 07:51', 'no ponto de encontro', '', false), row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Check-in às 08:04', 'código conferido pelo prestador', '', false))}
${lbl('Repasse')}${kvs([['Ao parceiro', 'R$ 382,50 · enviado 30 de nov', 'ok']])}
<div class="t-caption" style="margin-top:10px">O código de check-in nunca aparece no console. O endereço de busca foi apagado depois do serviço.</div>`),
'BU5 · Ficha da reserva: horário no fuso do lugar, chegada, check-in e repasse; nunca o código');

add('bu6-anuncio', sheet('Anúncio', `<div class="h-heading">Passeio de buggy</div><div class="t-caption" style="margin-top:2px">Buggy do Preá · publicado · pt-BR (original), en e fr traduzidos</div>
${gap()}${kvs([['Verificação', 'em dia', 'ok'], ['Ofertas', '2 · Stripe pronto'], ['Avaliações', '4,8 · 32'], ['Denúncias', 'nenhuma'], ['Vaga paga', 'não']])}
${lbl('Qualidade')}${card(row('<span class="ok">' + I('circle-check', 18) + '</span>', 'Fotos, horários e preço', 'completos', '', false), row('<span class="warn">' + I('circle-exclamation-point', 18) + '</span>', 'Política em inglês', 'tradução pendente', '', false))}`, btn2('Pausar anúncio', 'circle-pause'), I('ellipsis', 22)),
'BU6 · Ficha do anúncio: verificação, ofertas, avaliações, denúncias e qualidade; pausar é da Confiança ou do Catálogo');

add('bu7-evento', sheet('Evento', `<div class="h-heading">Festa do Branco</div><div class="t-caption" style="margin-top:2px">Davi Produções · sáb, 5 de dez, 23:00 (Fortaleza)</div>
${gap()}${stats(stat('Vendidos', '120', 'de 300'), stat('Check-ins', '0', 'portaria não abriu?', 'warn'), stat('Reclamações', '3', 'mesmo motivo'), stat('Retido', 'R$ 648,00', '3 reclamações'))}
${lbl('Equipe da portaria')}${card(row(av('D'), '@davi.prod', 'dono · sem leitura registrada', '', false))}
${gap()}${note('Zero check-in num evento com 120 vendidos é sinal para a Confiança. O console já abriu um alerta.', 'warnb', 'shield-check')}`),
'BU7 · Ficha do evento: vendas, check-ins, reclamações e retidos; sinais estranhos viram alerta da Confiança');

add('bu8-quem-viu', sheet('Quem abriu esta ficha', `<div class="t-meta" style="margin-bottom:12px">@ana.souza · últimos 90 dias</div>${card(
  row(av('C'), 'Carla M. · Atendimento 1', 'hoje, 10:42 · caso #C-48190', '', false),
  row(av('B'), 'Bruno A. · Atendimento 1', 'dom, 09:13 · caso #C-48190', '', false),
  row(av('G'), 'Gustavo R. · Confiança', 'sex, 16:20 · sem caso · "conferir sinal"', dot('sem caso'), false),
)}${gap()}${note('Abrir uma ficha sem caso pede motivo. Mais de 30 aberturas sem caso por dia viram alerta para o Líder e a Privacidade.', '', 'eye')}`),
'BU8 · Quem abriu a ficha (Privacidade, Auditor e Líder da área): toda leitura com motivo (regra 3)');

add('bu9-acoes-conta', half(`<div class="t-title" style="margin-bottom:10px">@ana.souza</div>${card(
  row('log-out', 'Encerrar sessões', 'A pessoa entra de novo em todos os aparelhos'),
  row('ban', 'Bloquear conta', 'Só fraude confirmada, ligado a um caso'),
  row('download', 'Pedido de dados (LGPD)', 'Abre na Privacidade'),
)}${gap()}${note('Ninguém da equipe troca o e-mail, a senha ou o telefone de entrada de alguém, nem entra como a pessoa. A recuperação de conta é feita pela própria pessoa.', 'infob', 'lock-keyhole')}`),
'BU9 · Ações na conta: cada uma exige papel próprio e motivo; bloquear é da Confiança (ponto 9); não existe trocar o login de alguém nem entrar como a pessoa (regra 8)');

add('bu10-revelar', half(`<div class="h-heading">Mostrar e-mail completo</div><div class="t-meta" style="margin:6px 0 12px">Só Privacidade. Fica na Auditoria e no relatório de leituras.</div>
${chips('Pedido do titular', ['Pedido do titular', 'Ordem judicial', 'Sem outro meio de contato'])}${gap(10)}${field('Caso ou processo', 'file-text', true)}`, btn('Mostrar por 5 minutos')),
'BU10 · Revelar dado pessoal (só se aprovada a regra 6): papel próprio, motivo, tempo curto; CPF e CNPJ nunca');
