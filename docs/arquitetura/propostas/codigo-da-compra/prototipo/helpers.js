const screens = [];
const I = (n, s = 20, extra = '') => {
  if (!ICONS[n]) console.error('ícone faltando: ' + n);
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICONS[n] || ''}</svg>`;
};
const TOOLS = {
  inicio: ['house', 'Início', 'O que é seu agora'],
  casos: ['inbox', 'Casos', 'Filas, casos e aprovações'],
  busca: ['search', 'Busca', 'Pessoas, estabelecimentos, pedidos e reservas'],
  financeiro: ['wallet', 'Financeiro', 'Repasses, dívidas, reembolsos e contestações'],
  confianca: ['shield-check', 'Confiança', 'Sinais, verificações, denúncias e bloqueios'],
  catalogo: ['layers', 'Catálogo', 'Guia local, agenda, destinos e destaques'],
  parceiros: ['handshake', 'Parceiros', 'Saúde dos parceiros e planos'],
  comunicacao: ['megaphone', 'Comunicação', 'Avisos e respostas prontas'],
  procedimentos: ['book-open', 'Procedimentos', 'Passo a passo de cada tipo de caso'],
  qualidade: ['badge-check', 'Qualidade', 'Revisão de casos e notas'],
  turnos: ['calendar-clock', 'Turnos', 'Turnos, carga e distribuição'],
  relatorios: ['chart-column', 'Relatórios', 'Relatórios e exportações'],
  sistema: ['activity', 'Sistema', 'Saúde, webhooks, jobs e incidentes'],
  configuracoes: ['sliders-horizontal', 'Configurações', 'Regras vigentes e configuração da operação'],
  equipe: ['users-round', 'Equipe', 'Pessoas, grupos, papéis e acesso'],
  auditoria: ['scroll-text', 'Auditoria', 'Tudo que a equipe faz e lê'],
  privacidade: ['shield-user', 'Privacidade', 'Titulares, autoridades e incidentes'],
  ferramentas: ['layout-grid', 'Ferramentas', ''],
};
const add = (id, html, caption, cls = '') =>
  screens.push(`<div class="shot" id="${id}"><div class="phone ${cls}">${html}</div><div class="label">${caption}</div></div>`);
const addWide = (id, html, caption, cls = '') =>
  screens.push(`<div class="shot wide" id="${id}"><div class="desk ${cls}">${html}</div><div class="label">${caption}</div></div>`);

/* topo do console: marca, status e você */
const head = (title = 'Console', sub = 'Segunda-feira, 7 de dezembro', status = 'Disponível') =>
  `<div class="top"><div class="brand">${I('briefcase-business', 22)}</div><div style="flex:1;min-width:0"><div class="h-display">${title}</div><div class="t-meta" style="font-size:15px">${sub}</div></div></div>
  <div style="position:absolute;top:12px;right:16px;display:flex;gap:8px;align-items:center">${status ? `<span class="status ${status === 'Pausa' ? 'pause' : ''}">${status}</span>` : ''}<div class="me">C</div></div>`;
const tiles = (on, list = ['inicio', 'casos', 'busca', 'ferramentas'], badges = { casos: 6 }) =>
  `<div class="tiles" style="grid-template-columns:repeat(${list.length},1fr)">${list
    .map((k) => {
      const [ic, l] = TOOLS[k];
      return `<div class="tile ${k === on ? 'on' : ''}">${I(ic, 20)}<span>${l}</span>${badges[k] ? `<span class="badge">${badges[k]}</span>` : ''}</div>`;
    })
    .join('')}</div>`;
const home = (on, opts = {}) => head(opts.title, opts.sub, opts.status ?? 'Disponível') + tiles(on, opts.tiles, opts.badges);
const nav = (t, right = '') =>
  `<div class="navbar"><div class="bk">${I('chevron-left', 24)}</div><div class="tt">${t}</div>${right ? `<div style="margin-left:auto" class="bk">${right}</div>` : ''}</div>`;
/* página de uma ferramenta: < e o nome dela grande */
const toolTop = (k, right = '') => {
  const [ic, n, d] = TOOLS[k];
  return `${nav('', right)}<div class="pad" style="display:flex;gap:12px;align-items:center;margin-top:-4px"><div class="brand">${I(ic, 22)}</div><div><div class="h-display">${n}</div><div class="t-meta" style="font-size:15px">${d}</div></div></div>`;
};
const page = (t, body, bottom = '', right = '') => `${nav(t, right)}<div class="pad">${body}</div>${bottom ? `<div class="bottom">${bottom}</div>` : ''}`;
const sheet = (t, body, bottom = '', right = '') =>
  `<div class="behind"></div><div class="sheet">${nav(t, right)}<div class="pad">${body}</div>${bottom ? `<div class="bottom">${bottom}</div>` : ''}</div>`;
const half = (body, bottom = '') =>
  `<div class="behind"></div><div style="position:absolute;inset:0;background:rgba(0,0,0,.45)"></div><div class="sheet" style="top:auto;height:52%">${'<div class="grab"></div>'}<div class="pad" style="padding-top:18px">${body}</div>${bottom ? `<div class="bottom">${bottom}</div>` : ''}</div>`;

const card = (...rows) => `<div class="card">${rows.join('')}</div>`;
const row = (ic, a, b = '', rt = '', chev = true) =>
  `<div class="row">${ic ? `<div class="ic">${ic.startsWith('<') ? ic : I(ic, 18)}</div>` : ''}<div class="tx"><div class="a">${a}</div>${b ? `<div class="b">${b}</div>` : ''}</div>${rt ? `<div class="rt">${rt}</div>` : ''}${chev ? `<span class="muted">${I('chevron-right', 18)}</span>` : ''}</div>`;
const kv = (k, v, tone = '') => `<div class="kv"><span class="k">${k}</span><span class="v ${tone}">${v}</span></div>`;
const kvs = (pairs) => card(...pairs.map(([k, v, t]) => kv(k, v, t)));
const stat = (l, n, c = '', tone = '') => `<div class="stat"><div class="t-meta">${l}</div><div class="n ${tone}">${n}</div>${c ? `<div class="t-caption">${c}</div>` : ''}</div>`;
const stats = (...s) => `<div class="stats">${s.join('')}</div>`;
const lbl = (t, r = '') => `<div class="lbl"><span>${t}</span>${r ? `<span class="acc" style="font-size:13px">${r}</span>` : ''}</div>`;
const sec = (h, body) => `<div class="sec">${h ? `<h2>${h}</h2>` : ''}${body}</div>`;
const pills = (on, icons, extraTxt = []) =>
  `<div class="pills"><div class="pill on">${I(on[0], 18)}${on[1]}</div>${icons.map((i) => `<div class="pill">${I(i, 20)}</div>`).join('')}${extraTxt.map((t) => `<div class="pill txt">${t}</div>`).join('')}</div>`;
const seg = (items, on = 0) => `<div class="seg">${items.map((t, i) => `<div class="${i === on ? 'on' : ''}">${t}</div>`).join('')}</div>`;
const btn = (t, ic = '') => `<div class="btn">${ic ? I(ic, 20) : ''}${t}</div>`;
const btn2 = (t, ic = '') => `<div class="btn2">${ic ? I(ic, 18) : ''}${t}</div>`;
const field = (t, ic = '', ph = false, round = false) => `<div class="field ${round ? 'round' : ''}">${ic ? I(ic, 18) : ''}<span class="${ph ? 'ph' : ''}">${t}</span></div>`;
const chips = (on, list) => `<div class="chips">${list.map((t) => `<div class="chip ${t === on || (Array.isArray(on) && on.includes(t)) ? 'on' : ''}">${t}</div>`).join('')}</div>`;
const radio = (on, a, b = '') => `<div class="radio ${on ? 'on' : ''}"><div class="rb"></div><div><div class="a">${a}</div>${b ? `<div class="t-meta">${b}</div>` : ''}</div></div>`;
const swrow = (a, b, on = true) => `<div class="row"><div class="tx"><div class="a">${a}</div>${b ? `<div class="b">${b}</div>` : ''}</div><div class="sw ${on ? 'on' : ''}"><i></i></div></div>`;
const note = (t, tone = '', ic = 'circle-exclamation-point') => `<div class="note ${tone}">${I(ic, 16, 'style="flex:none;margin-top:1px"')}<span>${t}</span></div>`;
const dot = (t, tone = 'warn') => `<span class="dot ${tone}">${t}</span>`;
const tag = (t) => `<span class="tag">${t}</span>`;
const meta = (t) => `<span class="t-meta">${t}</span>`;
const val = (t) => `<span class="v">${t}</span>`;
const area = (t, filled = false) => `<div class="area ${filled ? 'filled' : ''}">${t}</div>`;
const tl = (items) =>
  `<div style="padding-top:12px">${items
    .map(([a, b, last], i) => `<div class="tl"><div class="rail"><i></i>${i < items.length - 1 ? '<b></b>' : ''}</div><div class="body"><div class="a">${a}</div><div class="b">${b}</div></div></div>`)
    .join('')}</div>`;
const av = (l, s = 36) => `<div class="avatar" style="width:${s}px;height:${s}px;border-radius:${s > 40 ? 16 : 10}px;font-size:${Math.round(s * 0.42)}px">${l}</div>`;
const meter = (pct, tone = '') => `<div class="meter ${tone}"><i style="width:${pct}%"></i></div>`;
const gap = (h = 12) => `<div style="height:${h}px"></div>`;

/* computador: trilho de ferramentas à esquerda */
const rail = (on, list = ['inicio', 'casos', 'busca', 'financeiro', 'confianca', 'parceiros', 'catalogo', 'ferramentas']) =>
  `<div class="dr"><div class="brand" style="margin-bottom:10px">${I('briefcase-business', 22)}</div>${list
    .map((k) => `<div class="it ${k === on ? 'on' : ''}">${I(TOOLS[k][0], 20)}<span>${TOOLS[k][1]}</span>${k === 'casos' ? '<span class="badge" style="top:2px;right:4px">6</span>' : ''}</div>`)
    .join('')}</div>`;
const dtop = (title, sub = '') =>
  `<div class="dtop"><div style="flex:1"><div class="t-title" style="font-size:20px;font-family:Outfit;font-weight:700">${title}</div>${sub ? `<div class="t-meta">${sub}</div>` : ''}</div><div style="width:360px">${field('Buscar pessoa, pedido, reserva, CNPJ…', 'search', true, true)}</div><span class="status">Disponível</span><div class="me">C</div></div>`;
