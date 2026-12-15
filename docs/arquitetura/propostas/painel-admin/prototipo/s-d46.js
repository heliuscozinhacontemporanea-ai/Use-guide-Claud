/* D46 (dono do grupo ao desligar, encerrar papel e tirar na revisão) e D47 (aviso de versão nova do
   console), 2026-12-15. Usa os auxiliares da 0b e da D45; só as telas que mudam entram nas pranchas.

   Dados do exemplo (2027):
   Grupo "Líderes de atendimento" (Líder de atendimento, dono Ana A., Administrador de acesso): Elisa T.
   (desde 8 de dez.), Rui P. (desde 10 de mar.) e Tiago B. (temporário até 14 de jun., cobertura de férias).
   Elisa T. cuida de "Compras pt-BR" (Atendimento 1, 6 pessoas) e "Cobertura" (Atendimento 2, 3 pessoas).
   Tiago B. cuidava de "Compras en e fr" (Atendimento 1, 2 pessoas): o temporário dele terminou em 14 de
   jun., 23h59, e o grupo ficou sem quem cuida (regra 6).
   Quem pode cuidar de grupo hoje: Ana A. (você), Marcos L. (Líder de parcerias), Responsável T. e Rui P.
   Ana A. desliga Elisa T. por fim do contrato (regras 1 a 4). */
screens.length = 0;

const hoje46 = 'Terça-feira, 15 de junho';
const home46 = (on, badges = {}) => head0(hoje46, 'A') + tiles(on, T0, badges);
const html46 = (id) => screens.find((x) => x.includes(`id="${id}"`)).match(/<div class="phone [^"]*">([\s\S]*)<\/div><div class="label">/)[1];
const add320x = (id, html, caption, cls = '') =>
  screens.push(`<div class="shot w320" id="${id}"><div class="phone w320 ${cls}">${html}</div><div class="label">${caption}</div></div>`);
const hint46 = (t) => `<div class="t-caption" style="margin-top:6px">${t}</div>`;
const btnD = (t) => `<div class="btnd">${t}</div>`;
const warnIc = (ic = 'triangle-alert') => `<span class="warn">${I(ic, 18)}</span>`;
/* página cheia do console (as decisões e os formulários entram por cima, com o <) */
const pg = (t, body, bottom = '') => `${nav(t)}<div class="pad scrollpad">${body}</div>${bottom ? `<div class="bottom">${bottom}</div>` : ''}`;
const intro = (h, b) => `<div class="h-heading" style="margin-top:4px">${h}</div><div class="t-meta" style="margin-top:6px">${b}</div>`;
/* lista nativa de escolha (a mesma do "Dono do grupo" no EQ5b) */
const sel = (v, ph = false, err = '') =>
  `<div class="field sel ${err ? 'err' : ''}"><span class="${ph ? 'ph' : ''}" style="flex:1;min-width:0">${v}</span><span class="muted">${I('chevron-down', 18)}</span></div>${err ? `<div class="ferr">${err}</div>` : ''}`;
/* um grupo da pessoa: nome, papel e pessoas, e quem passa a cuidar */
const ownerCard = (g, sub, v, opts = {}) =>
  `<div class="card ocard ${opts.fresh ? 'fresh' : ''}">${row('users-round', g, sub, opts.fresh ? tag(opts.fresh) : '', false)}<div class="opick"><div class="olbl">${opts.label ?? 'Quem passa a cuidar'}</div>${sel(v || (opts.ph ?? 'Escolha quem cuida'), !v, opts.err)}</div></div>`;
const groupsSec = (who, n, cards, text = 'Cada grupo precisa de alguém que cuide: escolha antes de desligar.') =>
  `${lbl(`Grupos que ${who} cuida · ${n}`)}<div class="t-meta" style="margin:-2px 0 10px">${text}</div>${cards.join('')}`;
const reasons46 = (on, list) => `${lbl('Motivo')}${chips(on, list)}${gap(12)}${area('Nota (opcional, só na Auditoria)')}`;
const OFF = ['Saiu da empresa', 'Fim do contrato', 'Segurança', 'Violou uma regra', 'Outro'];
const REV = ['Mudou de papel', 'Saiu do grupo', 'Não precisa mais', 'Segurança', 'Violou uma regra', 'Outro'];
const offIntro = intro('Desligar Elisa T.?', 'Na hora: sai de todos os aparelhos, perde os papéis e a conta é apagada. Nome e e-mail saem da ficha. O histórico fica na Auditoria.');

