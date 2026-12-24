const { chromium } = require('playwright');
const path = require('path');
const [, , out, scale = '1'] = process.argv;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 2600, height: 1200 }, deviceScaleFactor: Number(scale) });
  p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  await p.goto('file://' + path.join(__dirname, 'mock-telas.html'));
  await p.evaluate(() => document.fonts.ready);
  const over = await p.evaluate(() => [...document.querySelectorAll('.shot')].flatMap((s) => {
    const ph = s.querySelector('.phone').getBoundingClientRect(); const bt = s.querySelector('.bottom');
    const lim = bt ? bt.getBoundingClientRect().top + 8 : ph.bottom - 10; const pad = s.querySelector('.pad, .mail .ft');
    const out = []; const last = s.querySelector('.mail') ? s.querySelector('.ft') : pad;
    if (last && last.getBoundingClientRect().bottom > lim) out.push(s.id + ' conteúdo passa do rodapé em ' + Math.round(last.getBoundingClientRect().bottom - lim));
    for (const e of s.querySelectorAll('.phone *')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > ph.right + 1 || r.left < ph.left - 1) && !e.closest('svg')) { out.push(s.id + ' sai da tela: ' + e.className); break; } if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === 'ellipsis') out.push(s.id + ' corta: ' + e.textContent.slice(0, 50)); }
    return out; }));
  console.log(over.join('\n') || 'sem sobras');
  for (const s of await p.$$('.shot')) await s.screenshot({ path: path.join(out, (await s.getAttribute('id')) + '.png') });
  await b.close();
})();
