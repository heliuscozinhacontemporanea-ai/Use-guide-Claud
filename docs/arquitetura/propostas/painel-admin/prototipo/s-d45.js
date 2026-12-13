/* D45 (2026-12-13): concessão sem validade, com revisão trimestral e acesso temporário com data de fim.
   Usa os auxiliares da 0b; só as telas que mudam entram nas pranchas da D45. */
screens.length = 0;

const hojeD = 'Sexta-feira, 12 de março';
const homeD = (on, badges = {}, list = T0, letter = 'E') => head0(hojeD, letter) + tiles(on, list, badges);
const htmlD = (id) => screens.find((x) => x.includes(`id="${id}"`)).match(/<div class="phone [^"]*">([\s\S]*)<\/div><div class="label">/)[1];
const add320D = (id, html, caption, cls = '') =>
  screens.push(`<div class="shot w320" id="${id}"><div class="phone w320 ${cls}">${html}</div><div class="label">${caption}</div></div>`);
const hint = (t) => `<div class="t-caption" style="margin-top:6px">${t}</div>`;
/* linha da revisão: manter ou tirar, com alvo de toque de 44 px */
const revRow = (l, name, sub, done = false) =>
  `<div class="row" style="flex-wrap:wrap;row-gap:4px">${av(l)}<div class="tx"><div class="a">${name}</div><div class="b">${sub}</div></div>${
    done
      ? `<div class="rt">${dot('mantida', 'ok')}</div>`
      : `<div class="rt" style="flex-direction:row;gap:0;margin-right:-14px"><span class="tbtn" style="color:var(--muted)">Tirar</span><span class="tbtn">Manter</span></div>`
  }</div>`;

/* Dados do exemplo (hoje: sexta, 12 de março de 2027; a revisão de março abriu dia 1º e termina domingo, 14, às 23h59):
   Compras pt-BR (Atendimento 1): Bruno, Carla e Davi pendentes; Fábio e Igor (temporário até 30 de abr.) mantidos; Lia entrou em 1º de mar. e fica para junho.
   Compras en e fr (Atendimento 1): Gabriel pendente; Marta mantida.
   Cobertura (Atendimento 2): Hugo pendente; Júlia mantida; Bruno entrou hoje, temporário até 31 de mar., e não entra em revisão.
   Total da Elisa: 9 na revisão, 4 feitas, faltam 5. */

/* ───── 1 · Grupo e papel sem validade ───── */
add('eq5b-novo', sheet('Novo grupo', `${lbl('Nome')}${field('Compras en e fr', '')}${lbl('Papel')}${field('Atendimento 1', 'key-round')}
${lbl('Idiomas')}${chips(['en', 'fr'], ['pt-BR', 'en', 'fr'])}${lbl('Destinos')}${chips('Todos', ['Todos', 'Jericoacoara', 'Preá', 'Barrinha de Baixo'])}
${lbl('Dono do grupo')}${field('Elisa T. · Líder de atendimento', 'user-check')}${hint('Quem cuida do grupo: põe pessoas, convida e faz a revisão a cada 3 meses.')}`, btn('Criar grupo')),
'EQ5b · Novo grupo: sai o campo "Validade de cada concessão". O dono passa a fazer a revisão a cada 3 meses');

add('eq5-grupo', sheet('Grupo', `<div class="h-heading">Cobertura</div><div class="t-caption" style="margin-top:2px">Dono: Elisa T. · Líder de atendimento</div>
${lbl('Papel do grupo')}${kvs([['Papel', 'Atendimento 2'], ['Idiomas', 'pt-BR'], ['Destinos', 'todos'], ['Revisão', 'a cada 3 meses, pelo dono']])}
${lbl('Pessoas · 3')}${card(row(av('B'), 'Bruno S.', 'desde hoje · temporário até 31 de mar.'), row(av('H'), 'Hugo N.', 'desde 8 de dez.'), row(av('J'), 'Júlia F.', 'desde 8 de dez.'))}`,
`<div class="btns">${btn2('Convidar', 'user-plus')}${btn2('Editar', 'pencil')}</div>`),
'EQ5 · Grupo: a linha "Validade" vira "Revisão". Cada pessoa mostra desde quando está; só o acesso temporário mostra a data de fim');