/* ───── 1 · Desligar quem cuida de grupos (regras 1 a 3) ───── */
add('eq3-elisa', pg('Pessoa da equipe', `<div style="display:flex;gap:12px;align-items:center">${av('E', 56)}<div><div class="h-heading">Elisa T.</div><div class="t-meta">elisa.t@useguide.com.br</div></div></div>
${gap()}${kvs([['Situação', 'ativa', 'ok'], ['Convidado por', 'Ana A.'], ['Termo', 'versão 1 · 8 de dez.'], ['LGPD', 'até dez. de 2027'], ['Contas declaradas', '1'], ['Cuida dos grupos', 'Compras pt-BR, Cobertura']])}
${lbl('Papéis')}${card(row('key-round', 'Líder de atendimento', 'Grupo Líderes de atendimento · desde 8 de dez.', `<span class="tbtn" style="padding:0">Encerrar</span>`, false))}`,
`<div class="btns">${btn2('Propor papel', 'key-round')}${btn2('Desligar', 'user-minus')}</div>`),
'EQ3 · Pessoa: nova linha "Cuida dos grupos", só para quem é dono de algum grupo');

add('eq3b-grupos', pg('Desligar', `${offIntro}
${groupsSec('Elisa T.', 2, [ownerCard('Compras pt-BR', 'Atendimento 1 · 6 pessoas', ''), ownerCard('Cobertura', 'Atendimento 2 · 3 pessoas', '')])}
${reasons46('', OFF)}`, btnD('Desligar agora')),
'EQ3b · Desligar quem cuida de grupos: antes do motivo, cada grupo pede quem passa a cuidar. Nada vem escolhido');

add('eq3b-menu', `${pg('Desligar', `${offIntro}
${groupsSec('Elisa T.', 2, [ownerCard('Compras pt-BR', 'Atendimento 1 · 6 pessoas', ''), ownerCard('Cobertura', 'Atendimento 2 · 3 pessoas', '')])}
${reasons46('', OFF)}`, btnD('Desligar agora'))}
<div class="dim"></div><div class="menu" style="top:452px">
<div class="mi off">Escolha quem cuida</div>
<div class="mi"><span>Ana A. (você)</span><span class="t-caption">Administrador de acesso</span></div>
<div class="mi"><span>Marcos L.</span><span class="t-caption">Líder de parcerias</span></div>
<div class="mi"><span>Responsável T.</span><span class="t-caption">Responsável do produto</span></div>
<div class="mi"><span>Rui P.</span><span class="t-caption">Líder de atendimento</span></div></div>`,
'Lista de quem pode cuidar (a do sistema): pessoas ativas com papel de líder, Administrador de acesso ou o Responsável. Elisa T. não aparece; você sempre aparece');

add('eq3b-erro', pg('Desligar', `${groupsSec('Elisa T.', 2, [ownerCard('Compras pt-BR', 'Atendimento 1 · 6 pessoas', 'Rui P. · Líder de atendimento'), ownerCard('Cobertura', 'Atendimento 2 · 3 pessoas', '', { err: 'Escolha quem passa a cuidar deste grupo.' })])}
${reasons46('Fim do contrato', OFF)}`, btnD('Desligar agora')).replace('<div class="pad scrollpad">', '<div class="pad scrollpad" style="margin-top:-6px">'),
'Faltou um grupo: "Desligar agora" não desliga, a página volta ao grupo sem escolha e diz o que falta');

add('eq3b-mudou', pg('Desligar', `${offIntro}
${gap(14)}${note('Elisa T. passou a cuidar de mais um grupo enquanto você escolhia: Plantão. Escolha quem cuida dele também. Nada foi desligado.', 'dangerb', 'triangle-alert')}
${groupsSec('Elisa T.', 3, [ownerCard('Plantão', 'Atendimento 2 · 2 pessoas', '', { fresh: 'novo' }), ownerCard('Compras pt-BR', 'Atendimento 1 · 6 pessoas', 'Rui P. · Líder de atendimento'), ownerCard('Cobertura', 'Atendimento 2 · 3 pessoas', 'Ana A. (você) · Administrador de acesso')])}
${reasons46('Fim do contrato', OFF)}`, btnD('Desligar agora')),
'Mudou enquanto você escolhia (regra 3): o servidor não desliga, a lista é recarregada com o grupo novo no topo e as escolhas feitas continuam');

