import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const settings = vi.fn();
const collection = vi.fn();
const getFirestore = vi.fn(() => ({ settings, collection }));

vi.mock('firebase-admin/app', () => ({
  applicationDefault: vi.fn(),
  getApps: () => [{}],
  initializeApp: vi.fn(),
}));
vi.mock('firebase-admin/firestore', () => ({ getFirestore }));

describe('conexão do Admin SDK com o Firestore', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubEnv('FIRESTORE_DATABASE_ID', 'teste');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('não abre conexão na importação (AGENTS.md §2.2.4)', async () => {
    await import('./adminClient');
    expect(getFirestore).not.toHaveBeenCalled();
  });

  it('aceita campo opcional em branco, uma vez e antes do primeiro uso', async () => {
    const { adminDb } = await import('./adminClient');
    adminDb.collection('ticketTypes');
    adminDb.collection('ticketTypes');
    expect(settings).toHaveBeenCalledTimes(1);
    expect(settings).toHaveBeenCalledWith({ ignoreUndefinedProperties: true });
    expect(settings.mock.invocationCallOrder[0]).toBeLessThan(
      collection.mock.invocationCallOrder[0] as number
    );
  });
});
