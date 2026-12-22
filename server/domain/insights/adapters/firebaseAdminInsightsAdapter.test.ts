import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../../../infrastructure/firebase/adminClient', () => {
  const query = { where: () => query, get: m.get };
  return { adminDb: { collection: () => query } };
});

import { FirebaseAdminInsightsAdapter } from './firebaseAdminInsightsAdapter';

const TODAY = new Date('2026-12-03T15:00:00Z');
const day = (data: Record<string, unknown>) => ({ data: () => data });

describe('FirebaseAdminInsightsAdapter.getItemStats', () => {
  beforeEach(() => vi.clearAllMocks());

  it('devolve os 7 dias em AAAA-MM-DD, com zero nos dias sem visita', async () => {
    m.get.mockResolvedValue({
      docs: [
        day({ day: '2026-12-03', viewsSignedIn: 2, viewsAnonymous: 3, share: 1 }),
        day({ day: '2026-12-01', viewsAnonymous: 4 }),
      ],
    });

    const stats = await new FirebaseAdminInsightsAdapter().getItemStats('it-1', 'items', TODAY);

    expect(stats.history).toEqual([
      { date: '2026-11-27', views: 0 },
      { date: '2026-11-28', views: 0 },
      { date: '2026-11-29', views: 0 },
      { date: '2026-11-30', views: 0 },
      { date: '2026-12-01', views: 4 },
      { date: '2026-12-02', views: 0 },
      { date: '2026-12-03', views: 5 },
    ]);
    expect(stats).toMatchObject({ views: 9, share: 1 });
  });
});