/* ───── 2 · Encerrar papel, revisão e Auditoria (regras 4 a 6) ───── */
const revRow46 = (l, name, sub, done = false) =>
  `<div class="row" style="flex-wrap:wrap;row-gap:4px">${av(l)}<div class="tx"><div class="a">${name}</div><div class="b">${sub}</div></div>${
    done ? `<div class="rt">${dot('mantida', 'ok')}</div>` : `<div class="rt" style="flex-direction:row;gap:0;margin-right:-14px"><span class="tbtn" style="color:var(--muted)">Tirar</span><span class="tbtn">Manter</span></div>`
  }</div>`;
add('eq11-lider', pg('Revisão de acessos', `<div class="t-meta">Junho de 2027 · termina segunda-feira, 14 de jun., 23h59</div>${gap(8)}${meter(50)}<div class="t-caption" style="margin-top:6px">1 de 2 feitas · falta 1</div>
${gap(10)}${note('O que não for revisado até segunda-feira, 14 de jun., 23h59 (Brasília), termina sozinho. Quem entrou há menos de 30 dias fica para a próxima revisão.', '', 'hourglass')}
${lbl('Líderes de atendimento · Líder de atendimento', 'falta 1')}${card(
  revRow46('E', 'Elisa T.', 'desde 8 de dez. · treinamento em dia · cuida de 2 grupos'),
  revRow46('R', 'Rui P.', 'desde 10 de mar.', true),
)}`),
'EQ11 · Revisão: quem cuida de grupos mostra "cuida de 2 grupos". Se terminar sem revisão, os grupos ficam sem quem cuida (regra 6)');

const endCards = [ownerCard('Compras pt-BR', 'Atendimento 1 · 6 pessoas', 'Rui P. · Líder de atendimento'), ownerCard('Cobertura', 'Atendimento 2 · 3 pessoas', '')];
const roleText = 'Sem este papel, Elisa T. não pode mais cuidar de grupos: escolha quem passa a cuidar.';
add('eq11b-lider', pg('Revisão de acessos', `${intro('Tirar Líder de atendimento de Elisa T.?', 'Elisa T. perde o papel na hora e sai do grupo Líderes de atendimento. Os outros papéis continuam.')}
${groupsSec('Elisa T.', 2, endCards, roleText)}${reasons46('Mudou de papel', REV)}`, btnD('Tirar agora')),
'EQ11b · Tirar na revisão (tema claro): quando o papel que sai é o que permite cuidar de grupos, pede o mesmo', 'light');

add('eq3c-lider', pg('Encerrar papel', `${intro('Encerrar Líder de atendimento?', 'Elisa T. perde o papel na hora e sai do grupo Líderes de atendimento. Os outros papéis continuam.')}
${groupsSec('Elisa T.', 2, endCards, roleText)}${reasons46('', REV)}`, btnD('Encerrar papel')),
'EQ3c · Encerrar papel: o mesmo. Se a pessoa tiver outro papel que permite cuidar de grupos, nada muda e a tela é a de hoje');

add('au1-d46', `${toolTop('auditoria')}<div class="pad" style="margin-top:14px">${seg(['Minhas', 'Da área', 'Todas'], 0)}${gap(10)}${pills(['layout-grid', 'Todas'], ['key-round', 'sliders-horizontal', 'eye'])}${card(
  row(av('A'), 'Desligou', 'Ana A. · pessoa que saiu da equipe', meta('10:31')),
  row(av('A'), 'Trocou o dono do grupo', 'Ana A. · grupo Cobertura · para Ana A.', meta('10:31')),
  row(av('A'), 'Trocou o dono do grupo', 'Ana A. · grupo Compras pt-BR · para Rui P.', meta('10:31')),
  row(av('A'), 'Trocou o dono do grupo', 'Ana A. · grupo Compras en e fr · para Rui P.', meta('09:12')),
)}</div>`,
'AU1 · Auditoria: uma entrada "Trocou o dono do grupo" por grupo, mais a do desligamento. A linha diz quem passou a cuidar');

add('au2-d46', pg('Entrada da Auditoria', kvs([['Quem', 'Ana A. · Administrador de acesso'], ['O quê', 'Trocou o dono do grupo'], ['Alvo', 'grupo Compras pt-BR · para Rui P.'], ['Motivo', 'Fim do contrato'], ['Nota', '—'], ['Marcas', 'no desligamento'], ['Quando', 'hoje, 10:31:07 (Brasília)'], ['De onde', 'sessão 4c1… · Safari · iOS'], ['requestId', 'e81a…07'], ['Guardado até', 'jun. de 2032']])),
'AU2 · Entrada: o motivo é o do desligamento, com a marca "no desligamento" (ou "ao encerrar papel", "ao tirar na revisão")');

