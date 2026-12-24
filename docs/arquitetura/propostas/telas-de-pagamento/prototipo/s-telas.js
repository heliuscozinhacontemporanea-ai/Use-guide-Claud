const nb = (t) => `<span style="white-space:nowrap">${t}</span>`;
const num = (code, desc = '') => `<div class="idline"><b>${code}</b>${I('copy', 16)}</div>${desc ? `<div class="t-meta">${desc}</div>` : ''}`;
const say = (title, text) => `<b>${title}</b>${text}`;
const wrap = (html) => html.replaceAll('class="row"', 'class="row wrap"');
const step = (n) => `<div style="display:flex;align-items:center;gap:8px"><div class="step">${I('minus', 16)}</div><b style="width:18px;text-align:center">${n}</b><div class="step p">${I('plus', 16)}</div></div>`;
const lot = (name, price, note, n, desc = '') => `<div class="card" style="padding:13px 14px;display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:10px"><div><div class="t-body" style="font-weight:600">${name}</div><div class="t-title acc">${price}</div><div class="t-meta">${note}</div>${desc ? `<div class="t-meta">${desc}</div>` : ''}</div>${step(n)}</div>`;
const sum = (lines) => `<div class="card sum">${lines.map(([a, b, c = '']) => `<div class="l ${c}"><span>${a}</span><span>${b}</span></div>`).join('')}</div>`;
const ln = (ic, t, tone = '') => `<div class="ln ${tone}">${I(ic, 18)}<span>${t}</span></div>`;
const seller = (n = 'Duna Eventos Ltda.', c = '12.345.678/0001-90', by = 'Vendido por') => ln('store', `${by} <b>${n}</b><br><span class="t-meta">CNPJ ${c}</span>`);
const push = (a, b) => `<div class="push"><div class="ap">UG</div><div><div class="a">${a}</div><div class="b">${b}</div></div></div>`;
const bar = (l, v, b) => `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div><div class="t-meta">${l}</div><div class="t-title" style="font-weight:700">${v}</div></div><div class="btn" style="padding:0 22px">${b}</div></div>`;
const mail = (from, subject, body) => `<div class="mail"><div class="hd"><div class="s">${subject}</div><div class="f">${from}</div></div>${body}</div>`;
const G = `<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.800 1.100 7.900 3l5.700-5.700A20 20 0 1 0 44 24c0-1.300-.1-2.700-.4-4z"/><path fill="#FF3D00" d="m6.300 14.700 6.600 4.800A12 12 0 0 1 24 12c3 0 5.800 1.100 7.900 3l5.700-5.700A20 20 0 0 0 6.300 14.700z"/><path fill="#4CAF50" d="M24 44c5.200 0 9.900-2 13.400-5.200l-6.200-5.200A12 12 0 0 1 12.700 28l-6.500 5A20 20 0 0 0 24 44z"/><path fill="#1976D2" d="M43.600 20H24v8h11.300a12 12 0 0 1-4.100 5.600l6.200 5.200C37 39.200 44 34 44 24c0-1.300-.1-2.700-.4-4z"/></svg>`;
const APPLE = `<svg width="19" height="22" viewBox="0 0 170 170" fill="currentColor"><path d="M150.400 130.300c-2.500 5.700-5.400 10.900-8.800 15.800-4.600 6.600-8.400 11.100-11.300 13.600-4.500 4.200-9.400 6.300-14.600 6.400-3.700 0-8.200-1.100-13.500-3.200-5.300-2.100-10.100-3.200-14.500-3.200-4.700 0-9.700 1.100-15.100 3.200-5.400 2.100-9.800 3.300-13.100 3.400-5 .2-9.900-1.900-14.900-6.600-3.200-2.800-7.100-7.500-11.900-14.100-5.100-7.200-9.300-15.500-12.500-25-3.500-10.300-5.200-20.200-5.200-29.900 0-11 2.400-20.600 7.200-28.500 3.700-6.400 8.700-11.500 15-15.200s13-5.700 20.300-5.800c4 0 9.200 1.200 15.700 3.700 6.500 2.400 10.600 3.700 12.500 3.700 1.400 0 6-1.400 13.900-4.300 7.500-2.700 13.800-3.800 18.900-3.400 14 1.100 24.500 6.600 31.500 16.600-12.500 7.600-18.700 18.200-18.600 31.800.1 10.600 4 19.400 11.500 26.400 3.400 3.300 7.300 5.800 11.500 7.600-.9 2.700-1.900 5.200-2.900 7.700zM119.100 7.200c0 8.200-3 15.900-9 23-7.200 8.500-16 13.400-25.500 12.600-.1-1-.2-2-.2-3.100 0-7.900 3.400-16.300 9.500-23.200 3.100-3.500 6.900-6.400 11.600-8.700C110.200 5.600 114.700 4.400 118.900 4.200c.1 1 .2 2 .2 3z"/></svg>`;
const L = 'light';
const D = 'dark';
const LEGAL = 'razão social, CNPJ e endereço: a informar';

