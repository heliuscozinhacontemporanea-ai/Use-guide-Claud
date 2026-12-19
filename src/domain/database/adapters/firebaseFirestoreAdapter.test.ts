import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FirebaseFirestoreAdapter } from './firebaseFirestoreAdapter';

const fs = vi.hoisted(() => ({
  getDoc: vi.fn(),
  getDocFromCache: vi.fn(),
  getDocs: vi.fn(),
  getDocsFromCache: vi.fn(),
  where: vi.fn((...args: unknown[]) => ({ where: args })),
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => 'collectionRef'),
  doc: vi.fn(() => 'docRef'),
  query: vi.fn(() => 'queryRef'),
  limit: vi.fn(),
  orderBy: vi.fn(),
  startAfter: vi.fn(),
  onSnapshot: vi.fn(),
  serverTimestamp: vi.fn(),
  where: fs.where,
  getDoc: fs.getDoc,
  getDocFromCache: fs.getDocFromCache,
  getDocs: fs.getDocs,
  getDocsFromCache: fs.getDocsFromCache,
}));
vi.mock('../../../shared/infrastructure/firebase/firebaseFirestore', () => ({
  getFirestoreDb: () => 'db',
}));
vi.mock('../../../shared/infrastructure/firebase/firebaseAuth', () => ({
  getFirebaseAuth: () => ({ currentUser: { uid: 'user-1', isAnonymous: false } }),
}));

const snapshot = (id: string, data: Record<string, unknown>) => ({
  exists: () => true,
  id,
  data: () => data,
});
const offline = new Error('Failed to get document because the client is offline.');

describe('FirebaseFirestoreAdapter', () => {
  const adapter = new FirebaseFirestoreAdapter();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('devolve o documento com o id', async () => {
    fs.getDoc.mockResolvedValueOnce(snapshot('a1', { name: 'Mar Aberto' }));
    await expect(adapter.getDocument('guideItems', 'a1')).resolves.toEqual({
      id: 'a1',
      name: 'Mar Aberto',
    });
  });

  it('sem internet, lê o documento do cache', async () => {
    fs.getDoc.mockRejectedValueOnce(offline);
    fs.getDocFromCache.mockResolvedValueOnce(snapshot('a1', { name: 'do cache' }));
    await expect(adapter.getDocument('guideItems', 'a1')).resolves.toEqual({
      id: 'a1',
      name: 'do cache',
    });
  });

  it('outros erros saem com a operação e o caminho', async () => {
    fs.getDoc.mockRejectedValueOnce(new Error('permission-denied'));
    const error = await adapter.getDocument('guideItems', 'a1').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(JSON.parse((error as Error).message)).toMatchObject({
      error: 'permission-denied',
      operationType: 'get',
      path: 'guideItems/a1',
      authInfo: { userId: 'user-1', isAnonymous: false },
    });
    expect(fs.getDocFromCache).not.toHaveBeenCalled();
  });

  it('sem internet, a consulta lê do cache e repassa o filtro sem conversão', async () => {
    fs.getDocs.mockRejectedValueOnce(offline);
    fs.getDocsFromCache.mockResolvedValueOnce({ docs: [snapshot('e1', { title: 'Forró' })] });
    const items = await adapter.queryDocuments('events', [
      { field: 'status', op: 'array-contains', value: 'published' },
    ]);
    expect(items).toEqual([{ id: 'e1', title: 'Forró' }]);
    expect(fs.where).toHaveBeenCalledWith('status', 'array-contains', 'published');
  });
});
