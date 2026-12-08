/* Fase 0b do console (D44): só o que o servidor da 0a faz. Ferramentas da fase 0: Início, Equipe e Auditoria. */
const T0 = ['inicio', 'equipe', 'auditoria'];
const qr = () => { let c = ''; let x = 7; for (let i = 0; i < 441; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; const r = Math.floor(i / 21), k = i % 21; const finder = (r < 7 && k < 7) || (r < 7 && k > 13) || (r > 13 && k < 7); const ring = finder && (r % 6 === 0 || k % 6 === 0 || (r % 14) % 6 === 0 || (k % 14) % 6 === 0 || ((r % 14) > 1 && (r % 14) < 5 && (k % 14) > 1 && (k % 14) < 5)); c += finder ? (ring ? '<i></i>' : '<s></s>') : x % 3 ? '<s></s>' : '<i></i>'; } return `<div class="qr">${c}</div>`; };
const hoje = 'Terça-feira, 8 de dezembro';
const ok = (t = 18) => `<span class="ok">${I('circle-check', t)}</span>`;
const steps = (n, total = 3) => `<div class="t-caption" style="margin-bottom:6px">Passo ${n} de ${total}</div>`;
const pass = (v, shown = false) => `<div class="field"><span style="flex:1;${shown ? '' : 'letter-spacing:3px'}">${v}</span><span class="muted">${I(shown ? 'eye-off' : 'eye', 18)}</span></div>`;
const head0 = (sub = hoje, letter = 'R') =>
  `<div class="top"><div class="brand">${I('briefcase-business', 22)}</div><div style="flex:1;min-width:0"><div class="h-display">Console</div><div class="t-meta" style="font-size:15px">${sub}</div></div></div>
  <div style="position:absolute;top:12px;right:16px"><div class="me">${letter}</div></div>`;
const home0 = (on, badges = {}, list = T0, letter = 'R') => head0(hoje, letter) + tiles(on, list, badges);
const rail0 = (on) =>
  `<div class="dr"><div class="brand" style="margin-bottom:10px">${I('briefcase-business', 22)}</div>${T0.map((k) => `<div class="it ${k === on ? 'on' : ''}">${I(TOOLS[k][0], 20)}<span>${TOOLS[k][1]}</span></div>`).join('')}</div>`;
const dtop0 = (title, sub = '') =>
  `<div class="dtop"><div style="flex:1"><div class="t-title" style="font-size:20px;font-family:Outfit;font-weight:700">${title}</div>${sub ? `<div class="t-meta">${sub}</div>` : ''}</div><div class="me">R</div></div>`;
const check = (on) => `<div style="width:22px;height:22px;border-radius:6px;flex:none;${on ? 'background:var(--accent-fill);color:#04210f' : 'border:2px solid var(--subtle)'};display:flex;align-items:center;justify-content:center">${on ? I('check', 16) : ''}</div>`;
const reading = (paras) => paras.map(([h, t]) => `<div class="t-title" style="margin-top:14px">${h}</div><div class="t-body muted" style="margin-top:4px">${t}</div>`).join('');

/* ───── Entrada ───── */
add('en1-entrar', `<div style="padding:96px 24px 0;text-align:center"><div class="brand" style="margin:0 auto;width:64px;height:64px;border-radius:18px">${I('briefcase-business', 30)}</div>
<div class="h-display" style="margin-top:18px">Use Guide</div><div class="t-meta" style="font-size:15px;margin-top:4px">Console da equipe</div></div>
<div class="pad" style="margin-top:32px">${lbl('E-mail de trabalho')}${field('responsavel@useguide.com.br', 'mail')}${lbl('Senha')}${pass('••••••••••••')}${gap(18)}${btn('Entrar')}
<div class="tbtn" style="text-align:center;margin-top:6px">Esqueci a senha</div>${gap(10)}
${note('Contas de comprador e de parceiro não entram aqui. A conta da equipe é outra, criada pelo convite.', 'infob', 'lock-keyhole')}</div>`,
'EN1 · Entrar: só e-mail e senha da equipe (ponto 3, opção a: sem Google Workspace)');

add('en1b-esqueci', page('Esqueci a senha', `<div class="h-heading">Criar uma senha nova</div><div class="t-meta" style="margin-top:6px">Digite o e-mail de trabalho. O link para criar a senha nova vale 1 hora.</div>
${lbl('E-mail de trabalho')}${field('lia.s@useguide.com.br', 'mail')}${gap()}
${note('Se o e-mail for de uma conta da equipe, o link chega em alguns minutos. A segunda etapa não muda: depois da senha nova, o console pede o código do app autenticador.', '', 'circle-exclamation-point')}`, btn('Enviar link', 'send')),
'EN1b · Esqueci a senha (novo): a própria pessoa recupera pelo e-mail (§7.11); a resposta é a mesma para e-mail que não existe');