/* 1 · Comprar */
add('p1', page('Luau na Duna', `<div class="t-meta mt">Dom., 3 de jan. · 19:00</div>${gap()}
${lot('Pista', 'R$ 83,00', 'inclui R$ 3,00 de taxa de serviço', 2, '88 disponíveis')}
${lot('Área perto do palco', 'R$ 153,00', 'inclui R$ 3,00 de taxa de serviço', 0, 'Com mesa e uma bebida')}
<div class="card" style="padding:13px 14px;display:flex;justify-content:space-between;align-items:center"><div><div class="t-body" style="font-weight:600">Meia-entrada</div><div class="t-meta">R$ 43,00 · esgotado</div></div>${tag('Esgotado')}</div>`,
bar('2 ingressos', 'R$ 166,00', 'Continuar')), say('1 · Preço completo desde a escolha', 'Hoje a taxa de R$ 3,00 só aparece depois de reservar.'), L);

add('p2', page('Seus dados', `${lbl('Nome completo')}${field('Ana Souza')}
${lbl('Nome no ingresso 2')}${field('Rafael Costa')}${gap(14)}
<div class="card">${row('ticket-percent', 'DUNA10', '10% nos ingressos', '<span class="v ok">− R$ 16,00</span><span class="t-meta acc" style="font-weight:600">Tirar</span>', false)}</div>${gap(14)}
${sum([['2 ingressos', 'R$ 160,00'], ['Cupom DUNA10', '− R$ 16,00', 'ok'], ['Taxa de serviço', 'R$ 6,00'], ['Total', 'R$ 150,00', 't']])}
<div class="t-meta mt" style="display:flex;gap:10px;align-items:center"><span style="width:20px;height:20px;border-radius:5px;background:var(--accent-fill);color:#fff;display:inline-flex;align-items:center;justify-content:center;flex:none">${I('check', 14)}</span><span>Li e aceito os <span class="lk">termos e a política de cancelamento</span></span></div>`,
bar('2 ingressos', 'R$ 150,00', 'Continuar')), say('2 · Cupom conferido na hora', 'Fechado, é só a linha “Tenho um cupom”. Se não valer, o motivo aparece ali mesmo.'), L);

add('p3', page('Pagar', `<div class="card" style="padding:14px"><div class="t-title">Luau na Duna</div><div class="t-meta">Dom., 3 de jan. · 19:00 · 2 ingressos</div>
<div class="sum" style="padding:8px 0 0"><div class="l"><span>Ingressos</span><span>R$ 144,00</span></div><div class="l"><span>Taxa de serviço</span><span>R$ 6,00</span></div><div class="l t"><span>Total</span><span>R$ 150,00</span></div></div></div>
${ln('shield-check', '<b>Cancele até 31 de dez., 11:00</b> e receba tudo de volta', 'ok')}${seller()}
${gap(14)}<div class="wallet">${APPLE}Pay</div><div class="or">ou</div>
${card(row('zap', 'Pix', 'Confirma em segundos', `<span class="step" style="width:22px;height:22px;border-radius:50%;border:6px solid var(--accent)"></span>`, false), row('credit-card', 'Cartão', 'Crédito ou débito', `<span class="step" style="width:22px;height:22px;border-radius:50%"></span>`, false))}`,
`<div class="t-meta center" style="margin-bottom:8px">Ingressos guardados por 9:41 · pagamento seguro pelo Stripe</div>${btn('Pagar R$ 150,00', 'lock')}`), say('3 · Pagar com tudo à vista', 'O que é, quanto custa, até quando cancela e quem vende. No Android, o botão é o do Google Pay.'), L);

