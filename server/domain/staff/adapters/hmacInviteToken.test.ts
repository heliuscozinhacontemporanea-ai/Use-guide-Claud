import { HmacInviteToken } from './hmacInviteToken';

describe('HmacInviteToken', () => {
  const previous = process.env.STAFF_INVITE_TOKEN_KEY;
  afterEach(() => {
    if (previous === undefined) delete process.env.STAFF_INVITE_TOKEN_KEY;
    else process.env.STAFF_INVITE_TOKEN_KEY = previous;
  });

  it('token de 256 bits em base64url; grava só o HMAC, que não contém o token', () => {
    process.env.STAFF_INVITE_TOKEN_KEY = 'k'.repeat(32);
    const tokens = new HmacInviteToken();
    const { token, tokenHash } = tokens.issue();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(tokenHash).not.toContain(token);
    expect(tokens.hash(token)).toBe(tokenHash);
    expect(tokens.issue().token).not.toBe(token);
  });

  it('outra chave, outro HMAC', () => {
    process.env.STAFF_INVITE_TOKEN_KEY = 'a'.repeat(32);
    const first = new HmacInviteToken().hash('mesmo-token');
    process.env.STAFF_INVITE_TOKEN_KEY = 'b'.repeat(32);
    expect(new HmacInviteToken().hash('mesmo-token')).not.toBe(first);
  });

  it('sem chave ou com chave curta: 503 na primeira chamada, nunca um valor padrão', () => {
    delete process.env.STAFF_INVITE_TOKEN_KEY;
    expect(() => new HmacInviteToken().issue()).toThrow(
      expect.objectContaining({ code: 'STAFF_UNAVAILABLE' })
    );
    process.env.STAFF_INVITE_TOKEN_KEY = 'curta';
    expect(() => new HmacInviteToken().hash('x')).toThrow(
      expect.objectContaining({ code: 'STAFF_UNAVAILABLE' })
    );
  });
});
