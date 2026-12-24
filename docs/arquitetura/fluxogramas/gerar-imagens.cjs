const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const lib = process.argv[2];
  if (!lib) throw new Error('Informe o caminho do mermaid.min.js.');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  await page.setContent('<style>body{margin:0;background:#fff;font-family:Arial,sans-serif}#w{display:inline-block;padding:28px}h1{font-size:22px;margin:0 0 18px;color:#0f172a}</style><div id="w"></div>');
  await page.addScriptTag({ path: lib });
  for (const file of readdirSync(__dirname).filter((name) => /^\d\d-.*\.md$/.test(name))) {
    const text = readFileSync(join(__dirname, file), 'utf8');
    const title = text.match(/^# (.+)$/m)[1];
    const code = text.match(/```mermaid\n([\s\S]+?)```/)[1];
    await page.evaluate(async ([title, code, id]) => {
      window.mermaid.initialize({ startOnLoad: false, theme: 'base', themeVariables: { fontFamily: 'Arial, sans-serif', fontSize: '15px', lineColor: '#64748b', edgeLabelBackground: '#ffffff' }, flowchart: { useMaxWidth: false, wrappingWidth: 320, nodeSpacing: 34, rankSpacing: 38 } });
      const { svg } = await window.mermaid.render(id, code);
      const wrap = document.getElementById('w');
      wrap.innerHTML = '<h1></h1>' + svg;
      wrap.querySelector('h1').textContent = title;
    }, [title, code, 'f' + file.slice(0, 2)]);
    await page.locator('#w').screenshot({ path: join(__dirname, 'imagens', file.replace('.md', '.png')) });
    console.log('ok', file);
  }
  await browser.close();
})();