add('p4', page('Pagar', `<div class="card" style="padding:14px"><div class="t-title">Passeio de buggy pelas lagoas do Paraíso e Azul</div><div class="t-meta">Sáb., 9 de jan. · 08:00 às 12:00 · 3 pessoas</div>
<div class="sum" style="padding:8px 0 0"><div class="l"><span>2 adultos × R$ 120,00</span><span>R$ 240,00</span></div><div class="l"><span>1 criança</span><span>R$ 60,00</span></div><div class="l t"><span>Total</span><span>R$ 300,00</span></div></div></div>
${ln('shield-check', '<b>Cancele até 4 de jan., 08:00</b> e receba tudo de volta', 'ok')}<div class="t-meta" style="margin-left:28px">Depois, 50% até 8 de jan., 08:00.</div>${seller('Cooperativa de Bugueiros do Preá', '98.765.432/0001-10')}
${gap(14)}<div class="wallet">${G} Pay</div><div class="or">ou</div>
${card(row('zap', 'Pix', 'Confirma em segundos', `<span class="step" style="width:22px;height:22px;border-radius:50%"></span>`, false), row('credit-card', 'Cartão', 'Crédito ou débito', `<span class="step" style="width:22px;height:22px;border-radius:50%;border:6px solid var(--accent)"></span>`, false))}`,
`<div class="t-meta center" style="margin-bottom:8px">Vagas guardadas por 14:20 · pagamento seguro pelo Stripe</div>${btn('Pagar R$ 300,00', 'lock')}`), say('4 · A mesma tela na reserva', 'Hoje a tela de pagar da reserva não mostra o total.'), D);

add('p5', page('Payer', `<div class="card" style="padding:14px"><div class="t-title">Luau na Duna</div><div class="t-meta">Dim. 3 janv. · 19:00 (heure de Fortaleza) · 2 billets</div>
<div class="sum" style="padding:8px 0 0"><div class="l"><span>Billets</span><span>144,00 R$</span></div><div class="l"><span>Frais de service</span><span>6,00 R$</span></div><div class="l t"><span>Total</span><span>150,00 R$</span></div></div></div>
${ln('shield-check', '<b>Annulez jusqu’au 31 déc., 11:00</b> et recevez un remboursement intégral', 'ok')}${seller('Duna Eventos Ltda.', '12.345.678/0001-90', 'Vendu par')}
${gap(14)}<div class="wallet">${APPLE}Pay</div><div class="or">ou</div>
${card(row('credit-card', 'Carte', 'Crédit ou débit', `<span class="step" style="width:22px;height:22px;border-radius:50%;border:6px solid var(--accent)"></span>`, false), row('zap', 'Pix', 'Confirmation en quelques secondes', `<span class="step" style="width:22px;height:22px;border-radius:50%"></span>`, false))}`,
`<div class="t-meta center" style="margin-bottom:8px">Billets réservés pendant 9:41 · paiement sécurisé par Stripe</div>${btn('Payer 150,00 R$', 'lock')}`), say('5 · Em francês', 'Textos mais longos, no fuso do evento.'), L);

/* 2 · Entrar e continuar */
add('e1', `<div class="behind"></div><div class="sheet">${nav('Entrar')}<div class="pad"><div class="card">${row('calendar-days', 'Passeio de buggy pelas lagoas', 'Sáb., 9 de jan. · 08:00 · 3 pessoas', '', false)}</div><div class="t-meta mt">Sua escolha fica guardada enquanto você entra.</div>
${gap(16)}${btn2(`${G}<span style="margin-left:4px">Continuar com Google</span>`)}<div class="or">ou</div>
${lbl('E-mail')}${field('ana@exemplo.com', 'mail')}${gap()}${btn('Receber código')}
<div class="t-body center lk" style="margin-top:18px">Entrar com senha</div>
<div class="t-meta center" style="margin-top:22px">Ao continuar, você concorda com os <span class="lk">Termos de uso</span> e a <span class="lk">Política de privacidade</span> do Use Guide.</div></div></div>`, say('6 · Entrar só na hora de pagar', 'Hoje o app pede para entrar logo depois do horário, antes de escolher as pessoas.'), L);

add('e2', `<div class="behind"></div><div class="sheet">${nav('Entrar')}<div class="pad"><div class="h-heading">Digite o código</div><div class="t-body muted" style="margin-top:6px">Enviamos 6 números para <b style="color:var(--ink)">ana@exemplo.com</b>. O código vale por 10 minutos.</div>
<div class="boxes">${['4', '8', '1', '', '', ''].map((n, i) => `<div class="${i === 3 ? 'cur' : ''}">${n}</div>`).join('')}</div>
<div class="t-meta center" style="margin-top:16px">Não chegou? Veja no spam ou peça outro em 0:42.</div>
<div class="t-body center lk" style="margin-top:18px">Trocar o e-mail</div>
${gap(28)}${note('Nunca pedimos este código por telefone ou mensagem.', '', 'shield-check')}</div></div>`, say('7 · Código de 6 números, sem senha', 'Já confirma o e-mail. Quem nunca entrou ganha a conta aqui.'), L);

