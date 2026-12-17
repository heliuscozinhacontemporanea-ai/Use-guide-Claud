import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONSOLE_VERSION_FILE } from '../../../src/console/version/consoleVersionFile';

interface HostingHeaderRule {
  source?: string;
  regex?: string;
  headers: { key: string; value: string }[];
}

interface HostingSite {
  target: string;
  public: string;
  predeploy?: string[];
  headers: HostingHeaderRule[];
  rewrites: { source: string; destination?: string; run?: { serviceId: string; region: string } }[];
}

function site(target: string): HostingSite {
  const config = JSON.parse(readFileSync(join(process.cwd(), 'firebase.json'), 'utf8')) as {
    hosting: HostingSite[];
  };
  const found = config.hosting.find((entry) => entry.target === target);
  if (!found) throw new Error(`firebase.json sem o site ${target}`);
  return found;
}

function headersOf(rule: HostingHeaderRule | undefined): Record<string, string> {
  return Object.fromEntries(
    (rule?.headers ?? []).map(({ key, value }) => [key.toLowerCase(), value])
  );
}

const consoleSite = site('console');
const allPaths = headersOf(consoleSite.headers.find((rule) => rule.source === '**'));
const htmlRule = consoleSite.headers.find((rule) => rule.regex);

function directive(name: string): string[] {
  const found = (allPaths['content-security-policy'] ?? '')
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .find(([key]) => key === name);
  return found?.slice(1) ?? [];
}

/** Hashes CSP dos scripts escritos dentro do console.html (o Vite os copia sem mudar para o dist-console). */
function inlineScriptHashes(): string[] {
  const html = readFileSync(join(process.cwd(), 'console.html'), 'utf8');
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    ([, body = '']) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`
  );
}

describe('site do console no Hosting (D44, AGENTS.md §7.9)', () => {
  it('publica o dist-console, sem refazer o build (o predeploy do app já faz os dois)', () => {
    expect(consoleSite.public).toBe('dist-console');
    expect(consoleSite.predeploy).toBeUndefined();
  });

  it('a API vai para o mesmo Cloud Run do app e todo o resto abre o console.html', () => {
    expect(consoleSite.rewrites).toEqual([
      { source: '/api/**', run: { serviceId: 'use-guide', region: 'us-east1' } },
      { source: '**', destination: '/console.html' },
    ]);
  });

  it('o arquivo da versão (D47) fica fora do cache de um ano dos arquivos com nome de versão', () => {
    const file = `/${CONSOLE_VERSION_FILE}`;
    const longCache = consoleSite.headers.filter((rule) => rule.source === '/assets/**');
    expect(longCache).toHaveLength(1);
    expect(file.startsWith('/assets/')).toBe(false);
    // Nem o HTML (`no-cache`): o console lê o arquivo com `no-store` e um `t` novo a cada vez.
    expect(new RegExp(htmlRule?.regex ?? '$^').test(file)).toBe(false);
  });

  it('roda só os scripts do próprio console.html, sem unsafe-inline nem eval', () => {
    const scripts = directive('script-src');
    const hashes = inlineScriptHashes();
    expect(hashes).toHaveLength(2);
    for (const hash of hashes) expect(scripts).toContain(hash);
    expect(scripts.filter((source) => source.startsWith("'sha256-"))).toHaveLength(hashes.length);
    expect(scripts).not.toContain("'unsafe-inline'");
    expect(scripts.join(' ')).not.toMatch(/eval/);
    expect(directive('script-src-attr')).toEqual(["'none'"]);
    expect(directive('object-src')).toEqual(["'none'"]);
  });

  it('não abre origens de pagamento, mapas, clima ou analytics, nem curingas', () => {
    const csp = allPaths['content-security-policy'];
    for (const origin of [
      'stripe',
      'open-meteo',
      'googletagmanager',
      'analytics',
      'firebaseapp.com',
      'wss:',
    ]) {
      expect(csp).not.toContain(origin);
    }
    expect(csp).not.toMatch(/\*/);
    expect(directive('connect-src')).toEqual([
      "'self'",
      'https://identitytoolkit.googleapis.com',
      'https://securetoken.googleapis.com',
      'https://content-firebaseappcheck.googleapis.com',
      'https://www.google.com/recaptcha/',
      'https://www.gstatic.com/recaptcha/',
      'https://www.recaptcha.net/recaptcha/',
    ]);
  });

  it('nunca abre dentro de outro site, fora dos buscadores e sem mandar o endereço adiante', () => {
    expect(directive('frame-ancestors')).toEqual(["'none'"]);
    expect(allPaths['x-frame-options']).toBe('DENY');
    expect(allPaths['x-robots-tag']).toBe('noindex, nofollow');
    expect(allPaths['referrer-policy']).toBe('no-referrer');
    expect(allPaths['cross-origin-opener-policy']).toBe('same-origin');
    expect(allPaths['x-content-type-options']).toBe('nosniff');
  });

  it('HSTS igual ao do app', () => {
    const appHome = headersOf(
      site('app').headers.find((rule) => rule.regex === '^/(index\\.html)?$')
    );
    expect(allPaths['strict-transport-security']).toBe(appHome['strict-transport-security']);
  });

  it('o HTML é sempre revalidado; arquivos com hash e respostas da API ficam de fora', () => {
    expect(headersOf(htmlRule)['cache-control']).toBe('no-cache');
    const pattern = new RegExp(htmlRule?.regex ?? '');
    const html = [
      '/',
      '/entrar',
      '/conta/acao',
      '/primeiro-acesso',
      '/antes-de-comecar',
      '/convite',
      '/console.html',
      '/api',
      '/assets',
    ];
    for (const path of html) expect(pattern.test(path), path).toBe(true);
    for (const path of ['/assets/index-abc.js', '/favicon.svg', '/api/', '/api/staff/session']) {
      expect(pattern.test(path), path).toBe(false);
    }
    const assets = headersOf(consoleSite.headers.find((rule) => rule.source === '/assets/**'));
    expect(assets['cache-control']).toBe('public, max-age=31536000, immutable');
  });
});
