import { describe, expect, it } from 'vitest';
import {
  clientIp,
  currentRequestOrigin,
  runWithRequestOrigin,
  setRequestSession,
} from './requestOrigin';

describe('requestOrigin', () => {
  it('guarda IP e aparelho da requisição e recebe a sessão depois do login', async () => {
    expect(currentRequestOrigin()).toBeUndefined();
    await runWithRequestOrigin({ ip: '201.17.4.9', device: 'Chrome · macOS' }, async () => {
      await Promise.resolve();
      setRequestSession('a1b2c3d4e5f60718');
      expect(currentRequestOrigin()).toEqual({
        ip: '201.17.4.9',
        device: 'Chrome · macOS',
        session: 'a1b2c3d4e5f60718',
      });
    });
    expect(currentRequestOrigin()).toBeUndefined();
  });

  it('fora de uma requisição, gravar a sessão não faz nada', () => {
    expect(() => setRequestSession('x')).not.toThrow();
    expect(currentRequestOrigin()).toBeUndefined();
  });

  it('normaliza o IP: IPv4 mapeado em IPv6 vira IPv4; vazio vira null', () => {
    expect(clientIp('::ffff:201.17.4.9')).toBe('201.17.4.9');
    expect(clientIp('2804:14c:5b80:8a4d::1')).toBe('2804:14c:5b80:8a4d::1');
    expect(clientIp(undefined)).toBeNull();
    expect(clientIp('')).toBeNull();
    expect(clientIp('não é ip')).toBeNull();
  });
});