add('eq7-papel', page('Atendimento 2', `<div class="t-meta" style="margin-bottom:10px">Camada 2 · especialista</div>${kvs([['Pode', 'o mesmo do Atendimento 1 e reabrir casos'], ['Passa adiante para', 'Líder de atendimento, Analista de confiança, Analista financeiro, Jurídico'], ['Quem concede', 'dono do grupo'], ['Aprovação', 'Administrador de acesso'], ['Revisão', 'a cada 3 meses, pelo dono do grupo'], ['Exige', 'treinamento do papel']])}`),
'EQ7 · Papel: "Validade 180 dias" vira "Revisão a cada 3 meses". O treinamento do papel diz o mesmo');

add('eq3-pessoa', sheet('Pessoa da equipe', `<div style="display:flex;gap:12px;align-items:center">${av('B', 56)}<div><div class="h-heading">Bruno S.</div><div class="t-meta">bruno.s@useguide.com.br</div></div></div>
${gap()}${kvs([['Situação', 'ativa', 'ok'], ['Convidado por', 'Elisa T.'], ['Termo', 'versão 1 · 8 de dez.'], ['LGPD', 'até dez. de 2027'], ['Contas declaradas', '1']])}
${lbl('Papéis')}${card(row('key-round', 'Atendimento 1', 'Grupo Compras pt-BR · desde 8 de dez.', `<span class="tbtn" style="padding:0">Encerrar</span>`, false), row('key-round', 'Atendimento 2', 'Grupo Cobertura · temporário até 31 de mar.', `<span class="tbtn" style="padding:0">Encerrar</span>`, false))}`,
`<div class="btns">${btn2('Propor papel', 'key-round')}${btn2('Desligar', 'user-minus')}</div>`),
'EQ3 · Pessoa: o papel sem data de fim; o temporário mostra até quando');

/* ───── 2 · Entrada: sem data de fim ou temporária ───── */
add('eq10-convidar', sheet('Convidar pessoa', `${lbl('E-mail de trabalho')}${field('nina.c@useguide.com.br', 'mail')}
${lbl('Grupo')}${field('Compras pt-BR (Atendimento 1)', 'users-round')}
${lbl('Acesso')}${seg(['Sem data de fim', 'Temporário'], 0)}<div class="t-caption" style="margin-top:-4px">O dono do grupo revisa a cada 3 meses.</div>
${lbl('Nota')}${area('Opcional, só na Auditoria')}`, btn('Criar convite', 'link')),
'EQ10 · Convidar: novo campo "Acesso". O padrão é sem data de fim');

add('eq10-temp', sheet('Convidar pessoa', `${lbl('E-mail de trabalho')}${field('rafael.m@useguide.com.br', 'mail')}
${lbl('Grupo')}${field('Cobertura (Atendimento 2)', 'users-round')}
${lbl('Acesso')}${seg(['Sem data de fim', 'Temporário'], 1)}
${lbl('Até')}${field('30 de abr. de 2027', 'calendar')}${hint('Termina às 23h59 (Brasília) desse dia. No máximo 180 dias.')}
${lbl('Nota')}${area('Opcional, só na Auditoria')}`, btn('Criar convite', 'link')),
'EQ10 · Acesso temporário: escolhe o último dia. O papel termina sozinho às 23h59 (Brasília)');

add('propor', sheet('Propor papel', `<div class="t-meta" style="margin-bottom:4px">Para Bruno S.</div>
${lbl('Grupo')}${card(row('users-round', 'Cobertura', 'Atendimento 2 · dono Elisa T.', `<span class="acc">${I('circle-check', 20)}</span>`, false), row('users-round', 'Compras en e fr', 'Atendimento 1 · dono Elisa T.', '', false))}
${lbl('Motivo')}${chips('Cobertura da equipe', ['Pessoa nova', 'Mudança de papel', 'Cobertura da equipe', 'Projeto', 'Outro'])}
${lbl('Acesso')}${seg(['Sem data de fim', 'Temporário'], 1)}${lbl('Até')}${field('31 de mar. de 2027', 'calendar')}${hint('Termina às 23h59 (Brasília) desse dia. No máximo 180 dias.')}`, btn('Enviar proposta')),
'EQ8 · Propor papel: o mesmo campo "Acesso"');

add('eq9b-decidir', sheet('Aprovar concessão', `${kvs([['Pessoa', 'Bruno S.'], ['Papel', 'Atendimento 2'], ['Grupo', 'Cobertura'], ['Escopo', 'pt-BR · todos os destinos'], ['Acesso', 'temporário · até 31 de mar. de 2027, 23h59'], ['Proposto por', 'Elisa T. · hoje, 10:12'], ['Motivo', 'Cobertura da equipe']])}
${gap()}${seg(['Aprovar', 'Recusar'], 0)}${chips('Justificado', ['Justificado', 'Outro'])}${gap(10)}${area('Nota (opcional, só na Auditoria)')}`, btn('Aprovar')),
'EQ9b · Aprovar: "Validade 180 dias depois de aprovar" vira "Acesso". Sem data de fim, aparece "sem data de fim · revisão a cada 3 meses"');