/* ───── 3 · Grupo sem quem cuida (regra 6) ───── */
add('in0-semdono', `${home46('inicio', { equipe: 1 })}
${sec('Para você', card(row(warnIc(), 'Grupo sem quem cuida', 'Compras en e fr · escolher quem cuida', '<span class="badge" style="position:static">1</span>')))}
${sec('A equipe', stats(stat('Pessoas', '18', '17 ativas'), stat('Grupos', '5', '1 sem quem cuida')))}`,
'IN0 · Início do Administrador de acesso e do Responsável: o grupo sem quem cuida entra em "Para você". Com 2, "2 grupos sem quem cuida"');

add('eq4-grupos', pg('Grupos', card(
  row('users-round', 'Compras en e fr', `2 pessoas · Atendimento 1 · ${dot('sem quem cuida')}`),
  row('users-round', 'Compras pt-BR', '6 pessoas · Atendimento 1 · dono Elisa T.'),
  row('users-round', 'Cobertura', '3 pessoas · Atendimento 2 · dono Elisa T.'),
  row('users-round', 'Líderes de atendimento', '2 pessoas · Líder de atendimento · dono Ana A.'),
  row('users-round', 'Plantão', '2 pessoas · Atendimento 2 · dono Responsável T.'),
), btn2('Novo grupo', 'plus')),
'EQ4 · Grupos: o grupo sem quem cuida vem primeiro, com o aviso no lugar do dono');

add('eq5-semdono', pg('Grupo', `<div class="h-heading">Compras en e fr</div><div style="margin-top:4px">${dot('sem quem cuida')}</div>
${gap(12)}${note('O acesso temporário de Tiago B. como Líder de atendimento terminou em 14 de jun., e ninguém cuida deste grupo. Até você escolher, só o Administrador de acesso e o Responsável põem pessoas e fazem a revisão.', 'warnb', 'triangle-alert')}
${lbl('Papel do grupo')}${kvs([['Papel', 'Atendimento 1'], ['Idiomas', 'en, fr'], ['Destinos', 'todos'], ['Revisão', 'a cada 3 meses, pelo dono']])}
${lbl('Pessoas · 2')}${card(row(av('G'), 'Gabriel P.', 'desde 10 de dez.'), row(av('M'), 'Marta V.', 'desde 10 de dez.'))}`,
`${btn('Escolher quem cuida', 'user-check')}${gap(8)}<div class="btns">${btn2('Convidar', 'user-plus')}${btn2('Editar', 'pencil')}</div>`),
'EQ5 · Grupo sem quem cuida: diz por quê (temporário que terminou, papel não revisado ou treinamento vencido) e leva a escolher');

add('eq5b-escolher', pg('Editar grupo', `${lbl('Nome')}${field('Compras en e fr', '')}${lbl('Papel')}${field('Atendimento 1', 'key-round')}
${lbl('Idiomas')}${chips(['en', 'fr'], ['pt-BR', 'en', 'fr'])}${lbl('Destinos')}${chips('Todos', ['Todos', 'Jericoacoara', 'Preá', 'Barrinha de Baixo'])}
<div class="lbl" style="margin-top:16px"><span>Dono do grupo</span></div>${sel('Escolha quem cuida', true)}${hint46('Quem cuida do grupo: põe pessoas, convida e faz a revisão a cada 3 meses.')}`, btn('Salvar')),
'"Escolher quem cuida" abre o Editar grupo com o dono vazio; salvar sem escolher mostra o erro no campo, como hoje');

/* ───── 4 · Versão nova do console (D47) ───── */
const vbar = (t = 'Versão nova do console', s = 'Atualize quando terminar o que está fazendo.', b = 'Atualizar') =>
  `<div class="vbar" role="status"><div class="ic">${I('refresh-cw', 18)}</div><div class="vtx"><div class="a">${t}</div><div class="b">${s}</div></div><div class="vbtn">${b}</div></div>`;
add('d47-inicio', `${home46('inicio', { equipe: 1 })}
${sec('Para você', card(row(warnIc(), 'Grupo sem quem cuida', 'Compras en e fr · escolher quem cuida', '<span class="badge" style="position:static">1</span>')))}
${sec('A equipe', stats(stat('Pessoas', '18', '17 ativas'), stat('Grupos', '5', '1 sem quem cuida')))}${vbar()}`,
'D47 · Versão nova: a faixa entra embaixo, no fluxo da tela, sem cobrir nada. Não some sozinha e não recarrega sem você tocar', 'hasbar');

