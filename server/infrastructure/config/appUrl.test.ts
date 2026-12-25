import { describe, expect, it } from 'vitest';
import { publicAppUrl } from './appUrl';

describe('endereço público do site', () => {
  it('aceita https nos dois ambientes, sem a barra do fim', () => {
    expect(publicAppUrl({ APP_URL: 'https://useguide.com.br/', NODE_ENV: 'production' })).toBe(
      'https://useguide.com.br'
    );
  });

  it('aceita o localhost só no desenvolvimento local', () => {
    expect(publicAppUrl({ APP_URL: 'http://localhost:3000' })).toBe('http://localhost:3000');
    expect(publicAppUrl({ APP_URL: 'http://localhost:3000', NODE_ENV: 'production' })).toBeNull();
  });

  it('recusa http fora do computador, texto solto e valor ausente', () => {
    expect(publicAppUrl({ APP_URL: 'http://useguide.com.br' })).toBeNull();
    expect(publicAppUrl({ APP_URL: 'useguide' })).toBeNull();
    expect(publicAppUrl({})).toBeNull();
  });
});
