/* Fase 0c do console (D44): página de ação dos links de e-mail da equipe (opção A, aprovada em 2026-12-12).
   Usa os auxiliares da 0b; as telas da 0b não entram nas pranchas da 0c. */
screens.length = 0;

const brandTop = (team = 'Console da equipe') =>
  `<div style="padding:64px 24px 0;text-align:center"><div class="brand" style="margin:0 auto">${I('briefcase-business', 22)}</div><div class="t-meta" style="margin-top:8px">${team}</div></div>`;
const bigIcon = (ic, tone = 'acc') =>
  `<div style="width:64px;height:64px;border-radius:20px;margin:28px auto 0;display:flex;align-items:center;justify-content:center;background:${tone === 'acc' ? 'var(--accent-soft)' : 'var(--fill)'}" class="${tone === 'acc' ? 'acc' : 'muted'}">${I(ic, 30)}</div>`;
const center = (h, m) => `<div style="text-align:center;padding:0 8px"><div class="h-heading" style="margin-top:16px">${h}</div><div class="t-meta" style="margin-top:8px;font-size:15px;line-height:22px">${m}</div></div>`;
const em = (e) => `<b style="color:var(--ink);overflow-wrap:break-word">${e.replace('@', '<wbr>@')}</b>`;

/* ───── Caminho do link (opção A) ───── */
const flowRow = (n, a, b) =>
  `<div class="row" style="align-items:flex-start"><div class="ic" style="font-family:Outfit;font-weight:700">${n}</div><div class="tx"><div class="a">${a}</div><div class="b">${b}</div></div></div>`;
add('fluxo', `<div class="pad" style="padding-top:56px"><div class="h-heading">Caminho do link</div><div class="t-meta" style="margin-top:6px">Confirmar e-mail (CV3) e senha nova (EN1b), opção A</div>${gap(14)}
${card(
  flowRow(1, 'E-mail do Use Guide', 'De noreply@useguide.com.br, com o modelo do projeto, no idioma da pessoa'),
  flowRow(2, 'useguide.com.br/conta/acao', 'O app vê o locatário no link e repassa o endereço para o console. Nenhuma tela nova no app, só o carregando de sempre'),
  flowRow(3, 'console.useguide.com.br/conta/acao', 'O console confere o link no locatário da equipe e mostra a CA1, a CA2 ou a CA3'),
)}${gap(12)}
${note('O app não leva nenhum código da equipe: só repassa o endereço, sempre para o mesmo console. Link de comprador ou de parceiro continua no app, como hoje (D22).', 'infob', 'lock-keyhole')}</div>`,
'Fluxo · o link de e-mail da equipe passa pelo app e abre no console (0c, opção A)');

/* ───── CA1 · e-mail confirmado ───── */
add('ca1-email', `${brandTop()}<div class="pad">${bigIcon('mail-check')}${center('E-mail confirmado', 'Agora dá para ativar o app autenticador. Se a tela do primeiro acesso estiver aberta em outra aba, toque em <b style="color:var(--ink)">Já confirmei</b> nela, ou continue por aqui.')}</div>
<div class="bottom">${btn('Continuar')}</div>`,
'CA1 · E-mail confirmado (novo): Continuar leva ao passo seguinte do primeiro acesso, ou à entrada se a pessoa não estiver logada neste aparelho');

/* ───── CA2 · senha nova ───── */
const ca2 = (t) => `${brandTop(t.team)}<div class="pad"><div class="h-heading" style="margin-top:28px">${t.h}</div><div class="t-meta" style="margin-top:6px">${t.for} ${em('responsavel@useguide.com.br')}</div>
${lbl(t.label)}${pass('vento-norte-duna-42', true)}${gap(10)}${card(row(ok(), t.r1, '', '', false), row(ok(), t.r2, '', '', false))}</div>
<div class="bottom">${btn(t.save)}</div>`;
const PT = { team: 'Console da equipe', h: 'Crie uma senha nova', for: 'Para', label: 'Senha nova', r1: 'Pelo menos 12 caracteres', r2: 'Diferente do e-mail', save: 'Salvar senha' };
const FR = { team: 'Console de l’équipe', h: 'Créez un nouveau mot de passe', for: 'Pour', label: 'Nouveau mot de passe', r1: 'Au moins 12 caractères', r2: 'Différent de l’e-mail', save: 'Enregistrer le mot de passe' };
add('ca2-senha', ca2(PT), 'CA2 · Senha nova (novo): as mesmas regras da CV2 (12 a 128 caracteres, diferente do e-mail). É também o primeiro passo do Responsável (decisão 3)');

