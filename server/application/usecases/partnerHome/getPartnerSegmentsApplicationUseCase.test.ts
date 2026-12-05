import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ items: vi.fn(), events: vi.fn() }));
vi.mock('../../../domain/guide', () => ({ listOwnerGuideItemsUseCase: m.items }));
vi.mock('../../../domain/events', () => ({ listOwnerEventListingsUseCase: m.events }));

import { getPartnerSegmentsApplicationUseCase } from './getPartnerSegmentsApplicationUseCase';

describe('getPartnerSegmentsApplicationUseCase (D40)', () => {
  beforeEach(() => {
    m.items.mockReset();
    m.events.mockReset();
  });

  it('segmentos do que o dono cadastrou, na ordem do painel, lendo só os dele', async () => {
    m.items.mockResolvedValue([{ category: 'rental' }, { category: 'tour' }, { category: 'tour' }]);
    m.events.mockResolvedValue([{ id: 'ev' }]);
    expect(await getPartnerSegmentsApplicationUseCase('dono')).toEqual([
      'tours',
      'rentals',
      'events',
    ]);
    expect(m.items).toHaveBeenCalledWith('dono');
    expect(m.events).toHaveBeenCalledWith('dono');
  });

  it('sem cadastro, nenhum segmento (o painel mostra todas as abas)', async () => {
    m.items.mockResolvedValue([]);
    m.events.mockResolvedValue([]);
    expect(await getPartnerSegmentsApplicationUseCase('novo')).toEqual([]);
  });
});
