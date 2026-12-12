import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import {
  consoleDevHtml,
  isConsolePageRequest,
  resolveConsoleDevPort,
  withoutAppManifest,
} from './consoleDevHtml';

describe('resolveConsoleDevPort', () => {
  it('3001 por padrão; nenhuma quando coincide com a do app', () => {
    expect(resolveConsoleDevPort(undefined, 3000)).toBe(3001);
    expect(resolveConsoleDevPort(' ', 3000)).toBe(3001);
    expect(resolveConsoleDevPort('4001', 3000)).toBe(4001);
    expect(resolveConsoleDevPort('3000', 3000)).toBeNull();
  });

  it('recusa porta inválida', () => {
    expect(() => resolveConsoleDevPort('abc', 3000)).toThrow('CONSOLE_DEV_PORT');
    expect(() => resolveConsoleDevPort('70000', 3000)).toThrow('CONSOLE_DEV_PORT');
  });
});

describe('isConsolePageRequest', () => {
  const html = 'text/html,application/xhtml+xml';
  it.each(['/', '/entrar', '/equipe/pessoas/abc', '/convite'])('página %s', (pathname) => {
    expect(isConsolePageRequest('GET', pathname, html)).toBe(true);
  });

  it.each([
    ['GET', '/api/console/me', html],
    ['GET', '/internal/jobs', html],
    ['GET', '/src/console/main.tsx', html],
    ['GET', '/@vite/client', html],
    ['GET', '/favicon.svg', html],
    ['GET', '/equipe', 'application/json'],
    ['POST', '/entrar', html],
  ])('%s %s não é página', (method, pathname, accept) => {
    expect(isConsolePageRequest(method, pathname, accept)).toBe(false);
  });
});

describe('consoleDevHtml', () => {
  function call(localPort: number, path = '/equipe') {
    const transform = vi.fn(async (_url: string, html: string) =>
      html.replace('</head>', '<link rel="manifest" href="/manifest.webmanifest"></head>')
    );
    const send = vi.fn();
    const res = { status: vi.fn(), set: vi.fn(), send } as unknown as Response;
    vi.mocked(res.status).mockReturnValue(res);
    vi.mocked(res.set).mockReturnValue(res);
    const next = vi.fn();
    const req = {
      method: 'GET',
      path,
      originalUrl: path,
      headers: { accept: 'text/html' },
      socket: { localPort },
    } as unknown as Request;
    return { run: () => consoleDevHtml({ port: 3001, transform })(req, res, next), send, next };
  }

  it('na porta do console, entrega o console.html sem o manifesto do app', async () => {
    const { run, send, next } = call(3001);
    await run();
    expect(next).not.toHaveBeenCalled();
    const html = String(send.mock.calls[0]?.[0]);
    expect(html).toContain('/src/console/main.tsx');
    expect(html).not.toContain('rel="manifest"');
  });

  it('na porta do app, deixa passar', async () => {
    const { run, send, next } = call(3000);
    await run();
    expect(next).toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});

describe('withoutAppManifest', () => {
  it('tira só o link do manifesto', () => {
    expect(
      withoutAppManifest('<head><link rel="manifest" href="/m"/>\n<title>x</title></head>')
    ).toBe('<head><title>x</title></head>');
  });
});