add('e3', `<div class="behind"></div><div class="sheet">${nav('Entrar')}<div class="pad"><div class="h-heading">Digite o código</div><div class="t-body muted" style="margin-top:6px">Enviamos 6 números para <b style="color:var(--ink)">ana@exemplo.com</b>. O código vale por 10 minutos.</div>
<div class="boxes">${['4', '8', '1', '9', '0', '2'].map((n) => `<div style="border-color:var(--danger)">${n}</div>`).join('')}</div>
<div class="ln danger" style="justify-content:center">${I('circle-exclamation-point', 18)}<span>Código errado. Você ainda tem 3 tentativas.</span></div>
${gap(16)}${btn2('Enviar outro código')}
<div class="t-body center lk" style="margin-top:18px">Trocar o e-mail</div></div></div>`, say('8 · Código errado', 'São 5 tentativas. Depois, só com um código novo.'), D);

add('c1', `<div class="clock">10:57</div><div style="position:absolute;top:210px;left:0;right:0">${push('Seus ingressos esperam até 11:02', 'Luau na Duna · 2 ingressos. Toque para terminar o pagamento.')}</div>`, say('9 · Um aviso só, com a vaga ainda guardada', 'Sai 5 minutos antes do fim, se a pessoa deixou a tela. Dá para desligar em Notificações.'), 'lock ' + L);

add('c2', `${nav('Compras')}<div class="pad">${seg(['Finalizadas', 'Pendentes', 'Canceladas'], 1)}
<div class="card" style="padding:14px"><div class="t-title">Luau na Duna</div><div class="t-meta">Dom., 3 de jan. · 19:00 · 2 ingressos</div><div style="margin-top:8px">${dot('Pagamento não concluído', 'warn')}</div><div class="t-meta" style="margin-top:4px">O tempo para pagar acabou e nada foi cobrado.</div>${gap()}${btn('Continuar a compra')}</div>${gap(10)}
<div class="card" style="padding:14px"><div class="t-title">Passeio de buggy pelas lagoas</div><div class="t-meta">Sáb., 9 de jan. · 08:00 · 3 pessoas</div><div style="margin-top:8px">${dot('Pagamento não concluído', 'warn')}</div><div class="t-meta" style="margin-top:4px">Este horário esgotou.</div>${gap()}${btn2('Ver outros horários')}</div></div>`, say('10 · Continuar de onde parou', 'Fica em Pendentes por 24 h e abre com a mesma escolha. Sem lugar, o botão leva aos outros horários.'), L);

/* 3 · E-mails e identificação */
add('m1', mail('Use Guide · compras@useguide.com.br', 'Compra confirmada: Luau na Duna', `<h3>Sua compra está confirmada</h3><div>Número da compra: <b>UG-7K4M-9XWR</b></div>
<table><tr><td>Quando</td><td>Dom., 3 de jan. · 19:00</td></tr><tr><td>Onde</td><td>Duna do Pôr do Sol, Jericoacoara</td></tr><tr><td>2 ingressos (cupom DUNA10)</td><td>R$ 144,00</td></tr><tr><td>Taxa de serviço</td><td>R$ 6,00</td></tr><tr><td>Total pago no Pix</td><td>R$ 150,00</td></tr></table>
<div class="cta">Abrir meus ingressos</div>
<div style="font-size:14px;line-height:20px"><b>Cancelamento:</b> tudo de volta até 31 de dez., 11:00. <u>Ver regras</u></div>
<div style="font-size:14px;line-height:20px;margin-top:6px"><b>Vendido por</b> Duna Eventos Ltda., CNPJ 12.345.678/0001-90</div>
<div class="ft">O QR Code fica só no app: não o envie a ninguém.<br>Use Guide · ${LEGAL}<br>Ajuda: ajuda@useguide.com.br</div>`), say('11 · E-mail da compra', 'Comprovante, regras e link. O QR e o código de segurança nunca vão por e-mail.'), L);