add('en2-codigo', half(`<div class="h-heading">Código do app autenticador</div><div class="t-meta" style="margin-top:6px">Abra o app autenticador e digite o código de 6 números.</div>
<div class="boxes"><div>4</div><div>8</div><div>1</div><div class="cur"></div><div></div><div></div></div><div class="tbtn" style="text-align:center">Perdi o acesso ao app</div>`, btn('Confirmar')),
'EN2 · Segunda etapa em toda entrada, para toda pessoa da equipe (regra 5), como aprovado');

add('en2b-perdi', half(`<div class="h-heading">Perdeu o app autenticador?</div><div class="t-meta" style="margin-top:8px">Ninguém da equipe troca a segunda etapa de outra pessoa. Peça um convite novo a quem cuida do seu grupo.</div>
${gap()}${card(row('user-minus', 'Esta conta é desligada', 'seus papéis saem na hora', '', false), row('user-plus', 'Você entra pelo convite novo', 'mesmo e-mail, senha e app novos', '', false), row('scroll-text', 'O histórico fica na Auditoria', 'nada é apagado', '', false))}`, btn2('Entendi')),
'EN2b · Perdi o acesso ao app (novo, decisão 3): desligar e convidar de novo, sem ninguém mexer no login de outra pessoa');

/* ───── Primeiro acesso: convite, senha, e-mail, app autenticador ───── */
add('cv1-convite', `<div style="padding:96px 24px 0;text-align:center"><div class="brand" style="margin:0 auto;width:64px;height:64px;border-radius:18px">${I('user-plus', 30)}</div>
<div class="h-display" style="margin-top:18px">Entrar na equipe</div><div class="t-meta" style="font-size:15px;margin-top:4px">Console da equipe do Use Guide</div></div>
<div class="pad" style="margin-top:28px">${lbl('Seu nome na equipe')}${field('Lia S.', 'user')}<div class="t-caption" style="margin-top:6px">Primeiro nome e a inicial do sobrenome. É assim que a equipe e a Auditoria mostram você.</div>${gap(16)}
${note('Este link vale uma vez, até 72 h depois de criado. A conta da equipe nasce dele; contas de comprador e de parceiro não servem aqui.', 'infob', 'lock-keyhole')}</div>
<div class="bottom">${btn('Continuar')}</div>`,
'CV1 · Aceitar o convite (novo): a pessoa escreve o nome; o grupo vem no convite');

add('cv2-senha', page('Primeiro acesso', `${steps(1)}<div class="h-heading">Crie sua senha</div><div class="t-meta" style="margin-top:6px">Para lia.s@useguide.com.br</div>
${lbl('Senha')}${pass('vento-norte-duna-42', true)}${gap(10)}${card(row(ok(), 'Pelo menos 12 caracteres', '', '', false), row(ok(), 'Diferente do e-mail', '', '', false))}`, btn('Criar senha')),
'CV2 · Senha (novo, decisão 4): mínimo de 12 caracteres, conferido também no Identity Platform');

add('cv3-email', page('Primeiro acesso', `${steps(2)}<div style="text-align:center;padding-top:28px"><div class="brand" style="margin:0 auto;width:56px;height:56px">${I('mail-check', 26)}</div>
<div class="h-heading" style="margin-top:14px">Confirme seu e-mail</div><div class="t-meta" style="margin-top:6px">Enviamos um link para <b style="color:var(--ink)">lia.s@useguide.com.br</b>. Abra o link e volte aqui.</div></div>${gap(18)}
${note('A segunda etapa só pode ser ativada com o e-mail confirmado. Isso prova que o e-mail é seu, além do link do convite.', '', 'circle-exclamation-point')}`,
`${btn('Já confirmei')}${gap(8)}${btn2('Reenviar link · em 45 s')}`),
'CV3 · Confirmar o e-mail (novo, decisão 2): exigido pelo Identity Platform antes da segunda etapa');

add('en3-autenticador', page('Primeiro acesso', `${steps(3)}<div class="h-heading">Configure o app autenticador</div><div class="t-meta" style="margin-top:6px">Use Google Authenticator, Microsoft Authenticator ou 1Password.</div>
${qr()}<div class="t-caption" style="text-align:center">Ou digite a chave: <b style="color:var(--ink)">JBSW Y3DP EHPK 3PXP</b></div>
${lbl('Depois de escanear')}${field('Código de 6 números', 'key-round', true)}`, btn('Ativar')),
'EN3 · App autenticador (TOTP), como aprovado, agora como passo 3 de 3. No emulador local, por SMS (escolha da fase 0)');

