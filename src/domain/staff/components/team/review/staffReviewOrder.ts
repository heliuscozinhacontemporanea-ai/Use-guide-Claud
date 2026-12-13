import type { StaffReviewItemView } from '../../../types/staffConsole';

/** As pendentes primeiro; dentro de cada parte, a ordem do servidor (grupo e nome). */
export function pendingFirst(items: readonly StaffReviewItemView[]): StaffReviewItemView[] {
  return [...items.filter((item) => !item.kept), ...items.filter((item) => item.kept)];
}

/**
 * Na ordem guardada quando a tela abriu (`order`, ids das concessões), para quem acabou de ser mantido
 * não sair de baixo do dedo e a próxima pessoa não subir para o lugar do toque; quem não estava no fim.
 */
export function inOrder(
  items: readonly StaffReviewItemView[],
  order: readonly string[]
): StaffReviewItemView[] {
  const rank = new Map(order.map((grantId, index) => [grantId, index]));
  const at = (item: StaffReviewItemView) => rank.get(item.grantId) ?? order.length;
  return [...items].sort((a, b) => at(a) - at(b));
}

/** Grupos na ordem em que aparecem, cada um com as pessoas na ordem recebida (EQ11). */
export function reviewGroups(items: readonly StaffReviewItemView[]): Array<{
  groupId: string;
  items: StaffReviewItemView[];
}> {
  const groups = new Map<string, StaffReviewItemView[]>();
  for (const item of items) groups.set(item.groupId, [...(groups.get(item.groupId) ?? []), item]);
  return [...groups].map(([groupId, list]) => ({ groupId, items: list }));
}