add('m2', mail('Use Guide · compras@useguide.com.br', 'Reembolso a caminho: Luau na Duna', `<h3>Sua compra foi cancelada</h3><div>Número da compra: <b>UG-7K4M-9XWR</b></div>
<table><tr><td>Cancelada em</td><td>28 de dez., 09:14</td></tr><tr><td>Valor devolvido</td><td>R$ 150,00</td></tr><tr><td>Volta para</td><td>Pix da mesma conta</td></tr><tr><td>Prazo</td><td>Costuma cair em alguns minutos</td></tr></table>
<div class="cta">Ver a compra</div>
<div style="font-size:14px;line-height:20px">Pagamentos no cartão aparecem na fatura em 5 a 10 dias úteis.</div>
<div class="ft">Use Guide · ${LEGAL}<br>Ajuda: ajuda@useguide.com.br</div>`), say('12 · E-mail de cancelamento', 'Também sai quando o parceiro cancela, muda a data ou quando o banco recusa a devolução.'), L);

add('m3', mail('Use Guide · entrar@useguide.com.br', '481 902 é o seu código do Use Guide', `<h3>Seu código para entrar</h3><div style="font-family:Outfit;font-weight:700;font-size:40px;line-height:56px;letter-spacing:.06em;margin:10px 0">481 902</div><div>Vale por 10 minutos e uma vez só. Digite no aparelho em que você pediu.</div><div style="margin-top:12px">Não pediu? Ignore este e-mail: sem o código, ninguém entra na sua conta.</div>
<div class="ft" style="margin-top:24px">Use Guide · ${LEGAL}<br>Ajuda: ajuda@useguide.com.br</div>`), say('13 · E-mail do código', 'Sem link para clicar, para ninguém se acostumar com link falso.'), L);

add('s1', page('Sobre o app', `<div class="h-heading mt">Use Guide</div><div class="t-body muted">Guia e ingressos do litoral do Ceará.</div>${gap(16)}
${lbl('Quem responde pelo app')}${wrap(card(row('building-complex', 'Razão social', 'a informar', '', false), row('file-text', 'CNPJ', 'a informar', '', false), row('map-pinned', 'Endereço', 'a informar', '', false), row('mail', 'Atendimento', 'ajuda@useguide.com.br', '', false)))}
${gap()}${card(row('scroll-text', 'Termos de uso'), row('shield-check', 'Privacidade'), row('file-text', 'Licenças'))}`), say('14 · Dados da empresa', 'O Decreto 7.962/2013 pede nome, CNPJ e endereço. Repetem nos Termos, no rodapé do site e nos e-mails.'), L);

/* 4 · Reembolso recusado e contestação: comprador */
add('r1', sheet('Compra', `<div class="h-heading">Luau na Duna</div>${num('UG-7K4M-9XWR', 'Cancelada em 28 de dez.')}
${gap()}<div class="card" style="padding:14px"><div class="t-title warn" style="display:flex;gap:8px;align-items:center">${I('circle-exclamation-point', 20)}O banco não aceitou o reembolso</div><div class="t-body muted" style="margin-top:6px">Os R$ 150,00 voltaram para o Use Guide, provavelmente porque o cartão foi cancelado ou a conta, encerrada. Diga para onde enviar por Pix.</div>${gap()}${btn('Informar chave Pix')}</div>
${lbl('Reembolso')}${tl([['Compra cancelada', '28 de dez., 09:14'], ['Reembolso enviado ao banco', '28 de dez., 09:14'], ['Recusado pelo banco', '4 de jan., 16:20']])}`, btn2('Pedir ajuda', 'message-square-text')), say('15 · Reembolso recusado pelo banco', 'Chega aviso no app e por e-mail. Hoje ninguém fica sabendo.'), L);

add('r2', sheet('Receber por Pix', `<div class="h-heading">R$ 150,00</div><div class="t-meta">Reembolso de Luau na Duna</div>${gap(16)}
${chips('E-mail', ['E-mail', 'Telefone', 'Chave aleatória'])}${gap()}${field('ana@exemplo.com', 'mail')}
<div class="t-meta mt">A conta precisa estar no seu nome. Não aceitamos CPF como chave, para guardar o mínimo de dados seus.</div>
${gap(16)}${ln('lock', 'Só quem faz o pagamento vê a chave. Ela é apagada 30 dias depois do envio.')}${ln('clock', 'O Pix sai em até 2 dias úteis.')}`, btn('Enviar chave')), say('16 · Chave Pix do comprador', 'E-mail, telefone ou chave aleatória. O CPF fica de fora.'), L);

