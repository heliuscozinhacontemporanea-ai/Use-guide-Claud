import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({
  user: null as { getIdToken: () => Promise<string> } | null,
  appCheck: async (): Promise<string> => 'app-check-token',
}));
vi.mock('./staffFirebaseAuth', () => ({ getStaffAuth: () => ({ currentUser: fake.user }) }));
vi.mock('./firebaseAppCheck', () => ({ getFirebaseAppCheckToken: () => fake.appCheck() }));

const { ConsoleApiError, jsonBody, staffApiRequest } = await import('./staffApiFetch');

const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const sentHeaders = () => new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
const rejectsWith = (promise: Promise<unknown>, code: string) =>
  expect(promise).rejects.toEqual(expect.objectContaining({ name: 'ConsoleApiError', code }));

describe('staffApiRequest', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    fake.user = { getIdToken: async () => 'id-token' };
    fake.appCheck = async () => 'app-check-token';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('chama /api/console com o token da equipe e o App Check, e devolve o data', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { data: { ok: true } }));
    await expect(staffApiRequest('/me')).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/console/me');
    expect(sentHeaders().get('Authorization')).toBe('Bearer id-token');
    expect(sentHeaders().get('X-Firebase-AppCheck')).toBe('app-check-token');
  });

  it('mantém o método, o corpo e os cabeçalhos de jsonBody', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { data: null }));
    await staffApiRequest('/me/declarations', jsonBody('POST', { usernames: ['ana'] }));
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"usernames":["ana"]}');
    expect(sentHeaders().get('Content-Type')).toBe('application/json');
  });

  it('sem conta aberta, vai sem Authorization', async () => {
    fake.user = null;
    fetchMock.mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHENTICATED' } }));
    await rejectsWith(staffApiRequest('/me'), 'UNAUTHENTICATED');
    expect(sentHeaders().has('Authorization')).toBe(false);
  });

  it('204 devolve undefined sem ler corpo', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(
      staffApiRequest('/me/sessions/revoke', { method: 'POST' })
    ).resolves.toBeUndefined();
  });

  it('erro com código do backend vira ConsoleApiError com o código', async () => {
    fetchMock.mockResolvedValueOnce(json(409, { error: { code: 'STAFF_ALREADY_EXISTS' } }));
    const error = await staffApiRequest('/invites/accept').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConsoleApiError);
    expect(error).toMatchObject({ code: 'STAFF_ALREADY_EXISTS' });
  });

  it('erro sem corpo legível vira INTERNAL_ERROR', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>502</html>', { status: 502 }));
    await rejectsWith(staffApiRequest('/me'), 'INTERNAL_ERROR');
  });

  it('sem rede vira NETWORK', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await rejectsWith(staffApiRequest('/me'), 'NETWORK');
  });

  it('renovar o token sem internet vira NETWORK, e não App Check', async () => {
    fake.user = {
      getIdToken: () =>
        Promise.reject(Object.assign(new Error(), { code: 'auth/network-request-failed' })),
    };
    await rejectsWith(staffApiRequest('/me'), 'NETWORK');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('token que não renova mais vira UNAUTHENTICATED', async () => {
    fake.user = {
      getIdToken: () =>
        Promise.reject(Object.assign(new Error(), { code: 'auth/user-token-expired' })),
    };
    await rejectsWith(staffApiRequest('/me'), 'UNAUTHENTICATED');
  });

  it('em produção, sem App Check, não chama a API: APP_CHECK_REQUIRED', async () => {
    vi.stubEnv('DEV', false);
    fake.appCheck = () => Promise.reject(new Error('sem App Check'));
    await rejectsWith(staffApiRequest('/me'), 'APP_CHECK_REQUIRED');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('no desenvolvimento local, sem App Check, chama sem o cabeçalho', async () => {
    vi.stubEnv('DEV', true);
    fake.appCheck = () => Promise.reject(new Error('sem App Check'));
    fetchMock.mockResolvedValueOnce(json(200, { data: 1 }));
    await expect(staffApiRequest('/roles')).resolves.toBe(1);
    expect(sentHeaders().has('X-Firebase-AppCheck')).toBe(false);
  });
});
