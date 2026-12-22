import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { i18n } from '../i18n';

const html = readFileSync('index.html', 'utf8');
const content = (attribute: string, key: string) =>
  new RegExp(`<meta ${attribute}="${key}" content="([^"]*)"`).exec(html)?.[1];

// O Hosting serve a home estática (AGENTS.md §12.7): sem este teste, ela ficaria com o texto antigo.
it('o index.html tem o mesmo título e a mesma descrição da rota da home', () => {
  const title = i18n.t('seo.routes.explore.title', { lng: 'pt-BR' });
  const description = i18n.t('seo.routes.explore.description', { lng: 'pt-BR' });
  expect(/<title>(.*)<\/title>/.exec(html)?.[1]).toBe(title);
  for (const [attribute, key] of [
    ['name', 'title'],
    ['property', 'og:title'],
    ['name', 'twitter:title'],
  ] as const) {
    expect(content(attribute, key)).toBe(title);
  }
  for (const [attribute, key] of [
    ['name', 'description'],
    ['property', 'og:description'],
    ['name', 'twitter:description'],
  ] as const) {
    expect(content(attribute, key)).toBe(description);
  }
});

it('a home se apresenta ao Google como o site Use Guide', () => {
  const schema = /<script id="schema-structured-data"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
  expect(JSON.parse(schema ?? '{}')).toMatchObject({ '@type': 'WebSite', name: 'Use Guide' });
});