/* ───── Antes de começar ───── */
add('en4-antes', page('Antes de começar', `<div class="t-meta" style="margin-bottom:12px">Seu papel: <b style="color:var(--ink)">Atendimento 1</b> · Grupo Compras pt-BR</div>
${card(
  row(ok(), 'Termo de confidencialidade', 'Aceito hoje, 09:02', '', false),
  row(ok(), 'LGPD para a equipe', 'Concluído hoje · vale 12 meses', '', false),
  row('user-check', 'Suas contas no Use Guide', 'Para o console não entregar o que é seu', dot('falta')),
  row('file-text', 'Treinamento: Atendimento 1', 'Libera o papel · vale 12 meses', dot('falta')),
)}
${gap()}${note('O console abre quando o termo, a LGPD e as contas estiverem feitos. Cada papel começa a valer depois do treinamento dele.', '', 'circle-exclamation-point')}`, btn('Continuar')),
'EN4 · Antes de começar: termo, LGPD e contas abrem o console; o treinamento de cada papel libera aquele papel');

add('en4a-termo', page('Termo de confidencialidade', `<div class="t-caption">Versão 1 · 8 de dezembro de 2026</div>${reading([
  ['O que você vai ver', 'No console aparecem dados de compradores, parceiros e da própria equipe. Você usa esses dados só para o caso em que está trabalhando.'],
  ['O que não pode', 'Copiar, fotografar, guardar ou contar a alguém o que viu no console, inclusive depois de sair da equipe.'],
  ['O que fica registrado', 'Cada ação e cada ficha aberta ficam na Auditoria, com o seu nome e o motivo.'],
])}<div class="t-caption" style="margin-top:14px">O texto completo vai para a sua aprovação separado das telas.</div>`,
`<div class="row" style="padding:0 0 12px;min-height:0">${check(true)}<div class="t-body">Li e aceito o termo</div></div>${btn('Aceitar')}`),
'EN4a · Termo de confidencialidade (novo): texto por versão; aceitar grava a versão e a hora');

add('en4b-lgpd', page('LGPD para a equipe', `<div class="t-caption">Versão 1 · cerca de 20 minutos</div>${gap(6)}${meter(60)}${reading([
  ['3 de 5 · Dado pessoal no console', 'O console mostra o mínimo. E-mail e telefone aparecem mascarados; dado restrito, como CPF, nunca aparece.'],
  ['Quando abrir uma ficha', 'Só com um caso ou um motivo da lista. A abertura fica registrada, mesmo sem nenhuma ação.'],
])}`, `<div class="btns">${btn2('Voltar')}${btn('Próxima')}</div>`),
'EN4b · LGPD para a equipe (novo): leitura em partes; a última parte grava a conclusão');

add('en4c-contas', page('Suas contas no Use Guide', `<div class="t-meta">Informe o @ das contas que você usa no app, como comprador ou como parceiro. O console não entrega casos nem abre fichas ligados a elas.</div>
${lbl('@ da conta')}<div style="display:flex;gap:8px"><div style="flex:1">${field('@', 'user', true)}</div><div class="btn2" style="width:96px">Incluir</div></div>
${gap(10)}${card(row(av('L'), '@lia.souza', 'conta pessoal', `<span class="muted">${I('x', 18)}</span>`, false))}
${gap(12)}<div class="row" style="padding:0;min-height:0">${check(false)}<div class="t-body">Não tenho conta no Use Guide</div></div>`, btn('Salvar')),
'EN4c · Suas contas (novo): declaração de conflito de interesse, até 20 contas; atualizável em Minha conta');

add('en5-sem-acesso', `${home0('', {}, ['inicio', 'auditoria'], 'F')}${sec('', `<div style="text-align:center;padding:40px 12px 0"><div class="brand" style="margin:0 auto;width:56px;height:56px">${I('lock-keyhole', 26)}</div>
<div class="t-title" style="margin-top:14px">Esta página não está no seu papel</div><div class="t-meta" style="margin-top:6px">Pessoas e grupos da equipe são de quem cuida de grupos e do Administrador de acesso. Se precisar, fale com quem cuida do seu grupo.</div></div>${gap(20)}
${card(row(av('E'), 'Quem cuida do seu grupo', 'Elisa T. · Compras pt-BR', '', false))}`)}`,
'EN5 · Link para uma página fora do papel: explica e mostra quem cuida do grupo ("Pedir acesso" entra na fase 6, EQ8)');