/* ───── CA2b · senha salva ───── */
add('ca2b-salva', `${brandTop()}<div class="pad">${bigIcon('circle-check')}${center('Senha nova salva', 'Entre com o e-mail de trabalho e a senha nova. Depois vem o código do app autenticador, ou, no primeiro acesso, a configuração dele.')}${gap(18)}
${note('Por segurança, a conta saiu dos outros aparelhos em que estava aberta.', '', 'lock-keyhole')}</div>
<div class="bottom">${btn('Entrar', 'log-in')}</div>`,
'CA2b · Senha salva: Entrar abre a EN1 com o e-mail preenchido. Trocar a senha encerra as sessões nos outros aparelhos (Firebase; AGENTS.md §7.10, A07)');

/* ───── CA3 · link sem validade ───── */
add('ca3a-senha', `${brandTop()}<div class="pad">${bigIcon('link-2-off', 'mute')}${center('Este link não vale mais', 'Ele já foi usado ou passou de 1 hora. Peça outro na tela de entrada.')}</div>
<div class="bottom">${btn('Pedir outro link', 'send')}</div>`,
'CA3 · Link de senha sem validade: já usado, vencido (1 h) ou adulterado. Pedir outro link abre a EN1b');
add('ca3b-email', `${brandTop()}<div class="pad">${bigIcon('link-2-off', 'mute')}${center('Este link não vale mais', 'Ele já foi usado ou venceu. Se o e-mail ainda não estiver confirmado, peça outro link na tela do primeiro acesso.')}</div>
<div class="bottom">${btn('Abrir o console')}</div>`,
'CA3b · Link de e-mail sem validade: Abrir o console leva à fase da sessão (primeiro acesso, com Reenviar link, ou entrada). Link de outro locatário também cai aqui');

/* ───── claro, francês e 320 px ───── */
add('ca2-fr-320', ca2(FR), 'CA2 · francês, tema claro, 320 px: nada cortado; o e-mail só quebra antes do @', 'light w320');
screens[screens.length - 1] = screens[screens.length - 1].replace('class="shot"', 'class="shot w320"');
add('ca1-claro', `${brandTop()}<div class="pad">${bigIcon('mail-check')}${center('E-mail confirmado', 'Agora dá para ativar o app autenticador. Se a tela do primeiro acesso estiver aberta em outra aba, toque em <b style="color:var(--ink)">Já confirmei</b> nela, ou continue por aqui.')}</div>
<div class="bottom">${btn('Continuar')}</div>`, 'CA1 · tema claro', 'light');

/* ───── Responsável: primeiro acesso (decisão 3) ───── */
add('fluxo-responsavel', `<div class="pad" style="padding-top:56px"><div class="h-heading">Primeiro acesso do Responsável</div><div class="t-meta" style="margin-top:6px">Decisão 3: pelo Esqueci a senha, sem link impresso no terminal</div>${gap(14)}
${card(
  flowRow(1, 'Script no Cloud Shell', 'bootstrapStaffOwner.ts cria a conta sem senha e registra staff.owner.bootstrap na Auditoria'),
  flowRow(2, 'EN1b · Esqueci a senha', 'Com o e-mail de trabalho'),
  flowRow(3, 'CA2 · Senha nova', 'Pelo link do e-mail; depois CA2b e Entrar'),
  flowRow(4, 'CV3 · Confirmar o e-mail', 'Passo 2 de 3: a senha já existe; o link abre a CA1'),
  flowRow(5, 'EN3 · App autenticador', 'Passo 3 de 3'),
  flowRow(6, 'Antes de começar', 'Termo, LGPD, contas e treinamento, como qualquer pessoa da equipe'),
)}</div>`,
'Fluxo · primeiro acesso do Responsável (decisão 3): usa só telas que já existem, mais a CA2');

/* ───── computador ───── */
addWide('pc-ca2', `<div style="flex:1;display:flex;justify-content:center"><div style="width:448px;position:relative;height:100%">${ca2(PT).replace('<div class="bottom">', '<div class="pad" style="margin-top:24px">')}</div></div>`,
'CA2 · computador: a mesma coluna estreita da entrada, centralizada (DESIGN.md §12)');
