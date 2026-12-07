import {
  ArrowRightLeft,
  BedDouble,
  Calendars,
  Compass,
  GalleryVerticalEnd,
  LayoutGrid,
  Luggage,
  MapPinned,
  PersonCycling,
  Tickets,
  Utensils,
} from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { NAVIGATION, TAB_FILTERS } from '../../shared/constants/navigation';
import { FILTER_ICONS, NAV_TAB_ICONS } from './navigationIcons';

describe('ícones da navegação', () => {
  it('barra: bússola, ingressos e mala (2026-11-30)', () => {
    expect(NAVIGATION.map(({ tab }) => NAV_TAB_ICONS[tab])).toEqual([Compass, Tickets, Luggage]);
  });

  it('pílulas das abas na ordem escolhida pelo responsável (D43)', () => {
    expect(TAB_FILTERS.experiences.map(({ routeKey }) => FILTER_ICONS[routeKey])).toEqual([
      LayoutGrid,
      MapPinned,
      Calendars,
      GalleryVerticalEnd,
    ]);
    expect(TAB_FILTERS.services.map(({ routeKey }) => FILTER_ICONS[routeKey])).toEqual([
      LayoutGrid,
      BedDouble,
      Utensils,
      ArrowRightLeft,
      PersonCycling,
    ]);
  });
});