add('en6-conta', sheet('Minha conta', `<div style="display:flex;gap:12px;align-items:center">${av('L', 56)}<div><div class="h-heading">Lia S.</div><div class="t-meta">lia.s@useguide.com.br</div></div></div>
${gap()}${card(row('key-round', 'Meus papéis', 'Atendimento 1 · até 6 de jun de 2027'), row('file-text', 'Termo e treinamentos', 'em dia até dez de 2027'), row('user-check', 'Minhas contas no Use Guide', '1 conta'), row('smartphone', 'Sair de todos os aparelhos', 'inclusive deste'), row('languages', 'Idioma e tema', 'Português · escuro'))}
${gap()}${btn2('Sair do console', 'log-out')}`),
'EN6 · Minha conta: papéis com validade, termo e treinamentos, contas, sessões, idioma e tema (status e turno na fase 5)');

/* ───── Início ───── */
add('in0-inicio', `${home0('inicio', { equipe: 3 })}
${sec('Para você', card(
  row('clipboard-check', 'Concessões para aprovar', 'Fábio L. → Atendimento 2', '<span class="badge" style="position:static">1</span>'),
  row('link', 'Convites abertos', '2 · o primeiro vence amanhã'),
  row('hourglass', 'No primeiro acesso', 'Lia S. · faltam as contas e o treinamento'),
))}
${sec('A equipe', stats(stat('Pessoas', '4', '3 ativas'), stat('Grupos', '2', 'Atendimento 1 e 2')))}`,
'IN0 · Início mínimo da fase 0: o que pede você agora (aprovações, convites e primeiro acesso) e o tamanho da equipe');

add('in0b-atende', `${home0('inicio', {}, ['inicio', 'auditoria'], 'F')}
${sec('Para você', `<div style="text-align:center;padding:28px 12px"><div class="brand" style="margin:0 auto;width:56px;height:56px">${I('circle-check-big', 26)}</div><div class="t-title" style="margin-top:14px">Nada para você agora</div><div class="t-meta" style="margin-top:6px">Quando houver algo do seu papel, aparece aqui.</div></div>`)}
${sec('Seu acesso', card(row('key-round', 'Atendimento 1', 'Grupo Compras pt-BR · até 6 de jun de 2027'), row('file-text', 'Termo e treinamentos', 'em dia até dez de 2027')))}`,
'IN0b · Início de quem atende, na fase 0: só Início e Auditoria (as próprias ações); estado vazio claro');

/* ───── Equipe ───── */
add('eq1-equipe', `${toolTop('equipe')}<div class="pad" style="margin-top:14px">${stats(stat('Pessoas', '4', '3 ativas · 1 no primeiro acesso'), stat('Grupos', '2'))}
${gap()}${card(row('user', 'Pessoas', '4'), row('users-round', 'Grupos', '2'), row('key-round', 'Papéis', '22 em 4 camadas'), row('clipboard-check', 'Concessões', '1 para você', '<span class="badge" style="position:static">1</span>'), row('link', 'Convites', '2 abertos'))}</div>`,
'EQ1 · Equipe na fase 0: pessoas, grupos, papéis, concessões e convites (organizações, revisão e emergência na fase 6)');

add('eq2-pessoas', page('Pessoas', `${seg(['Ativas · 3', 'Primeiro acesso · 1', 'Desligadas'], 0)}${card(
  row(av('R'), 'Responsável T.', 'Responsável do produto', meta('desde 8 de dez')),
  row(av('E'), 'Elisa T.', 'Líder de atendimento', meta('desde 8 de dez')),
  row(av('F'), 'Fábio L.', 'Atendimento 1 · Atendimento 2 aguardando', meta('desde 8 de dez')),
)}`, btn('Convidar pessoa', 'user-plus')),
'EQ2 · Pessoas, pela situação (busca por nome e organizações entram depois)');

add('eq3-pessoa', sheet('Pessoa da equipe', `<div style="display:flex;gap:12px;align-items:center">${av('F', 56)}<div><div class="h-heading">Fábio L.</div><div class="t-meta">fabio.l@useguide.com.br</div></div></div>
${gap()}${kvs([['Situação', 'ativa', 'ok'], ['Convidado por', 'Elisa T.'], ['Termo', 'versão 1 · 8 de dez'], ['LGPD', 'até dez de 2027'], ['Contas declaradas', '1']])}
${lbl('Papéis')}${card(row('key-round', 'Atendimento 1', 'Grupo Compras pt-BR · pt-BR · até 6 de jun', `<span class="tbtn" style="padding:0">Encerrar</span>`, false), row('hourglass', 'Atendimento 2', 'proposto por Elisa T. · aguardando aprovação', dot('pendente'), false))}`,
`<div class="btns">${btn2('Propor papel', 'key-round')}${btn2('Desligar', 'user-minus')}</div>`),
'EQ3 · Pessoa: situação, termo, treinamentos, contas declaradas e papéis; propor papel e desligar');