add('r3', sheet('Compra', `<div class="h-heading">Luau na Duna</div>${num('UG-7K4M-9XWR', 'Cancelada em 28 de dez.')}
${gap()}<div class="card" style="padding:14px"><div class="t-title ok" style="display:flex;gap:8px;align-items:center">${I('circle-check', 20)}Reembolso pago por Pix</div><div class="t-body muted" style="margin-top:6px">R$ 150,00 enviados para a***@exemplo.com.</div></div>
${lbl('Reembolso')}${tl([['Compra cancelada', '28 de dez., 09:14'], ['Recusado pelo banco', '4 de jan., 16:20'], ['Chave Pix recebida', '4 de jan., 18:02'], ['Pix enviado', '5 de jan., 10:31 · código E1234…9F2']])}`, btn2('Pedir ajuda', 'message-square-text')), say('17 · Até o dinheiro chegar', 'O comprador acompanha cada passo na própria compra.'), D);

add('d1', sheet('Compra', `<div class="h-heading">Luau na Duna</div>${num('UG-7K4M-9XWR', 'Comprada em 24 de dez.')}
${gap()}<div class="card" style="padding:14px"><div class="t-title warn" style="display:flex;gap:8px;align-items:center">${I('scale', 20)}Compra em disputa</div><div class="t-body muted" style="margin-top:6px">Você ou o titular do cartão contestou esta compra no banco. Os ingressos ficam suspensos até a decisão, que costuma levar até 3 meses.</div><div class="t-body" style="margin-top:10px">Foi engano? Peça ao banco para retirar a contestação.</div></div>
${lbl('Ingressos')}${card(row('ticket', 'Ingresso 1 · Ana S.', 'UG-7K4M-9XWR-1', dot('Em disputa')), row('ticket', 'Ingresso 2 · Rafael C.', 'UG-7K4M-9XWR-2', dot('Em disputa')))}`, btn2('Pedir ajuda', 'message-square-text')), say('18 · Compra contestada', 'Explica por que o ingresso parou. “Em disputa” já está pronto para o próximo PR.'), L);

/* 5 · Parceiro */
add('t1', page('Extrato', `<div class="t-title mt">Extrato por venda</div><div class="t-meta" style="margin-top:4px">O repasse sai 48 h depois do serviço, se não houver reclamação. Em venda no cartão, o dinheiro só fica disponível 30 dias depois da compra; no Pix, 2 dias úteis. Vale a data que vier depois.</div>${gap()}
${wrap(card(row('credit-card', 'Luau na Duna', '2 ingressos no cartão · evento em 3 de jan.', `<span class="v">R$ 129,60</span><span class="t-meta">Previsão: 23 de jan.</span>`), row('zap', 'Luau na Duna', '1 ingresso no Pix · evento em 3 de jan.', `<span class="v">R$ 72,00</span><span class="t-meta">Previsão: 5 de jan.</span>`), row('credit-card', 'Forró na Duna', '3 ingressos no cartão · evento em 28 de nov.', `<span class="v">R$ 324,00</span><span class="t-meta ok">Repassado</span>`), row('scale', 'Forró na Duna', '1 ingresso no cartão · evento em 28 de nov.', `<span class="v">R$ 108,00</span><span class="t-meta warn">Contestada</span>`)))}`), say('19 · O dia de cada recebimento', 'A data vem do Stripe, venda por venda. O texto de cima já está trocado nos 3 idiomas.'), L);

add('t2', sheet('Venda', `<div class="h-heading">Forró na Duna</div>${num('UG-9PWC-5T4H', '1 ingresso · R$ 120,00')}
${gap()}<div class="card" style="padding:14px"><div class="t-title warn" style="display:flex;gap:8px;align-items:center">${I('scale', 20)}Contestada no banco</div><div class="t-body muted" style="margin-top:6px">O comprador disse ao banco que não reconhece a compra. O repasse de R$ 108,00 espera a decisão.</div></div>
${lbl('A entrada foi registrada?')}${wrap(card(row('circle-check', 'Sim, em 28 de nov., 22:41', 'Com esta prova, o valor é seu mesmo se o banco der razão ao comprador.', '', false)))}
${gap()}<div class="t-meta">O Use Guide cuida da defesa. Se souber de algo que ajude, conte até 10 de jan.</div>`, btn2('Contar o que aconteceu', 'message-square-text')), say('20 · Venda contestada', 'Chega aviso na hora, com a consequência clara. Sem prova de entrada, o texto diz que o valor sai do repasse.'), L);

add('t3', `<div class="phone-in" style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 24px;text-align:center"><div class="danger">${I('ban', 72)}</div><div class="big" style="margin-top:16px">Não liberar</div><div class="t-title" style="margin-top:12px">Ingresso 2 · Rafael Costa</div><div class="t-body muted" style="margin-top:8px">A compra deste ingresso foi contestada no banco. A entrada fica suspensa até a decisão.</div><div class="t-meta" style="margin-top:14px">Quem quiser entrar pode comprar outro ingresso ou falar com o Use Guide pelo app.</div></div><div class="bottom">${btn('Ler outro ingresso', 'scan-line')}</div>`, say('21 · Na portaria', 'Hoje o ingresso contestado ainda entra. A trava está pronta para o próximo PR.'), D);

