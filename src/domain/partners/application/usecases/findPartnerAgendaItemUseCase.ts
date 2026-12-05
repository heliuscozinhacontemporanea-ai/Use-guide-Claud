import type { PartnerTodayItem } from '../../types/partnerHome';
import type { PanelOpenTarget } from '../../types/panelOpenTarget';
import { getPartnerAgendaUseCase } from './getPartnerAgendaUseCase';

const DAY_MS = 24 * 60 * 60_000;

/**
 * Horário ou sessão de um aviso (D41), lido da Agenda do dono. Busca um dia antes e um depois do dia
 * do lugar, para achar o item em qualquer fuso do Brasil sem depender do fuso do aparelho.
 */
export async function findPartnerAgendaItemUseCase(
  item: NonNullable<PanelOpenTarget['item']>,
  date: string | undefined
): Promise<PartnerTodayItem | null> {
  const day = date ? Date.parse(`${date}T00:00:00.000Z`) : Date.now();
  const middle = Number.isNaN(day) ? Date.now() : day;
  const items = await getPartnerAgendaUseCase(
    new Date(middle - DAY_MS).toISOString(),
    new Date(middle + 2 * DAY_MS).toISOString()
  );
  return items.find((entry) => entry.kind === item.kind && entry.id === item.id) ?? null;
}