add('eq3b-desligar', half(`<div class="h-heading">Desligar Fábio L.?</div><div class="t-meta" style="margin:6px 0 12px">Na hora: sai de todos os aparelhos, perde os papéis e a conta é apagada. Nome e e-mail saem da ficha. O histórico fica na Auditoria.</div>
${chips('Saiu da empresa', ['Saiu da empresa', 'Fim do contrato', 'Segurança', 'Violou uma regra', 'Outro'])}${gap(10)}${area('Nota (opcional, só na Auditoria)')}`, btn('Desligar agora')),
'EQ3b · Desligar: motivo da lista fechada, nota opcional; revoga sessões e apaga a conta no mesmo instante');

add('eq3c-encerrar', half(`<div class="h-heading">Encerrar Atendimento 1?</div><div class="t-meta" style="margin:6px 0 12px">Fábio L. perde o papel na hora e sai do grupo Compras pt-BR. Os outros papéis continuam.</div>
${chips('Não precisa mais', ['Mudou de papel', 'Saiu do grupo', 'Não precisa mais', 'Segurança', 'Violou uma regra', 'Outro'])}${gap(10)}${area('Nota (opcional, só na Auditoria)')}`, btn('Encerrar papel')),
'EQ3c · Encerrar um papel (novo): motivo da lista fechada; vale na hora');

add('eq4-grupos', page('Grupos', `${card(
  row('users-round', 'Compras pt-BR', '2 pessoas · Atendimento 1 · dono Elisa T.'),
  row('users-round', 'Atendimento 2', '0 pessoas · 1 aguardando · dono Responsável T.'),
)}`, btn2('Novo grupo', 'plus')),
'EQ4 · Grupos: cada grupo tem um papel, um escopo e um dono');

add('eq5-grupo', sheet('Grupo', `<div class="h-heading">Compras pt-BR</div><div class="t-caption" style="margin-top:2px">Dono: Elisa T. · Líder de atendimento</div>
${lbl('Papel do grupo')}${kvs([['Papel', 'Atendimento 1'], ['Idiomas', 'pt-BR'], ['Destinos', 'todos'], ['Validade', '180 dias']])}
${lbl('Pessoas · 2')}${card(row(av('F'), 'Fábio L.', 'até 6 de jun de 2027'), row(av('L'), 'Lia S.', 'no primeiro acesso'))}`,
`<div class="btns">${btn2('Convidar', 'user-plus')}${btn2('Editar', 'pencil')}</div>`),
'EQ5 · Grupo: papel, escopo, validade e pessoas; convidar direto para o grupo');

add('eq5b-novo', sheet('Novo grupo', `${lbl('Nome')}${field('Compras en e fr', '')}${lbl('Papel')}${field('Atendimento 1', 'key-round')}
${lbl('Idiomas')}${chips(['en', 'fr'], ['pt-BR', 'en', 'fr'])}${lbl('Destinos')}${chips('Todos', ['Todos', 'Jericoacoara', 'Preá', 'Barrinha de Baixo'])}
${lbl('Dono do grupo')}${field('Elisa T. · Líder de atendimento', 'user-check')}${lbl('Validade de cada concessão')}${chips('180 dias', ['30 dias', '90 dias', '180 dias'])}<div class="t-caption" style="margin-top:6px">Nunca maior que a do papel.</div>`, btn('Criar grupo')),
'EQ5b · Novo grupo (novo): papel, idiomas, destinos, dono e validade (as filas entram com os casos, na fase 1)');

add('eq6-papeis', page('Papéis', `${lbl('Camada 1 · linha de frente')}${card(row('key-round', 'Atendimento 1'), row('key-round', 'Moderação'), row('key-round', 'Editor de catálogo'))}
${lbl('Camada 2 · especialistas')}${card(row('key-round', 'Atendimento 2'), row('key-round', 'Analista de confiança'), row('key-round', 'Analista financeiro'), row('key-round', 'Parcerias'))}
${lbl('Camada 3 · líderes')}${card(row('key-round', 'Líder de atendimento'), row('key-round', 'Aprovador financeiro'))}
<div class="t-caption" style="margin-top:8px">+ 13 papéis. Papéis são definidos no código; o console só concede.</div>`),
'EQ6 · Papéis por camada, como aprovado (as alçadas em reais entram com Configurações)');

add('eq7-papel', page('Atendimento 2', `<div class="t-meta" style="margin-bottom:10px">Camada 2 · especialista</div>${kvs([['Pode', 'o mesmo do Atendimento 1 e reabrir casos'], ['Passa adiante para', 'Líder de atendimento, Analista de confiança, Analista financeiro, Jurídico'], ['Quem concede', 'dono do grupo'], ['Aprovação', 'Administrador de acesso'], ['Validade', '180 dias'], ['Exige', 'treinamento do papel']])}`),
'EQ7 · Papel: o que pode, para quem passa adiante, quem concede, quem aprova e por quanto tempo');