/* ───── 3 · Conta e Início ───── */
add('en6-conta', sheet('Minha conta', `<div style="display:flex;gap:12px;align-items:center">${av('B', 56)}<div><div class="h-heading">Bruno S.</div><div class="t-meta">bruno.s@useguide.com.br</div></div></div>
${gap()}${card(row('key-round', 'Meus papéis', 'Atendimento 1 · Atendimento 2 até 31 de mar.'), row('file-text', 'Termo e treinamentos', 'em dia até dez. de 2027'), row('user-check', 'Minhas contas no Use Guide', '1 conta'), row('smartphone', 'Sair de todos os aparelhos', 'inclusive deste'), row('languages', 'Idioma e tema', 'Português · escuro'))}
${gap()}${btn2('Sair do console', 'log-out')}`),
'EN6 · Minha conta: os papéis sem data; só o temporário mostra o fim');

add('in0b-atende', `${homeD('inicio', {}, ['inicio', 'auditoria'], 'B')}
${sec('Para você', `<div style="text-align:center;padding:28px 12px"><div class="brand" style="margin:0 auto;width:56px;height:56px">${I('circle-check-big', 26)}</div><div class="t-title" style="margin-top:14px">Nada para você agora</div><div class="t-meta" style="margin-top:6px">Quando houver algo do seu papel, aparece aqui.</div></div>`)}
${sec('Seu acesso', card(row('key-round', 'Atendimento 1', 'Grupo Compras pt-BR'), row('key-round', 'Atendimento 2', 'Grupo Cobertura · até 31 de mar.'), row('file-text', 'Termo e treinamentos', 'em dia até dez. de 2027')))}`,
'IN0b · Início de quem atende: "Seu acesso" sem data, menos o temporário');

add('in0-dono', `${homeD('inicio', { equipe: 5 }, T0, 'E')}
${sec('Para você', card(
  row('list-checks', 'Revisão de acessos', `faltam 5 de 9 · ${dot('termina em 2 dias')}`, '<span class="badge" style="position:static">5</span>'),
  row('link', 'Convites abertos', '1 · vence amanhã'),
))}
${sec('A equipe', stats(stat('Pessoas', '16', '15 ativas'), stat('Grupos', '3', 'Atendimento 1 e 2')))}`,
'IN0 · Início de quem é dono de grupo: a revisão aparece em "Para você" enquanto está aberta. Nos 3 últimos dias, o prazo fica destacado');

add('eq1-equipe', `${toolTop('equipe')}<div class="pad" style="margin-top:14px">${stats(stat('Pessoas', '16', '15 ativas · 1 no primeiro acesso'), stat('Grupos', '3'))}
${gap()}${card(row('user', 'Pessoas', '16'), row('users-round', 'Grupos', '3'), row('key-round', 'Papéis', '22 em 4 camadas'), row('clipboard-check', 'Concessões', 'nada para você'), row('link', 'Convites', '1 aberto'), row('list-checks', 'Revisão de acessos', 'março · faltam 5 de 9 · termina em 2 dias', '<span class="badge" style="position:static">5</span>'))}</div>`,
'EQ1 · Equipe: nova linha "Revisão de acessos". Fora da revisão, ela mostra a próxima: "abre em 1º de junho"');

/* ───── 4 · Revisão de acessos (EQ11, versão mínima) ───── */
const regraD = 'O que não for revisado até domingo, 14 de mar., 23h59 (Brasília), termina sozinho. Quem entrou há menos de 30 dias fica para a próxima revisão.';
add('eq11-revisao', page('Revisão de acessos', `<div class="t-meta">Março de 2027 · termina domingo, 14 de mar., 23h59</div>${gap(8)}${meter(44)}<div class="t-caption" style="margin-top:6px">4 de 9 feitas · faltam 5</div>
${gap(10)}${note(regraD, '', 'hourglass')}
${lbl('Compras pt-BR · Atendimento 1', 'faltam 3')}${card(
  revRow('B', 'Bruno S.', 'desde 8 de dez. · treinamento em dia'),
  revRow('C', 'Carla M.', 'desde 8 de dez. · treinamento em dia'),
  revRow('D', 'Davi R.', 'desde 9 de dez. · treinamento não feito'),
  revRow('F', 'Fábio L.', 'desde 8 de dez.', true),
  revRow('I', 'Igor T.', 'desde 11 de jan. · temporário até 30 de abr.', true),
)}
${lbl('Compras en e fr · Atendimento 1', 'faltam 1')}${card(
  revRow('G', 'Gabriel P.', 'desde 10 de dez. · treinamento em dia'),
  revRow('M', 'Marta V.', 'desde 10 de dez.', true),
)}
${lbl('Cobertura · Atendimento 2', 'faltam 1')}${card(
  revRow('H', 'Hugo N.', 'desde 8 de dez. · treinamento em dia'),
  revRow('J', 'Júlia F.', 'desde 8 de dez.', true),
)}`),
'EQ11 · Revisão de acessos: o dono vê só os próprios grupos. Manter é um toque; tirar pede motivo. A lista continua rolando até o grupo Cobertura');

