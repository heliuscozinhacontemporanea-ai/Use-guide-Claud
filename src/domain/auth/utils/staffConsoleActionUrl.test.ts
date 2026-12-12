import { describe, expect, it } from 'vitest';
import { staffConsoleActionUrl } from './staffConsoleActionUrl';

const SEARCH = '?mode=resetPassword&oobCode=abc&apiKey=k&tenantId=equipe-x&lang=pt-BR';

describe('staffConsoleActionUrl', () => {
  it('link da equipe no site: repassa para o console com os mesmos parâmetros', () => {
    expect(
      staffConsoleActionUrl({ protocol: 'https:', hostname: 'useguide.com.br', search: SEARCH })
    ).toBe(`https://console.useguide.com.br/conta/acao${SEARCH}`);
  });

  it('em qualquer outro endereço (Cloud Run, prévia), o destino é sempre o console oficial', () => {
    expect(
      staffConsoleActionUrl({
        protocol: 'https:',
        hostname: 'use-guide-377157973786.us-east1.run.app',
        search: SEARCH,
      })
    ).toBe(`https://console.useguide.com.br/conta/acao${SEARCH}`);
  });

  it('no desenvolvimento local, o console na porta dele', () => {
    expect(
      staffConsoleActionUrl({ protocol: 'http:', hostname: 'localhost', search: SEARCH }, '3005')
    ).toBe(`http://localhost:3005/conta/acao${SEARCH}`);
  });

  it('sem locatário (comprador ou parceiro) ou com locatário vazio: fica no app', () => {
    const site = { protocol: 'https:', hostname: 'useguide.com.br' };
    expect(
      staffConsoleActionUrl({ ...site, search: '?mode=resetPassword&oobCode=abc' })
    ).toBeNull();
    expect(staffConsoleActionUrl({ ...site, search: '?mode=verifyEmail&tenantId=' })).toBeNull();
    expect(staffConsoleActionUrl({ ...site, search: '' })).toBeNull();
  });
});