add('eq9-concessoes', page('Concessões', `${seg(['Para você · 1', 'Ativas', 'Encerradas'], 0)}${card(
  row(av('F'), 'Fábio L.', 'Atendimento 2 · proposto por Elisa T.', dot('vence em 23 h')),
)}${gap()}${note('Ninguém aprova a própria proposta nem papel acima do seu. A proposta não muda depois de enviada e vale 24 h; vencida, volta para quem propôs.', '', 'lock-keyhole')}`),
'EQ9 · Concessões da camada 2 em diante esperam outra pessoa (§7.11)');

add('eq9b-decidir', sheet('Aprovar concessão', `${kvs([['Pessoa', 'Fábio L.'], ['Papel', 'Atendimento 2'], ['Grupo', 'Atendimento 2'], ['Escopo', 'pt-BR · todos os destinos'], ['Validade', '180 dias depois de aprovar'], ['Proposto por', 'Elisa T. · hoje, 10:12'], ['Motivo', 'Cobertura da equipe']])}
${gap()}${seg(['Aprovar', 'Recusar'], 0)}${chips('Justificado', ['Justificado', 'Outro'])}${gap(10)}${area('Nota (opcional, só na Auditoria)')}`, btn('Aprovar')),
'EQ9b · Decidir: mostra exatamente o que será concedido; motivo da lista fechada');

add('eq9c-sozinho', half(`<div class="h-heading">Aprovar a sua proposta?</div><div class="t-meta" style="margin-top:6px">Hoje só você aprova Atendimento 2. Digite o código do app autenticador; a Auditoria marca que você aprovou sozinho.</div>
<div class="boxes"><div>2</div><div>0</div><div class="cur"></div><div></div><div></div><div></div></div>`, btn('Confirmar e aprovar')),
'EQ9c · Aprovar sozinho (§7.11): só quando ninguém mais aprova o papel, com o código de novo (vale 5 min)');

add('eq10-convidar', sheet('Convidar pessoa', `${lbl('E-mail de trabalho')}${field('lia.s@useguide.com.br', 'mail')}
${lbl('Grupo')}${field('Compras pt-BR (Atendimento 1)', 'users-round')}${lbl('Nota')}${area('Opcional, só na Auditoria')}${gap()}
${note('O link vale uma vez, por 72 h. A pessoa cria a senha, confirma o e-mail, ativa o app autenticador e faz os treinamentos antes de usar o console.', '', 'user-plus')}`, btn('Criar convite', 'link')),
'EQ10 · Convidar: sem e-mail automático (escolha da fase 0); o convite gera um link');

add('eq10b-link', sheet('Convite criado', `<div style="text-align:center;padding-top:12px"><div class="brand" style="margin:0 auto;width:56px;height:56px">${I('link', 26)}</div>
<div class="h-heading" style="margin-top:14px">Envie o link para Lia</div><div class="t-meta" style="margin-top:6px">Pelo canal que preferir. Vale uma vez, até quinta, 10 de dez, 09:40.</div></div>
${gap(16)}<div class="field" style="height:auto;padding:12px 14px;font-size:13px;line-height:18px;word-break:break-all">https://console.useguide.com.br/convite#k2Vq9xT4mPz7…</div>${gap(10)}${btn('Copiar link', 'copy')}${gap()}
${note('O link aparece só agora. Se perder, cancele o convite e crie outro.', 'warnb', 'triangle-exclamation-point')}`, btn2('Pronto')),
'EQ10b · Convite criado (novo): o link aparece uma vez, para copiar; o servidor guarda só o HMAC');

add('eq10c-convites', page('Convites', `${seg(['Abertos · 2', 'Aceitos', 'Cancelados'], 0)}${card(
  row('link', 'lia.s@useguide.com.br', 'Compras pt-BR · vence amanhã'),
  row('link', 'joao.p@useguide.com.br', `Atendimento 2 · ${dot('vence em 3 h')}`),
)}${gap()}${note('Convites, aceitos ou não, são apagados 30 dias depois de vencer. A Auditoria guarda o registro, sem e-mail.', '', 'hourglass')}`, btn2('Cancelar convite', 'x')),
'EQ10c · Convites (novo): abertos, aceitos e cancelados; cancelar pede motivo');

