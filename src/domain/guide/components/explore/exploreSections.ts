import type { RouteKey } from '../../../../shared/i18n/localizedRoutes';
import type { GuideItem } from '../../types/guide';

export interface ExploreSectionConfig {
  category: GuideItem['category'];
  titleKey: string;
  route: RouteKey;
  /** Gênero do "Ver todos" em português: hospedagens, atrações e dicas pedem "Ver todas". */
  seeAllGender?: 'female';
}

/** Carrosséis da vitrine padrão da Explorar (v1, D37), cada um com "Ver todos" na pílula da categoria. */
export const EXPLORE_SECTIONS: readonly ExploreSectionConfig[] = [
  { category: 'event', titleKey: 'explore.sections.events', route: 'events' },
  { category: 'tour', titleKey: 'explore.sections.tours', route: 'tours' },
  { category: 'restaurant', titleKey: 'explore.sections.restaurants', route: 'restaurants' },
  { category: 'hotel', titleKey: 'explore.sections.stays', route: 'stays', seeAllGender: 'female' },
  {
    category: 'sight',
    titleKey: 'explore.sections.attractions',
    route: 'attractions',
    seeAllGender: 'female',
  },
  { category: 'transfer', titleKey: 'explore.sections.transfers', route: 'transfers' },
  { category: 'rental', titleKey: 'explore.sections.rentals', route: 'rentals' },
  { category: 'tips', titleKey: 'explore.sections.tips', route: 'guide', seeAllGender: 'female' },
];