add('eq11b-tirar', half(`<div class="h-heading">Tirar Atendimento 1 de Davi R.?</div><div class="t-meta" style="margin:6px 0 12px">Davi R. perde o papel na hora e sai do grupo Compras pt-BR. Os outros papéis continuam.</div>
${chips('Não precisa mais', ['Mudou de papel', 'Saiu do grupo', 'Não precisa mais', 'Segurança', 'Violou uma regra', 'Outro'])}${gap(10)}${area('Nota (opcional, só na Auditoria)')}`, btn('Tirar agora')),
'EQ11b · Tirar: os mesmos motivos de "Encerrar papel"; vale na hora e fica na Auditoria');

add('eq11-claro', htmlD('eq11-revisao'), 'EQ11 no tema claro', 'light');

const fr = (h) => h.replace('>Tirar<', '>Retirer<').replace('>Manter<', '>Garder<').replace('mantida', 'gardé');
add320D('eq11-fr-320', page('Revue des accès', `<div class="t-meta">Mars 2027 · se termine dimanche 14 mars, 23 h 59</div>${gap(8)}${meter(44)}<div class="t-caption" style="margin-top:6px">4 sur 9 faites · il en reste 5</div>
${gap(10)}${note('Ce qui n’est pas revu avant dimanche 14 mars, 23 h 59 (heure de Brasília), prend fin tout seul. Les personnes arrivées il y a moins de 30 jours passent à la revue suivante.', '', 'hourglass')}
${lbl('Achats pt-BR · Support 1', 'il en reste 3')}${card(
  fr(revRow('B', 'Bruno S.', 'depuis le 8 déc. · formation à jour')),
  fr(revRow('C', 'Carla M.', 'depuis le 8 déc. · formation à jour')),
  fr(revRow('D', 'Davi R.', 'depuis le 9 déc. · formation pas faite')),
  fr(revRow('F', 'Fábio L.', 'depuis le 8 déc.', true)),
  fr(revRow('I', 'Igor T.', 'depuis le 11 janv. · temporaire jusqu’au 30 avr.', true)),
)}`),
'EQ11 em francês e 320 px: os botões quebram para a linha de baixo, nada cortado');

add320D('eq10-fr-320', sheet('Inviter une personne', `${lbl('E-mail professionnel')}${field('rafael.m@useguide.com.br', 'mail')}
${lbl('Groupe')}${field('Renfort (Support 2)', 'users-round')}
${lbl('Accès')}${seg(['Sans date de fin', 'Temporaire'], 1)}
${lbl('Jusqu’au')}${field('30 avr. 2027', 'calendar')}${hint('Prend fin à 23 h 59 (heure de Brasília) ce jour-là. 180 jours au maximum.')}`, btn('Créer l’invitation', 'link')),
'EQ10 em francês e 320 px: as duas opções cabem no seletor');

/* ───── 5 · Computador ───── */
const revBtns = `<span class="tbtn" style="color:var(--muted);padding:0 10px">Tirar</span><span class="tbtn" style="padding:0 0 0 10px">Manter</span>`;
const pcRow = (p, g, r, desde, fim, tr, trCls, done, sel = false) =>
  `<tr${sel ? ' class="selrow"' : ''}><td>${p}</td><td>${g}</td><td>${r}</td><td>${desde}</td><td>${fim}</td><td class="${trCls}">${tr}</td><td class="r">${done ? dot('mantida', 'ok') : revBtns}</td></tr>`;