add('d47-form', `${pg('Desligar', `${offIntro}
${groupsSec('Elisa T.', 2, [ownerCard('Compras pt-BR', 'Atendimento 1 · 6 pessoas', 'Rui P. · Líder de atendimento'), ownerCard('Cobertura', 'Atendimento 2 · 3 pessoas', '')])}
${reasons46('Fim do contrato', OFF)}`, btnD('Desligar agora'))}${vbar()}`,
'Com formulário pela metade: o botão da página sobe acima da faixa. Termine, e só depois toque em Atualizar', 'hasbar');

add('d47-claro', `${html46('eq4-grupos')}${vbar()}`, 'Tema claro', 'light hasbar');

add320x('d47-fr-320', `${head0('Mardi 15 juin', 'A')}${tiles('inicio', T0, { equipe: 1 }).replace('Início', 'Accueil').replace('Equipe', 'Équipe').replace('Auditoria', 'Audit')}
${sec('Pour vous', card(row(warnIc(), 'Groupe sans responsable', 'Achats en et fr · choisir qui s’en occupe', '<span class="badge" style="position:static">1</span>')))}
${vbar('Nouvelle version de la console', 'Mettez à jour quand vous aurez fini ce que vous faites.', 'Mettre à jour')}`,
'D47 em francês e 320 px: o texto quebra, o botão continua inteiro', 'hasbar');

add320x('eq3b-fr-320', pg('Désactiver', `${intro('Désactiver Elisa T. ?', 'Immédiatement : déconnexion de tous les appareils, perte des rôles et suppression du compte. Le nom et l’e-mail sortent de la fiche. L’historique reste dans l’Audit.')}
${lbl('Groupes dont Elisa T. s’occupe · 2')}<div class="t-meta" style="margin:-2px 0 10px">Chaque groupe a besoin de quelqu’un qui s’en occupe : choisissez avant de désactiver.</div>
${ownerCard('Achats pt-BR', 'Support 1 · 6 personnes', '', { label: 'Qui s’en occupe désormais', ph: 'Choisir qui s’en occupe' })}${ownerCard('Renfort', 'Support 2 · 3 personnes', '', { label: 'Qui s’en occupe désormais', ph: 'Choisir qui s’en occupe' })}`, btnD('Désactiver maintenant')),
'EQ3b em francês e 320 px: nomes e textos quebram, nada cortado');

/* ───── 5 · Computador ───── */
const deskPage = (title, body, foot) =>
  `<div class="dpage"><div class="dnav"><span class="bk">${I('chevron-left', 24)}</span><span class="tt">${title}</span></div><div class="dbody">${body}</div>${foot ? `<div class="dfoot"><div>${foot}</div></div>` : ''}</div>`;
addWide('pc-eq3b', `${rail0('equipe')}<div class="dmain">${deskPage('Desligar', `${offIntro}
${groupsSec('Elisa T.', 2, [ownerCard('Compras pt-BR', 'Atendimento 1 · 6 pessoas', 'Rui P. · Líder de atendimento'), ownerCard('Cobertura', 'Atendimento 2 · 3 pessoas', 'Ana A. (você) · Administrador de acesso')])}
${reasons46('Fim do contrato', OFF)}`, btnD('Desligar agora'))}</div>`,
'PC · Desligar no computador: a mesma página, na coluna de 448 px das páginas do console, com o botão no pé');

addWide('pc-d47', `${rail0('equipe')}<div class="dmain">${dtop0('Equipe', 'Pessoas, grupos, papéis e acesso').replace('>R<', '>A<')}<div class="dcols">
<div class="dcol" style="flex:1"><div class="bd" style="padding-top:16px;max-width:720px">${stats(stat('Pessoas', '18', '17 ativas · 1 no primeiro acesso'), stat('Grupos', '5', '1 sem quem cuida'))}${gap()}${card(row('user', 'Pessoas', '18'), row('users-round', 'Grupos', `5 · ${dot('1 sem quem cuida')}`), row('key-round', 'Papéis', '22 em 4 camadas'), row('clipboard-check', 'Concessões', 'nada para você'), row('link', 'Convites', 'nenhum aberto'), row('list-checks', 'Revisão de acessos', 'abre em 1º de setembro'))}</div></div>
</div>${vbar().replace('class="vbar"', 'class="vbar dvbar"')}</div>`,
'D47 no computador: a faixa fica embaixo da área da ferramenta, à direita do trilho');
