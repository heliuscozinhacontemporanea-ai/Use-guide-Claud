import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ get: vi.fn(), where: vi.fn(), sum: vi.fn() }));
vi.mock('../../../infrastructure/firebase/adminClient', () => {
  const query = {
    where: (...args: unknown[]) => {
      m.where(...args);
      return query;
    },
    get: m.get,
    aggregate: ({ total }: { total: unknown }) => ({
      get: async () => ({ data: () => ({ total: m.sum(total) }) }),
    }),
  };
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

describe('FirebaseAdminInsightsAdapter.sumPurchaseSteps (D57)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('soma cada etapa numa consulta própria, do primeiro dia em diante', async () => {
    m.sum
      .mockReturnValueOnce(12)
      .mockReturnValueOnce(9)
      .mockReturnValueOnce(7)
      .mockReturnValueOnce(5);
    await expect(
      new FirebaseAdminInsightsAdapter().sumPurchaseSteps('events', '2026-11-27')
    ).resolves.toEqual({ chosen: 12, reserved: 9, paymentOpened: 7, paid: 5 });
    expect(m.sum).toHaveBeenCalledTimes(4);
    expect(m.where).toHaveBeenCalledWith('itemCollection', '==', 'events');
    expect(m.where).toHaveBeenCalledWith('day', '>=', '2026-11-27');
  });
});
