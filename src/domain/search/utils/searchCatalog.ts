import {
  DESTINATIONS,
  type Destination,
  type GuideItem,
  isInDestination,
  isListingSealVisible,
} from '../../guide';

/** Sem acento, sem caixa e sem espaço nas pontas: "Preá" e "prea" são a mesma busca. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Destinos com curadoria cujo nome tem o que foi digitado (d23): tocar abre a página do destino. */
export function matchDestinations(query: string): Destination[] {
  const q = normalizeSearchText(query);
  if (!q) return [];
  return DESTINATIONS.filter((destination) => normalizeSearchText(destination.name).includes(q));
}

/** Quanto o anúncio combina com a busca: nome primeiro, depois etiquetas e descrição; 0 é fora. */
function matchScore(item: GuideItem, q: string): number {
  const name = normalizeSearchText(item.name ?? '');
  if (name.startsWith(q)) return 4;
  if (name.split(/\s+/).some((word) => word.startsWith(q))) return 3;
  if (name.includes(q)) return 2;
  if ((item.tags ?? []).some((tag) => normalizeSearchText(tag).includes(q))) return 1;
  if (normalizeSearchText(item.description ?? '').includes(q)) return 1;
  return 0;
}

/**
 * Anúncios e eventos que combinam com a busca, no destino escolhido ("Todos os destinos" é `null`).
 * Ordem: o quanto combina, o selo de verificado, a nota e o nome.
 */
export function searchListings(
  listings: readonly GuideItem[],
  query: string,
  destination: Destination | null
): GuideItem[] {
  const q = normalizeSearchText(query);
  if (!q) return [];
  const now = new Date();
  return listings
    .filter((item) => !destination || isInDestination(item, destination))
    .map((item) => ({ item, score: matchScore(item, q), sealed: isListingSealVisible(item, now) }))
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.sealed) - Number(a.sealed) ||
        (b.item.rating ?? 0) - (a.item.rating ?? 0) ||
        a.item.name.localeCompare(b.item.name)
    )
    .map(({ item }) => item);
}

/**
 * Sugestões da busca vazia: as etiquetas mais usadas no catálogo, na grafia em que foram cadastradas.
 * Sem etiquetas, nenhuma sugestão (a seção some).
 */
export function suggestionTerms(listings: readonly GuideItem[], limit = 6): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const item of listings) {
    for (const tag of item.tags ?? []) {
      const label = tag.trim();
      const key = normalizeSearchText(label);
      if (key.length < 2) continue;
      const current = counts.get(key);
      counts.set(key, { label: current?.label ?? label, count: (current?.count ?? 0) + 1 });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit)
    .map(({ label }) => label);
}