add('t4', `<div class="top"><div class="h-display">Duna Eventos</div></div>${sec('Resolva agora', wrap(card(row('file-check', 'Envie o documento do sócio até 15 de jan.', 'Depois desse dia, as vendas param. Leva uns 3 minutos.'), row('landmark', 'O banco recusou o seu depósito', 'R$ 1.240,00 voltaram para a sua conta no Stripe. Corrija a conta bancária para receber.'))))}
${sec('Contas de recebimento', wrap(card(row('building-complex', 'Duna Eventos Ltda.', '12.345.678/0001-90', dot('falta 1 documento')))))}`, say('22 · Pendência com prazo e depósito recusado', 'O painel diz o que falta, até quando e o que acontece se passar.'), L);

add('t5', `<div class="clock">09:12</div><div style="position:absolute;top:210px;left:0;right:0">${push('Falta um documento até 15 de jan.', 'Sem ele, Duna Eventos para de vender. Toque para enviar.')}<div style="height:0"></div><div style="margin-top:-48px">${push('Depósito recusado pelo banco', 'R$ 1.240,00. Corrija a conta bancária para receber.')}</div><div style="margin-top:-48px">${push('Venda contestada no banco', 'Forró na Duna · R$ 120,00. Veja o que acontece agora.')}</div></div>`, say('23 · Avisos no celular do parceiro', 'O da pendência repete 3 dias antes do prazo e na véspera.'), 'lock ' + L);

/* 6 · Console */
add('k1', sheet('Caso', `<div class="h-heading">Reembolso recusado pelo banco</div>${num('AT-5HQ9-W2RD', 'Financeiro · com você')}<div style="margin-top:8px">${dot('decidir até 6 de jan., 18:00')}</div>
${lbl('O que o sistema encontrou')}${wrap(card(row('ban', 'O banco recusou a devolução', 'Cartão perdido ou roubado · 4 de jan., 16:20', '', false), row('wallet', 'O dinheiro voltou ao saldo', 'R$ 150,00 · 4 de jan., 16:20', '', false), row('key-round', 'O comprador informou a chave Pix', 'E-mail a***@exemplo.com · 4 de jan., 18:02', '', false)))}
${lbl('Compra')}${card(row('ticket', 'Luau na Duna', 'UG-7K4M-9XWR · R$ 150,00'))}`, `${btn('Pedir aprovação do Pix')}${gap(10)}${btn2('Tentar a devolução de novo')}`), say('24 · Console: caso de reembolso recusado', 'Abre sozinho. Quando a causa é falta de saldo, o botão de tentar de novo vem primeiro.'), D);

add('k2', sheet('Aprovação', `<div class="h-heading">Pagar reembolso por Pix</div><div class="t-meta">Pedido por Analista financeiro · 5 de jan., 09:40</div>
${gap()}${kvs([['Valor', 'R$ 150,00'], ['Compra', 'UG-7K4M-9XWR'], ['Quem recebe', 'Ana S., quem comprou'], ['Chave', 'e-mail a***@exemplo.com'], ['Motivo', 'Banco recusou a devolução'], ['Já devolvido', 'R$ 0,00']])}
${lbl('Conferido pelo sistema')}${wrap(card(row('circle-check', 'O valor voltou ao saldo do Use Guide', '', '', false), row('circle-check', 'Nenhum outro reembolso desta compra', '', '', false), row('circle-check', 'Sem contestação aberta no banco', '', '', false)))}`, `<div class="btns">${btn2('Recusar')}${btn('Aprovar')}</div>`), say('25 · Console: outra pessoa aprova', 'Aprovador financeiro, com segunda etapa. A chave aparece coberta.'), D);

add('k3', sheet('Pagar por Pix', `<div class="h-heading">R$ 150,00</div><div class="t-meta">Aprovado por Aprovador financeiro · 5 de jan., 10:12</div>
${gap()}<div class="card" style="padding:14px"><div class="t-meta">Chave Pix (e-mail)</div><div class="t-title" style="display:flex;justify-content:space-between;align-items:center">ana@exemplo.com${I('copy', 20)}</div><div class="t-meta" style="margin-top:6px;display:flex;gap:6px;align-items:center">${I('eye', 14)}Some em 4:48. A leitura fica na Auditoria.</div></div>
${gap()}${note('No banco, confira se o nome é Ana Souza. Se for outro, não pague e devolva o caso.', 'warnb')}
${lbl('Código da transação, no comprovante')}${field('E12345678202601051031…9F2')}
<div class="t-meta mt">O comprador recebe o aviso e o código assim que você marcar.</div>`, btn('Marcar como pago')), say('26 · Console: pagar e registrar', 'A chave só abre depois da aprovação, por 5 minutos.'), D);

