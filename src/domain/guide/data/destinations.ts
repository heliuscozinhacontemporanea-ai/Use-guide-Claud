import barrinhaPhoto from '../../../assets/destinations/dest-barrinha-de-baixo.webp';
import jericoacoaraPhoto from '../../../assets/destinations/dest-jericoacoara.webp';
import preaPhoto from '../../../assets/destinations/dest-prea.webp';
import type { GuideItem } from '../types/guide';

export interface Destination {
  slug: string;
  /** Nome do lugar: não se traduz (AGENTS.md §12.3). */
  name: string;
  /** Chave dos textos em `explore.destinations`. */
  textKey: 'jericoacoara' | 'prea' | 'barrinha';
  /**
   * Valores de `location` dos anúncios que ficam neste destino: o nome da região do cadastro
   * (`REGIONS`) e o id curto que o app também lê (`LOCATIONS`).
   */
  regions: readonly string[];
  /** Foto padrão (Wikimedia Commons, crédito em Sobre › Licenças); o admin pode trocar. */
  photo: string;
}

/**
 * Destinos com curadoria do Use Guide (D37 item 5), na ordem da vitrine. Igual a
 * server/shared/kernel/destinations.ts (teste de paridade).
 */
export const DESTINATIONS: readonly Destination[] = [
  {
    slug: 'jericoacoara',
    name: 'Jericoacoara',
    textKey: 'jericoacoara',
    regions: ['Jericoacoara', 'jeri'],
    photo: jericoacoaraPhoto,
  },
  {
    slug: 'prea',
    name: 'Preá',
    textKey: 'prea',
    regions: ['Praia do Preá', 'prea'],
    photo: preaPhoto,
  },
  {
    slug: 'barrinha-de-baixo',
    name: 'Barrinha de Baixo',
    textKey: 'barrinha',
    regions: ['Barrinha de Baixo', 'barrinha'],
    photo: barrinhaPhoto,
  },
];

export function destinationBySlug(slug: string | null | undefined): Destination | null {
  return DESTINATIONS.find((destination) => destination.slug === slug) ?? null;
}

const normalizeRegion = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

/** O anúncio fica no destino quando a região do cadastro é uma das dele (sem acento nem caixa). */
export function isInDestination(item: GuideItem, destination: Destination): boolean {
  const region = normalizeRegion(item.location ?? '');
  return destination.regions.some((candidate) => normalizeRegion(candidate) === region);
}
