import { getStaffConsoleApi } from '../../factory';
import type { StaffMemberStatus, StaffMemberView } from '../../types/staffConsole';

const PAGE_SIZE = 50;
/** Teto de segurança: 1.000 pessoas por situação, muito acima da equipe da fase 0. */
const MAX_PAGES = 20;

async function allOf(status: StaffMemberStatus): Promise<StaffMemberView[]> {
  const api = getStaffConsoleApi();
  const members: StaffMemberView[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await api.listMembers({ status, cursor, limit: PAGE_SIZE });
    members.push(...result.items);
    if (!result.nextCursor) break;
    cursor = result.nextCursor;
  }
  return members;
}

/**
 * A equipe em atividade (ativas e no primeiro acesso), página por página: dá o nome de quem propôs,
 * convidou ou é dono de um grupo, as contagens do Início e as pessoas de cada grupo. Quem foi
 * desligado não entra: o nome dele sai da ficha.
 */
export async function listStaffDirectoryUseCase(): Promise<StaffMemberView[]> {
  const [active, onboarding] = await Promise.all([allOf('active'), allOf('onboarding')]);
  return [...active, ...onboarding];
}