addWide('pc-eq11', `${rail0('equipe')}<div class="dmain">${dtop0('Revisão de acessos', 'Março de 2027 · termina domingo, 14 de mar., 23h59')}<div class="dcols">
<div class="dcol" style="width:320px"><div class="bd" style="padding-top:16px">${stats(stat('Feitas', '4 de 9', 'faltam 5'))}${gap(10)}${meter(44)}${gap()}${note(regraD, '', 'hourglass')}</div></div>
<div class="dcol" style="flex:1"><div class="bd" style="padding-top:8px"><table class="table"><tr><th>Pessoa</th><th>Grupo</th><th>Papel</th><th>Desde</th><th>Fim</th><th>Treinamento</th><th class="r">Revisão</th></tr>
${pcRow('Bruno S.', 'Compras pt-BR', 'Atendimento 1', '8 dez.', '—', 'em dia', 'ok', false)}
${pcRow('Carla M.', 'Compras pt-BR', 'Atendimento 1', '8 dez.', '—', 'em dia', 'ok', false)}
${pcRow('Davi R.', 'Compras pt-BR', 'Atendimento 1', '9 dez.', '—', 'falta', 'warn', false, true)}
${pcRow('Gabriel P.', 'Compras en e fr', 'Atendimento 1', '10 dez.', '—', 'em dia', 'ok', false)}
${pcRow('Hugo N.', 'Cobertura', 'Atendimento 2', '8 dez.', '—', 'em dia', 'ok', false)}
${pcRow('Fábio L.', 'Compras pt-BR', 'Atendimento 1', '8 dez.', '—', 'em dia', 'ok', true)}
${pcRow('Igor T.', 'Compras pt-BR', 'Atendimento 1', '11 jan.', '30 abr.', 'em dia', 'ok', true)}
${pcRow('Marta V.', 'Compras en e fr', 'Atendimento 1', '10 dez.', '—', 'em dia', 'ok', true)}
${pcRow('Júlia F.', 'Cobertura', 'Atendimento 2', '8 dez.', '—', 'em dia', 'ok', true)}</table></div></div>
</div></div>`,
'PC · Revisão no computador: as pendentes primeiro, manter ou tirar na própria linha');

addWide('pc4-equipe', `${rail0('equipe')}<div class="dmain">${dtop0('Equipe', 'Grupo Compras pt-BR')}<div class="dcols">
<div class="dcol" style="width:340px"><div class="bd" style="padding-top:16px">${kvs([['Dono', 'Elisa T.'], ['Papel', 'Atendimento 1'], ['Idiomas', 'pt-BR'], ['Destinos', 'todos'], ['Revisão', 'a cada 3 meses, pelo dono']])}${gap()}${btn2('Convidar para o grupo', 'user-plus')}</div></div>
<div class="dcol" style="flex:1"><div class="bd" style="padding-top:8px"><table class="table"><tr><th>Pessoa</th><th>Situação</th><th>Desde</th><th>Fim</th><th>Revisão</th><th>Termo</th><th>LGPD</th><th>Treinamento</th></tr>
<tr><td>Bruno S.</td><td class="ok">ativa</td><td>8 dez.</td><td>—</td><td class="warn">pendente</td><td>v1</td><td>até dez. 2027</td><td class="ok">feito</td></tr>
<tr><td>Carla M.</td><td class="ok">ativa</td><td>8 dez.</td><td>—</td><td class="warn">pendente</td><td>v1</td><td>até dez. 2027</td><td class="ok">feito</td></tr>
<tr><td>Davi R.</td><td class="ok">ativa</td><td>9 dez.</td><td>—</td><td class="warn">pendente</td><td>v1</td><td>até dez. 2027</td><td class="warn">falta</td></tr>
<tr><td>Fábio L.</td><td class="ok">ativa</td><td>8 dez.</td><td>—</td><td class="ok">mantida 9 mar.</td><td>v1</td><td>até dez. 2027</td><td class="ok">feito</td></tr>
<tr class="selrow"><td>Igor T.</td><td class="ok">ativa</td><td>11 jan.</td><td>30 abr.</td><td class="ok">mantida 10 mar.</td><td>v1</td><td>até jan. 2028</td><td class="ok">feito</td></tr>
<tr><td>Lia S.</td><td class="warn">primeiro acesso</td><td>1 mar.</td><td>—</td><td>junho</td><td>v1</td><td>até mar. 2028</td><td class="warn">falta</td></tr></table></div></div>
</div></div>`,
'PC4 · Equipe no computador: a coluna "Vence" vira "Fim" (só o temporário tem data) e entra a coluna "Revisão"; quem entrou há menos de 30 dias fica para junho');
