import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  activePlans: vi.fn(),
  items: vi.fn(),
  events: vi.fn(),
  save: vi.fn(),
}));

vi.mock('../../../domain/partners', () => ({ listActivePlanItemIdsUseCase: m.activePlans }));
vi.mock('../../../domain/events', () => ({ listPublicEventListingsUseCase: m.events }));
vi.mock('../../../domain/guide', async () => {
  const types = await import('../../../domain/guide/types/featuredListing');
  return {
    FEATURED_LISTS: types.FEATURED_LISTS,
    listPublicGuideItemsUseCase: m.items,
    saveFeaturedListingsUseCase: m.save,
  };
});

import type { FeaturedListingsProjection } from '../../../domain/guide/types/featuredListing';
import { refreshFeaturedListingsApplicationUseCase } from './refreshFeaturedListingsApplicationUseCase';

const NOW = new Date('2026-11-29T12:00:00Z');

function saved(list: string): FeaturedListingsProjection {
  const projections = (m.save.mock.calls.at(-1)?.[0] ?? []) as FeaturedListingsProjection[];
  const projection = projections.find((candidate) => candidate.list === list);
  if (!projection) throw new Error(`lista ${list} não gravada`);
  return projection;
}

describe('refreshFeaturedListingsApplicationUseCase (D11, sorteio a cada visita)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    m.activePlans.mockResolvedValue(['h4', 'h1', 'h2', 'h3', 'r1', 'tip1']);
    m.items.mockResolvedValue([
      { id: 'h1', category: 'hotel' },
      { id: 'h2', category: 'hotel' },
      { id: 'h3', category: 'hotel' },
      { id: 'h4', category: 'hotel' },
      { id: 'h5', category: 'hotel' },
      { id: 'r1', category: 'restaurant' },
      { id: 'tip1', category: 'tips' },
    ]);
    m.events.mockResolvedValue([
      { id: 'ev1', isActive: true, establishmentId: 'r1' },
      { id: 'ev2', isActive: true, establishmentId: 'h5' },
      { id: 'ev3', isActive: false, establishmentId: 'h1' },
      { id: 'ev4', isActive: true },
    ]);
  });

  it('grava todos os assinantes de cada lista, em ordem fixa, com o número de vagas', async () => {
    await expect(refreshFeaturedListingsApplicationUseCase(NOW)).resolves.toEqual({ eligible: 6 });
    const projections = m.save.mock.calls[0]?.[0] as FeaturedListingsProjection[];
    expect(projections.map((projection) => projection.list).sort()).toEqual(
      ['events', 'hotel', 'rental', 'restaurant', 'sight', 'tour', 'transfer'].sort()
    );
    // Sem limite de 3: os 4 hotéis com plano entram; o h5 (sem plano) e a dica não.
    expect(saved('hotel')).toEqual({
      list: 'hotel',
      listingIds: ['h1', 'h2', 'h3', 'h4'],
      slots: 3,
      updatedAt: NOW.toISOString(),
    });
    expect(saved('restaurant').listingIds).toEqual(['r1']);
    // Evento concorre pelo plano do estabelecimento; inativo ou sem estabelecimento, não.
    expect(saved('events').listingIds).toEqual(['ev1']);
    expect(saved('tour').listingIds).toEqual([]);
  });

  it('FEATURED_SLOTS_PER_LIST muda as vagas por tela, não quem entra na lista', async () => {
    vi.stubEnv('FEATURED_SLOTS_PER_LIST', '1');
    await refreshFeaturedListingsApplicationUseCase(NOW);
    expect(saved('hotel').slots).toBe(1);
    expect(saved('hotel').listingIds).toHaveLength(4);
  });
});
