import {
  ArrowRightLeft,
  BedDouble,
  Calendars,
  Compass,
  GalleryVerticalEnd,
  LayoutGrid,
  type LucideIcon,
  Luggage,
  MapPinned,
  PersonCycling,
  Tickets,
  Utensils,
} from 'lucide-react';
import type { FilterRouteKey, NavTab } from '../../shared/constants/navigation';

/** Ícones da barra inferior (D37, trocados em 2026-11-30). */
export const NAV_TAB_ICONS: Record<NavTab, LucideIcon> = {
  explore: Compass,
  experiences: Tickets,
  services: Luggage,
};

/** Ícones das pílulas de filtro das abas (D43); a primeira pílula de cada aba é a aba inteira. */
export const FILTER_ICONS: Record<FilterRouteKey, LucideIcon> = {
  experiences: LayoutGrid,
  tours: MapPinned,
  events: Calendars,
  attractions: GalleryVerticalEnd,
  services: LayoutGrid,
  stays: BedDouble,
  restaurants: Utensils,
  transfers: ArrowRightLeft,
  rentals: PersonCycling,
};