/* ───── Auditoria ───── */
add('au1-auditoria', `${toolTop('auditoria')}<div class="pad" style="margin-top:14px">${seg(['Minhas', 'Da área', 'Todas'], 2)}${gap(10)}${pills(['layout-grid', 'Todas'], ['key-round', 'sliders-horizontal', 'eye'])}${card(
  row(av('R'), 'Aprovou Atendimento 2', 'Responsável T. · para Fábio L.', meta('10:31')),
  row(av('E'), 'Propôs Atendimento 2', 'Elisa T. · para Fábio L.', meta('10:12')),
  row(av('E'), 'Criou convite', 'Elisa T. · grupo Compras pt-BR', meta('09:40')),
  row(av('F'), 'Concluiu a LGPD', 'Fábio L. · versão 1', meta('09:05')),
  row(av('R'), 'Criou grupo', 'Responsável T. · Compras pt-BR', meta('ontem')),
)}</div>`,
'AU1 · Auditoria: minhas, da área ou todas, conforme o papel; filtro por área; ninguém edita nem apaga');

add('au2-entrada', sheet('Entrada da Auditoria', `${kvs([['Quem', 'Responsável T. · Responsável do produto'], ['O quê', 'Aprovou concessão'], ['Alvo', 'concessão #g7Kx… · Fábio L.'], ['Motivo', 'Justificado'], ['Nota', '—'], ['Quando', 'hoje, 10:31:07 (Brasília)'], ['De onde', 'sessão 7f2… · Chrome · macOS'], ['requestId', 'b42c…91'], ['Guardado até', 'dez de 2031']])}`),
'AU2 · Entrada: quem, o quê, alvo, motivo, nota, quando e de onde (decisão 5), sem PII de terceiros');

/* ───── Computador (lg e acima) ───── */
addWide('pc0-inicio', `${rail0('inicio')}<div class="dmain">${dtop0('Início', hoje)}<div class="dcols"><div class="dcol" style="flex:1"><div class="bd" style="padding-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:16px">
<div>${lbl('Para você')}${card(row('clipboard-check', 'Concessões para aprovar', 'Fábio L. → Atendimento 2', '<span class="badge" style="position:static">1</span>'), row('link', 'Convites abertos', '2 · o primeiro vence amanhã'), row('hourglass', 'No primeiro acesso', 'Lia S. · faltam as contas e o treinamento'))}</div>
<div>${lbl('A equipe')}${stats(stat('Pessoas', '4', '3 ativas'), stat('Grupos', '2', 'Atendimento 1 e 2'))}</div>
</div></div></div></div>`,
'PC0 · Início no computador (DESIGN §12): trilho à esquerda, conteúdo em colunas');

addWide('pc4-equipe', `${rail0('equipe')}<div class="dmain">${dtop0('Equipe', 'Grupo Compras pt-BR')}<div class="dcols">
<div class="dcol" style="width:340px"><div class="bd" style="padding-top:16px">${kvs([['Dono', 'Elisa T.'], ['Papel', 'Atendimento 1'], ['Idiomas', 'pt-BR'], ['Destinos', 'todos'], ['Validade', '180 dias']])}${gap()}${btn2('Convidar para o grupo', 'user-plus')}</div></div>
<div class="dcol" style="flex:1"><div class="bd" style="padding-top:8px"><table class="table"><tr><th>Pessoa</th><th>Situação</th><th>Desde</th><th>Vence</th><th>Termo</th><th>LGPD</th><th>Treinamento</th></tr>
<tr class="selrow"><td>Fábio L.</td><td class="ok">ativa</td><td>8 dez</td><td>6 jun</td><td>v1</td><td>até dez 2027</td><td class="ok">feito</td></tr>
<tr><td>Lia S.</td><td class="warn">primeiro acesso</td><td>8 dez</td><td>—</td><td>v1</td><td>até dez 2027</td><td class="warn">falta</td></tr></table></div></div>
</div></div>`,
'PC4 · Equipe no computador: grupo à esquerda, pessoas em tabela');

addWide('pc5-auditoria', `${rail0('auditoria')}<div class="dmain">${dtop0('Auditoria', 'Hoje · 4 entradas')}<div class="dcols"><div class="dcol" style="flex:1"><div class="hd" style="display:flex;gap:12px;align-items:center"><div style="width:360px">${seg(['Minhas', 'Da área', 'Todas'], 2)}</div>${pills(['layout-grid', 'Todas as áreas'], [], ['Acesso', 'Configuração'])}</div>
<div class="bd"><table class="table"><tr><th>Quando</th><th>Quem</th><th>Papel</th><th>O quê</th><th>Alvo</th><th>Motivo</th><th>De onde</th></tr>
<tr><td>10:31:07</td><td>Responsável T.</td><td>Responsável</td><td>Aprovou concessão</td><td>Fábio L. → Atendimento 2</td><td>Justificado</td><td>Chrome · macOS</td></tr>
<tr><td>10:12:44</td><td>Elisa T.</td><td>Líder de atendimento</td><td>Propôs concessão</td><td>Fábio L. → Atendimento 2</td><td>Cobertura</td><td>Safari · iOS</td></tr>
<tr><td>09:40:02</td><td>Elisa T.</td><td>Líder de atendimento</td><td>Criou convite</td><td>grupo Compras pt-BR</td><td>Pessoa nova</td><td>Safari · iOS</td></tr>
<tr><td>09:05:51</td><td>Fábio L.</td><td>Atendimento 1</td><td>Concluiu a LGPD</td><td>versão 1</td><td>—</td><td>Chrome · Android</td></tr></table></div></div></div></div>`,
'PC5 · Auditoria no computador: colunas fixas, filtro por escopo e por área');

