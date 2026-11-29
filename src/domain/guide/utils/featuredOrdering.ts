import type { GuideItem } from '../types/guide';

export interface OrderedListing {
  items: GuideItem[];
  featuredIds: ReadonlySet<string>;
}

/** Espaço pago (DESIGN.md §8, D37): no máximo 1 vaga paga a cada 6 cartões e nunca duas seguidas. */
export const PAID_SLOT_SPACING = 6;

/** Ordem normal das listas: nota e número de avaliações, com assinantes e não assinantes juntos. */
export function byOrganicRank(a: GuideItem, b: GuideItem): number {
  return (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0);
}

// O evento conta pelo estabelecimento dono: um lugar não ocupa duas vagas na mesma tela.
const establishmentOf = (item: GuideItem) => item.establishmentId ?? item.id;

function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const list = [...values];
  for (let index = list.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    const current = list[index] as T;
    list[index] = list[swap] as T;
    list[swap] = current;
  }
  return list;
}

/**
 * Vagas pagas (D11, atualizada em 2026-11-29): sorteia entre os assinantes (`candidates`) até `slots`
 * estabelecimentos diferentes, com a mesma chance para todos, e põe no 1º, 7º e 13º cartão da lista
 * normal. Vaga sem 5 cartões normais antes dela não entra; o assinante fica na ordem normal.
 */
export function placePaidSlots(
  organic: readonly GuideItem[],
  candidates: readonly GuideItem[],
  slots: number,
  random: () => number
): OrderedListing {
  // Ordem fixa antes do sorteio: o resultado depende só da semente, não da ordem de leitura.
  const sorted = [...new Map(candidates.map((item) => [item.id, item])).values()].sort((a, b) =>
    a.id.localeCompare(b.id)
  );
  const picked: GuideItem[] = [];
  const usedPlaces = new Set<string>();
  for (const item of shuffled(sorted, random)) {
    if (picked.length >= slots) break;
    if (usedPlaces.has(establishmentOf(item))) continue;
    usedPlaces.add(establishmentOf(item));
    picked.push(item);
  }

  const between = PAID_SLOT_SPACING - 1;
  const restWithout = (paid: readonly GuideItem[]) => {
    const ids = new Set(paid.map((item) => item.id));
    return organic.filter((item) => !ids.has(item.id));
  };
  let count = picked.length;
  while (count > 1 && restWithout(picked.slice(0, count)).length < (count - 1) * between) count--;
  const paid = picked.slice(0, count);
  const rest = restWithout(paid);
  const ordered: GuideItem[] = [];
  paid.forEach((item, slot) => {
    if (slot > 0) ordered.push(...rest.splice(0, between));
    ordered.push(item);
  });
  ordered.push(...rest);
  return { items: ordered, featuredIds: new Set(paid.map((item) => item.id)) };
}
