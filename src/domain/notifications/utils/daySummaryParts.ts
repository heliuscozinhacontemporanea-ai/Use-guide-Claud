/**
 * Partes do resumo da véspera do parceiro (D41), na ordem do texto: cada contagem e, quando houver, o
 * detalhe entre parênteses ("3 passeios (14 pessoas) e 1 aluguel"). Espelho de
 * server/domain/notifications/utils/daySummaryParts.ts, com teste de paridade.
 */
export const DAY_SUMMARY_PARTS: ReadonlyArray<{
  key: string;
  detail?: { key: string; param: string };
}> = [
  { key: 'tours', detail: { key: 'people', param: 'tourPeople' } },
  { key: 'transfers', detail: { key: 'people', param: 'transferPeople' } },
  { key: 'rentals' },
  { key: 'entries' },
  { key: 'events', detail: { key: 'tickets', param: 'tickets' } },
];

/** Contagens do resumo que vieram nos dados do aviso, sem as zeradas. */
export function daySummaryCounts(
  params: Record<string, unknown>
): Array<{ key: string; count: number; detail?: { key: string; count: number } }> {
  return DAY_SUMMARY_PARTS.flatMap((part) => {
    const count = Number(params[part.key] ?? 0);
    if (!(count > 0)) return [];
    const detailCount = part.detail ? Number(params[part.detail.param] ?? 0) : 0;
    return [
      {
        key: part.key,
        count,
        ...(part.detail && detailCount > 0
          ? { detail: { key: part.detail.key, count: detailCount } }
          : {}),
      },
    ];
  });
}
