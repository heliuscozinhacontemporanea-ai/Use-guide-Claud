import { beforeEach, describe, expect, it, vi } from 'vitest';

const request = vi.hoisted(() =>
  vi.fn(async (_path: string) => ({ entries: [], nextCursor: null }))
);
vi.mock('../../../shared/infrastructure/firebase/staffApiFetch', () => ({
  staffApiRequest: request,
}));

const { HttpAuditApi } = await import('./httpAuditApi');

describe('HttpAuditApi', () => {
  beforeEach(() => request.mockClear());

  it.each([
    [{ scope: 'own' }, '/audit?scope=own'],
    [{ scope: 'area', area: 'access' }, '/audit?scope=area&area=access'],
    [{ scope: 'all', cursor: 'c/2' }, '/audit?scope=all&cursor=c%2F2'],
  ] as const)('%o → %s', async (query, path) => {
    await new HttpAuditApi().list(query);
    expect(request).toHaveBeenCalledWith(path);
  });
});
