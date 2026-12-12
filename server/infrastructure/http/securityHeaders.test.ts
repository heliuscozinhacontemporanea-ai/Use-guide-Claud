import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import helmet from 'helmet';
import { describe, expect, it } from 'vitest';
import { PRODUCTION_HELMET_OPTIONS } from './securityHeaders';

interface HostingHeaderRule {
  source?: string;
  regex?: string;
  headers: { key: string; value: string }[];
}

function helmetHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const res = {
    setHeader: (key: string, value: string) => {
      headers[key.toLowerCase()] = String(value);
    },
    removeHeader: (key: string) => {
      delete headers[key.toLowerCase()];
    },
  };
  helmet(PRODUCTION_HELMET_OPTIONS)(
    {} as IncomingMessage,
    res as unknown as ServerResponse,
    () => undefined
  );
  return headers;
}

function homeRule(): HostingHeaderRule {
  const config = JSON.parse(readFileSync(join(process.cwd(), 'firebase.json'), 'utf8')) as {
    hosting: { target: string; headers: HostingHeaderRule[] }[];
  };
  const app = config.hosting.find((site) => site.target === 'app');
  const rule = app?.headers.find((entry) => entry.regex === '^/(index\\.html)?$');
  if (!rule) throw new Error('firebase.json sem os cabeçalhos da home');
  return rule;
}

describe('cabeçalhos de segurança (AGENTS.md §7.4 e §7.9)', () => {
  it('a home estática do Hosting manda os mesmos cabeçalhos que o servidor', () => {
    const home = Object.fromEntries(
      homeRule().headers.map(({ key, value }) => [key.toLowerCase(), value])
    );
    expect(home).toEqual(helmetHeaders());
  });

  it('a regra da home vale só para "/" e "/index.html"', () => {
    const pattern = new RegExp(homeRule().regex ?? '');
    expect(['/', '/index.html'].every((path) => pattern.test(path))).toBe(true);
    expect(
      ['/eventos', '/assets/a.js', '/index.htm', '/x/'].some((path) => pattern.test(path))
    ).toBe(false);
  });

  it('HSTS de 2 anos com subdomínios, CSP e proteção contra moldura em outro site', () => {
    const headers = helmetHeaders();
    expect(headers['strict-transport-security']).toBe('max-age=63072000; includeSubDomains');
    expect(headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'self'");
    expect(headers['content-security-policy']).toContain('https://js.stripe.com');
    // Login do Google em janela continua funcionando.
    expect(headers['cross-origin-opener-policy']).toBe('same-origin-allow-popups');
  });
});