add('k4', sheet('Caso', `<div class="h-heading">Contestação no cartão</div>${num('AT-8DPX-3K7M', 'Financeiro · com você')}<div style="margin-top:8px">${dot('enviar a defesa até 10 de jan., 23:59', 'danger')}</div>
${lbl('Prova que o sistema juntou')}${wrap(card(row('circle-check', 'Entrada registrada', '28 de nov., 22:41 · portão principal', '', false), row('circle-check', 'Termos e cancelamento aceitos', 'Versão de 7 de nov. · 20 de nov., 14:03', '', false), row('circle-check', 'E-mail da compra enviado', '20 de nov., 14:03', '', false), row('circle-x', 'Nada do parceiro ainda', 'Avisado em 2 de jan.', '', false)))}
${lbl('Se perder')}<div class="t-body muted">Há prova de entrada: o Use Guide paga R$ 120,00 e o parceiro recebe.</div>`, `${btn('Enviar defesa ao banco')}${gap(10)}${btn2('Aceitar a contestação')}`), say('27 · Console: contestação no cartão', 'Prazo do banco à vista, prova pronta e quem paga se perder.'), D);

add('k5', sheet('Caso', `<div class="h-heading">Contestação de Pix</div>${num('AT-2MRC-6H9T', 'Financeiro · com você')}<div style="margin-top:8px">${dot('sem defesa: o banco já decidiu', 'warn')}</div>
${lbl('O que o sistema encontrou')}${wrap(card(row('zap', 'O banco devolveu R$ 83,00 ao pagador', '4 de jan., 11:05', '', false), row('circle-x', 'Sem entrada registrada', 'O evento foi em 3 de jan.', '', false)))}
${lbl('O que acontece com o dinheiro')}<div class="t-body muted">Sem prova de uso, os R$ 72,00 saem do repasse de Duna Eventos. O parceiro já foi avisado e pode mostrar uma prova até 9 de jan.</div>`, btn('Concluir caso')), say('28 · Console: contestação de Pix', 'Mesma regra do cartão. Só muda que não há defesa a enviar.'), D);

add('k6', `${toolTop('financeiro')}<div class="pad mt">${wrap(card(row('git-compare', 'Conferência com o Stripe', 'Hoje, 06:10 · 214 pagamentos', dot('1 para ver'))))}
${lbl('Hoje')}${stats(stat('Conferidos', '214'), stat('Corrigidos sozinhos', '1', 'pago sem confirmação no app'))}
${lbl('Para a equipe')}${wrap(card(row('triangle-exclamation-point', 'Reembolso feito fora do app', 'UG-4HQP-2C9T · R$ 83,00 · alguém devolveu pelo painel do Stripe', dot('virou caso'))))}
${lbl('Últimos dias')}${wrap(card(row('circle-check', '23 de dez.', '198 pagamentos, tudo certo', '', false), row('circle-check', '22 de dez.', '176 pagamentos, 2 corrigidos', '', false)))}</div>`, say('29 · Console: conferência diária', 'Compara o Stripe com o app. Só confirma sozinho o que já está pago; dinheiro a devolver sempre passa por gente.'), D);

add('k7', `${toolTop('sistema')}<div class="pad mt"><div class="note dangerb" style="font-size:14px;line-height:20px">${I('triangle-exclamation-point', 20, 'style="flex:none"')}<span><b>O Stripe não avisa o app há 25 min.</b><br>3 compras pagas ainda não confirmaram. O app já está buscando a situação delas direto no Stripe.</span></div>
${lbl('Avisos do Stripe')}${kvs([['Último recebido', '10:32'], ['Falhas na última hora', '4', 'danger'], ['Compras esperando', '3', 'warn'], ['Compras confirmadas pela busca', '2', 'ok']])}
${lbl('O que fazer')}${wrap(card(row('book-open', 'Avisos do Stripe parados', 'Procedimento em 4 passos')))}</div>`, say('30 · Console: vigia dos avisos', 'Alerta a Operação técnica e segue confirmando as compras por outro caminho.'), D);
