import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { RequestHandler } from 'express';

export const CONSOLE_DEV_PORT_DEFAULT = 3001;

/** Porta do console no desenvolvimento local (`CONSOLE_DEV_PORT`); `null` quando coincide com a do app. */
export function resolveConsoleDevPort(raw: string | undefined, appPort: number): number | null {
  const port = raw?.trim() ? Number(raw) : CONSOLE_DEV_PORT_DEFAULT;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`CONSOLE_DEV_PORT inválida: ${raw}`);
  }
  return port === appPort ? null : port;
}

/** Navegação de página (não arquivo, API nem módulo do Vite), que recebe o HTML do console. */
export function isConsolePageRequest(method: string, pathname: string, accept?: string): boolean {
  if (method !== 'GET' || !accept?.includes('text/html')) return false;
  if (/^\/(@|(api|internal|src|node_modules)(\/|$))/.test(pathname)) return false;
  return !path.posix.basename(pathname).includes('.');
}

/**
 * Desenvolvimento local: o mesmo servidor responde o console da equipe (D44) noutra porta, com o
 * `console.html` passado pelo Vite. Em produção o console é um site próprio do Hosting (fase 0c).
 */
export function consoleDevHtml(options: {
  port: number;
  transform: (url: string, html: string) => Promise<string>;
}): RequestHandler {
  const file = path.join(process.cwd(), 'console.html');
  return async (req, res, next) => {
    if (req.socket.localPort !== options.port) return next();
    if (!isConsolePageRequest(req.method, req.path, req.headers.accept)) return next();
    try {
      const html = await options.transform(req.originalUrl, await readFile(file, 'utf8'));
      res
        .status(200)
        .set('Content-Type', 'text/html; charset=utf-8')
        .set('Cache-Control', 'no-store')
        .send(withoutAppManifest(html));
    } catch (error) {
      next(error);
    }
  };
}

/** O Vite do app põe o manifesto do app instalável em todo HTML; o console não é instalável. */
export function withoutAppManifest(html: string): string {
  return html.replace(/<link[^>]*rel="manifest"[^>]*>\s*/g, '');
}