/* ───── Tema claro ───── */
const htmlOf = (id) => screens.find((x) => x.includes(`id="${id}"`)).match(/<div class="phone [^"]*">([\s\S]*)<\/div><div class="label">/)[1];
add('en1-claro', htmlOf('en1-entrar'), 'EN1 no tema claro', 'light');
add('in0-claro', htmlOf('in0-inicio'), 'IN0 no tema claro', 'light');
add('eq3-claro', htmlOf('eq3-pessoa'), 'EQ3 no tema claro', 'light');

/* ───── Francês (textos mais longos) ───── */
add('en4-fr', page('Avant de commencer', `<div class="t-meta" style="margin-bottom:12px">Votre rôle : <b style="color:var(--ink)">Support 1</b> · Groupe Achats pt-BR</div>
${card(
  row(ok(), 'Accord de confidentialité', 'Accepté aujourd’hui, 09:02', '', false),
  row(ok(), 'RGPD/LGPD pour l’équipe', 'Terminé aujourd’hui · valable 12 mois', '', false),
  row('user-check', 'Vos comptes sur Use Guide', 'Pour que la console ne vous confie pas ce qui est à vous', dot('à faire')),
  row('file-text', 'Formation : Support 1', 'Active le rôle · valable 12 mois', dot('à faire')),
)}
${gap()}${note('La console s’ouvre quand l’accord, la LGPD et les comptes sont faits. Chaque rôle prend effet après sa formation.', '', 'circle-exclamation-point')}`, btn('Continuer')),
'EN4 em francês: nada cortado');
add('eq10b-fr', sheet('Invitation créée', `<div style="text-align:center;padding-top:12px"><div class="brand" style="margin:0 auto;width:56px;height:56px">${I('link', 26)}</div>
<div class="h-heading" style="margin-top:14px">Envoyez le lien à Lia</div><div class="t-meta" style="margin-top:6px">Par le canal de votre choix. Valable une fois, jusqu’au jeudi 10 déc., 09:40.</div></div>
${gap(16)}<div class="field" style="height:auto;padding:12px 14px;font-size:13px;line-height:18px;word-break:break-all">https://console.useguide.com.br/convite#k2Vq9xT4mPz7…</div>${gap(10)}${btn('Copier le lien', 'copy')}${gap()}
${note('Le lien n’apparaît qu’une fois. Si vous le perdez, annulez l’invitation et créez-en une autre.', 'warnb', 'triangle-exclamation-point')}`, btn2('Terminé')),
'EQ10b em francês: nada cortado');
add('au1-fr', `${nav('')}<div class="pad" style="display:flex;gap:12px;align-items:center;margin-top:-4px"><div class="brand">${I('scroll-text', 22)}</div><div><div class="h-display">Audit</div><div class="t-meta" style="font-size:15px">Tout ce que l’équipe fait et consulte</div></div></div><div class="pad" style="margin-top:14px">${seg(['Les miennes', 'Du domaine', 'Toutes'], 2)}${gap(10)}${pills(['layout-grid', 'Toutes'], ['key-round', 'sliders-horizontal', 'eye'])}${card(
  row(av('R'), 'A approuvé Support 2', 'Responsável T. · pour Fábio L.', meta('10:31')),
  row(av('E'), 'A proposé Support 2', 'Elisa T. · pour Fábio L.', meta('10:12')),
  row(av('E'), 'A créé une invitation', 'Elisa T. · groupe Achats pt-BR', meta('09:40')),
  row(av('F'), 'A terminé la LGPD', 'Fábio L. · version 1', meta('09:05')),
)}</div>`,
'AU1 em francês: nada cortado');

/* ───── 320 px (DESIGN V: menor celular) ───── */
const add320 = (id, html, caption, cls = '') =>
  screens.push(`<div class="shot w320" id="${id}"><div class="phone w320 ${cls}">${html}</div><div class="label">${caption}</div></div>`);
add320('eq3-320', htmlOf('eq3-pessoa'), 'EQ3 em 320 px: linhas quebram, nada cortado');
add320('en4-fr-320', htmlOf('en4-fr'), 'EN4 em francês e 320 px: nada cortado');
add320('au2-320', htmlOf('au2-entrada'), 'AU2 em 320 px');
